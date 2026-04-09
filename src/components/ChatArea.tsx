'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Box, Typography, Switch, FormControlLabel, Chip, Tooltip, IconButton, Fab, Dialog, DialogTitle, DialogContent, DialogActions, Button, Card, CardContent } from '@mui/material';
import { useChatStore } from '@/store/chatStore';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';
import TaskList from './TaskList';
import { Bot, Sparkles, MapPin, CloudRain, SearchCode, ArrowRight, Download, ArrowDown, ArrowUp, Trash, Image as ImageIcon, Video, SquareSquare } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useTranslation } from '@/hooks/useTranslation';

export default function ChatArea() {
  const { activeSessionId, sessions, addMessage, isGenerating, setGenerating, toggleRag, systemPrompt, clearMessages } = useChatStore();
  const activeSession = sessions.find((s) => s.id === activeSessionId);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [showScrollFab, setShowScrollFab] = useState(false);
  const [showScrollTopFab, setShowScrollTopFab] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const { t } = useTranslation();

  // Add abort controller reference to stop generation
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (activeSession && pendingPrompt) {
      handleSendPrompt(pendingPrompt, activeSession.id);
      setPendingPrompt(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSession?.id, pendingPrompt]);

  useEffect(() => {
    if (messagesEndRef.current && !showScrollFab) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeSession?.messages, isGenerating, showScrollFab]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const distanceToBottom = target.scrollHeight - target.scrollTop - target.clientHeight;
    setShowScrollFab(distanceToBottom > 150);
    setShowScrollTopFab(target.scrollTop > 500);
  };

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToTop = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setGenerating(false);
    }
  };

  const handleExportChat = () => {
    if (!activeSession) return;
    const text = activeSession.messages.map(m => {
      const role = m.role.charAt(0).toUpperCase() + m.role.slice(1);
      return `### ${role}\n${m.content}${m.tool_calls ? '\n[Used Tool: ' + m.tool_calls[0].function.name + ']' : ''}`;
    }).join('\n\n');
    
    const blob = new Blob([`# ${activeSession.title}\n\n${text}`], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSession.title}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSendPrompt = async (text: string, overrideSessionId?: string) => {
    const targetSessionId = overrideSessionId || activeSession?.id;
    if (!targetSessionId || isGenerating) return;
    
    // We need to get the fresh session from store to ensure we have the right messages
    const currentSession = useChatStore.getState().sessions.find(s => s.id === targetSessionId);
    if (!currentSession) return;

    const userMessage = {
      id: uuidv4(),
      role: 'user' as const,
      content: text,
      createdAt: Date.now(),
    };

    addMessage(targetSessionId, userMessage);
    setGenerating(true);

    const currentMessagesList = [...currentSession.messages, userMessage];
    
    // Create new abort controller for this request
    abortControllerRef.current = new AbortController();

    try {
      let continueLoop = true;
      let loopMessages = [...currentMessagesList];
      
      while (continueLoop) {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: loopMessages,
            useRag: currentSession.useRag,
            systemPrompt,
          }),
          signal: abortControllerRef.current?.signal,
        });

        if (!response.ok || !response.body) {
          throw new Error('API request failed');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let done = false;
        
        const assistantMessageId = uuidv4();
        let currentText = '';
        let isFirstChunk = true;

        while (!done) {
          const { value, done: readerDone } = await reader.read();
          done = readerDone;
          if (value) {
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n\n');
            
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const dataStr = line.replace('data: ', '');
                if (!dataStr) continue;
                
                try {
                  const data = JSON.parse(dataStr);
                  
                  if (data.type === 'text') {
                    currentText += data.content;
                    
                    if (isFirstChunk) {
                      useChatStore.getState().addMessage(targetSessionId, {
                        id: assistantMessageId,
                        role: 'assistant',
                        content: currentText,
                        createdAt: Date.now(),
                      });
                      isFirstChunk = false;
                    } else {
                      useChatStore.getState().updateMessage(targetSessionId, assistantMessageId, (msg) => ({
                        ...msg,
                        content: currentText
                      }));
                    }
                  } else if (data.type === 'tool_call') {
                    const assistantToolMessage = {
                      id: uuidv4(),
                      role: 'assistant' as const,
                      content: '',
                      tool_calls: [data.tool_call],
                      createdAt: Date.now(),
                    };
                    useChatStore.getState().addMessage(targetSessionId, assistantToolMessage);
                    loopMessages = [...loopMessages, assistantToolMessage];

                    const toolResultMessage = {
                      id: uuidv4(),
                      role: 'tool' as const,
                      content: data.tool_result,
                      tool_call_id: data.tool_call.id,
                      name: data.tool_call.function.name,
                      createdAt: Date.now(),
                    };
                    useChatStore.getState().addMessage(targetSessionId, toolResultMessage);
                    loopMessages = [...loopMessages, toolResultMessage];

                    // Intercept async tasks like video generation to global store
                    if (data.tool_call.function.name === 'generate_video') {
                      try {
                        const resultObj = JSON.parse(data.tool_result);
                        if (resultObj.task_id) {
                          useChatStore.getState().addVideoTask({
                            taskId: resultObj.task_id,
                            prompt: resultObj.prompt || 'Video generation task',
                            status: 'PROCESSING',
                            createdAt: Date.now()
                          });
                        }
                      } catch (e) {
                        console.error('Failed to parse video tool result', e);
                      }
                    }
                    
                    // Break out of the reader loop to fetch again with new messages
                    done = true; 
                  }
                } catch (e) {
                  console.error('Error parsing stream chunk', e, dataStr);
                }
              }
            }
          }
        }
        
        // If we finished streaming text and no tool was called, we are done
        if (isFirstChunk || currentText) {
          continueLoop = false;
        }
      }
    } catch (error: unknown) {
      if ((error as Error).name === 'AbortError') {
        console.log('Generation stopped by user');
      } else {
        console.error(error);
        addMessage(targetSessionId, {
          id: uuidv4(),
          role: 'system',
          content: t('errorFetch'),
          createdAt: Date.now(),
        });
      }
    } finally {
      abortControllerRef.current = null;
      setGenerating(false);
    }
  };

  const handleHeroSend = async (text: string) => {
    if (!text.trim() || isGenerating) return;
    setPendingPrompt(text);
    const { createSession } = useChatStore.getState();
    createSession();
  };

  const [heroInput, setHeroInput] = useState('');

  if (!activeSession) {
    return (
      <Box sx={{ 
        flexGrow: 1, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        flexDirection: 'column', 
        bgcolor: '#f8fafc',
        height: '100vh',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <Box sx={{ position: 'absolute', top: 16, right: 16, zIndex: 10 }}>
          <TaskList />
        </Box>
        
        {/* Animated Background Mesh & Orbs */}
        <Box sx={{ position: 'absolute', top: '-10%', left: '-5%', width: '50vw', height: '50vw', background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, rgba(0,0,0,0) 70%)', borderRadius: '50%', animation: 'float 20s infinite ease-in-out' }} />
        <Box sx={{ position: 'absolute', bottom: '-10%', right: '-5%', width: '60vw', height: '60vw', background: 'radial-gradient(circle, rgba(139,92,246,0.08) 0%, rgba(0,0,0,0) 70%)', borderRadius: '50%', animation: 'float 25s infinite ease-in-out reverse' }} />
        
        <Box sx={{ 
          position: 'absolute', inset: 0, opacity: 0.4, pointerEvents: 'none',
          backgroundImage: 'linear-gradient(#e2e8f0 1px, transparent 1px), linear-gradient(90deg, #e2e8f0 1px, transparent 1px)',
          backgroundSize: '40px 40px', maskImage: 'radial-gradient(ellipse at center, black 40%, transparent 80%)'
        }} />

        <Box sx={{ maxWidth: 840, width: '100%', px: 3, zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', mt: -4 }}>
          
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, px: 2, py: 1, borderRadius: 8, bgcolor: 'rgba(255,255,255,0.6)', border: '1px solid', borderColor: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(10px)', mb: 4, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <Sparkles size={16} color="#8b5cf6" />
            <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', letterSpacing: '0.5px' }}>
              AGENT.AI ENGINE v2.0
            </Typography>
          </Box>

          <Typography variant="h2" sx={{ fontWeight: 800, color: '#0f172a', mb: 2, letterSpacing: '-1.5px', textAlign: 'center', lineHeight: 1.2 }}>
            {t('welcomeTitle')}
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 400, color: '#64748b', mb: 6, maxWidth: 600, textAlign: 'center', lineHeight: 1.6 }}>
            {t('welcomeSubtitle')}
          </Typography>

          {/* Giant Input */}
          <Box sx={{ width: '100%', maxWidth: 680, position: 'relative', mb: 6, transition: 'all 0.3s', '&:focus-within': { transform: 'translateY(-2px)' } }}>
            <Box sx={{ 
              position: 'absolute', inset: -2, background: 'linear-gradient(90deg, #3b82f6, #8b5cf6, #ec4899)', 
              borderRadius: '26px', opacity: 0.15, filter: 'blur(8px)', transition: 'opacity 0.3s' 
            }} className="input-glow" />
            
            <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', bgcolor: '#ffffff', borderRadius: '24px', p: 1, pl: 3, border: '1px solid', borderColor: 'rgba(0,0,0,0.08)', boxShadow: '0 8px 32px rgba(0,0,0,0.06)' }}>
              <input 
                type="text" 
                placeholder={t('heroInputPlaceholder') || "Ask anything, generate an image, or create a video..."}
                value={heroInput}
                onChange={(e) => setHeroInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleHeroSend(heroInput);
                }}
                style={{ 
                  flex: 1, border: 'none', outline: 'none', fontSize: '1.1rem', color: '#1e293b', background: 'transparent',
                  padding: '12px 0', fontFamily: 'inherit'
                }}
              />
              <IconButton 
                onClick={() => handleHeroSend(heroInput)}
                disabled={!heroInput.trim() || isGenerating}
                sx={{ 
                  bgcolor: heroInput.trim() ? '#0f172a' : '#f1f5f9', 
                  color: heroInput.trim() ? '#ffffff' : '#94a3b8',
                  width: 44, height: 44, borderRadius: '18px',
                  transition: 'all 0.2s',
                  '&:hover': { bgcolor: heroInput.trim() ? '#1e293b' : '#f1f5f9' },
                  '&.Mui-disabled': { bgcolor: '#f1f5f9', color: '#cbd5e1' }
                }}
              >
                <ArrowRight size={20} />
              </IconButton>
            </Box>
          </Box>

          {/* Quick Action Bento Grid */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2, width: '100%', maxWidth: 800 }}>
            <Card onClick={() => handleHeroSend(t('prompt4'))} elevation={0} sx={{ cursor: 'pointer', borderRadius: 4, border: '1px solid', borderColor: 'rgba(255,255,255,0.8)', bgcolor: 'rgba(255,255,255,0.5)', backdropFilter: 'blur(10px)', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 24px -10px rgba(139, 92, 246, 0.25)', borderColor: '#8b5cf6', bgcolor: '#ffffff' } }}>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                  <Box sx={{ p: 1, borderRadius: 2, bgcolor: '#f5f3ff', color: '#8b5cf6' }}><ImageIcon size={18} /></Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>{t('cardDrawTitle')}</Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.5 }}>{t('cardDrawDesc')}</Typography>
              </CardContent>
            </Card>

            <Card onClick={() => handleHeroSend(t('prompt5') || 'Generate a short video of a puppy playing in the snow')} elevation={0} sx={{ cursor: 'pointer', borderRadius: 4, border: '1px solid', borderColor: 'rgba(255,255,255,0.8)', bgcolor: 'rgba(255,255,255,0.5)', backdropFilter: 'blur(10px)', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 24px -10px rgba(236, 72, 153, 0.25)', borderColor: '#ec4899', bgcolor: '#ffffff' } }}>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                  <Box sx={{ p: 1, borderRadius: 2, bgcolor: '#fdf2f8', color: '#ec4899' }}><Video size={18} /></Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>{t('cardVideoTitle')}</Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.5 }}>{t('cardVideoDesc')}</Typography>
              </CardContent>
            </Card>

            <Card onClick={() => handleHeroSend(t('searchWebPrompt') || 'Search web for latest AI news')} elevation={0} sx={{ cursor: 'pointer', borderRadius: 4, border: '1px solid', borderColor: 'rgba(255,255,255,0.8)', bgcolor: 'rgba(255,255,255,0.5)', backdropFilter: 'blur(10px)', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 24px -10px rgba(16, 185, 129, 0.25)', borderColor: '#10b981', bgcolor: '#ffffff' } }}>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                  <Box sx={{ p: 1, borderRadius: 2, bgcolor: '#ecfdf5', color: '#10b981' }}><SearchCode size={18} /></Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>{t('cardWebSearchTitle') || 'Web Search'}</Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.5 }}>{t('cardWebSearchDesc') || 'Real-time internet data retrieval.'}</Typography>
              </CardContent>
            </Card>
          </Box>
          
        </Box>
      </Box>
    );
  }

  const suggestedPrompts = [
    t('prompt1'),
    t('prompt2'),
    t('prompt3'),
    t('prompt4')
  ];

  return (
    <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', height: '100vh', bgcolor: '#ffffff', position: 'relative' }}>
      {/* Header */}
      <Box sx={{ 
        px: { xs: 2, md: 4 }, 
        py: 2, 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        borderBottom: '1px solid', 
        borderColor: 'divider',
        bgcolor: 'rgba(255,255,255,0.8)',
        backdropFilter: 'blur(12px)',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 10
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'text.primary' }}>
            {activeSession.title}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {activeSession.messages.length > 0 && (
            <>
              <Tooltip title={t('clearChat') || 'Clear Chat'}>
                <IconButton onClick={() => setClearDialogOpen(true)} size="small" sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}>
                  <Trash size={18} />
                </IconButton>
              </Tooltip>
              <Tooltip title={t('exportChat')}>
                <IconButton onClick={handleExportChat} size="small" sx={{ color: 'text.secondary', '&:hover': { color: 'primary.main' } }}>
                  <Download size={18} />
                </IconButton>
              </Tooltip>
            </>
          )}
          <FormControlLabel
            control={
              <Switch
                size="small"
                checked={activeSession.useRag}
                onChange={(e) => toggleRag(activeSession.id, e.target.checked)}
                color="primary"
              />
            }
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Sparkles size={14} color={activeSession.useRag ? '#2563eb' : '#64748b'} />
                <Typography variant="body2" color={activeSession.useRag ? 'primary.main' : 'text.secondary'} sx={{ fontWeight: 500 }}>
                  {t('ragKnowledge')}
                </Typography>
              </Box>
            }
          />
          <TaskList />
        </Box>
      </Box>

      {/* Messages Area */}
      <Box 
        ref={scrollContainerRef}
        onScroll={handleScroll}
        sx={{ flexGrow: 1, overflowY: 'auto', pt: 10, pb: 28, display: 'flex', flexDirection: 'column', alignItems: 'center' }}
      >
        <Box sx={{ width: '100%', maxWidth: 800, px: 3 }}>
          {activeSession.messages.length === 0 ? (
            <Box sx={{ mt: 12, textAlign: 'center', color: 'text.secondary', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <Box sx={{ p: 3, borderRadius: '50%', bgcolor: '#f1f5f9', color: 'primary.main', mb: 4 }}>
                <Bot size={48} />
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 600, color: 'text.primary', mb: 2 }}>{t('howCanIHelp')}</Typography>
              
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 2, width: '100%', mt: 4 }}>
                <Box 
                  onClick={() => handleSendPrompt("What's the weather in London?")}
                  sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 3, textAlign: 'left', bgcolor: '#f8fafc', cursor: 'pointer', transition: 'all 0.2s', '&:hover': { bgcolor: '#f1f5f9', transform: 'translateY(-2px)' } }}
                >
                  <CloudRain size={20} style={{ marginBottom: 8, color: '#0ea5e9' }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{t('checkWeather')}</Typography>
                  <Typography variant="caption" color="text.secondary">{t('checkWeatherDesc')}</Typography>
                </Box>
                <Box 
                  onClick={() => handleSendPrompt("Where am I right now?")}
                  sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 3, textAlign: 'left', bgcolor: '#f8fafc', cursor: 'pointer', transition: 'all 0.2s', '&:hover': { bgcolor: '#f1f5f9', transform: 'translateY(-2px)' } }}
                >
                  <MapPin size={20} style={{ marginBottom: 8, color: '#f43f5e' }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{t('locateMe')}</Typography>
                  <Typography variant="caption" color="text.secondary">{t('locateMeDesc')}</Typography>
                </Box>
                <Box 
                  onClick={() => {
                    if (!activeSession.useRag) toggleRag(activeSession.id, true);
                    handleSendPrompt(t('searchKnowledgePrompt'));
                  }}
                  sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 3, textAlign: 'left', bgcolor: '#f8fafc', cursor: 'pointer', transition: 'all 0.2s', '&:hover': { bgcolor: '#f1f5f9', transform: 'translateY(-2px)' } }}
                >
                  <SearchCode size={20} style={{ marginBottom: 8, color: '#10b981' }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{t('searchKnowledge')}</Typography>
                  <Typography variant="caption" color="text.secondary">{t('searchKnowledgeDesc')}</Typography>
                </Box>
                <Box 
                  onClick={() => handleSendPrompt(t('prompt4'))}
                  sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 3, textAlign: 'left', bgcolor: '#f8fafc', cursor: 'pointer', transition: 'all 0.2s', '&:hover': { bgcolor: '#f1f5f9', transform: 'translateY(-2px)' } }}
                >
                  <ImageIcon size={20} style={{ marginBottom: 8, color: '#8b5cf6' }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{t('generateImage') || 'Generate Image'}</Typography>
                  <Typography variant="caption" color="text.secondary">{t('generateImageDesc') || 'Draw a futuristic city.'}</Typography>
                </Box>
                <Box 
                  onClick={() => handleSendPrompt(t('prompt5') || 'Generate a short video of a puppy playing in the snow')}
                  sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 3, textAlign: 'left', bgcolor: '#f8fafc', cursor: 'pointer', transition: 'all 0.2s', '&:hover': { bgcolor: '#f1f5f9', transform: 'translateY(-2px)' } }}
                >
                  <Video size={20} style={{ marginBottom: 8, color: '#ec4899' }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{t('generateVideo') || 'Generate Video'}</Typography>
                  <Typography variant="caption" color="text.secondary">{t('generateVideoDesc') || 'Create a video from text.'}</Typography>
                </Box>
              </Box>
            </Box>
          ) : (
            activeSession.messages.map((msg, index) => (
              <ChatMessage key={msg.id} message={msg} isLast={index === activeSession.messages.length - 1} />
            ))
          )}
          
          {isGenerating && (
            <Box sx={{ display: 'flex', gap: 2, mb: 4, px: 2, alignItems: 'center' }}>
              <Box sx={{ display: 'flex', gap: 0.5, bgcolor: '#f1f5f9', p: 1.5, borderRadius: 3 }}>
                <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'text.secondary', animation: 'bounce 1.4s infinite ease-in-out both', animationDelay: '-0.32s' }} />
                <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'text.secondary', animation: 'bounce 1.4s infinite ease-in-out both', animationDelay: '-0.16s' }} />
                <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'text.secondary', animation: 'bounce 1.4s infinite ease-in-out both' }} />
              </Box>
            </Box>
          )}
          <div ref={messagesEndRef} />
        </Box>
      </Box>

      {/* Input Area (Floating) */}
      <Box sx={{ 
        position: 'absolute', 
        bottom: 0, 
        left: 0, 
        right: 0, 
        p: 3, 
        pt: 8,
        background: 'linear-gradient(transparent, #ffffff 30%)',
        display: 'flex',
        justifyContent: 'center',
        zIndex: 10
      }}>
        <Box sx={{ width: '100%', maxWidth: 800, position: 'relative' }}>
          
          {/* Floating Stop Button */}
          {isGenerating && (
            <Box sx={{ position: 'absolute', top: -48, left: '50%', transform: 'translateX(-50%)', zIndex: 12 }}>
              <Button
                variant="outlined"
                color="inherit"
                size="small"
                onClick={handleStopGeneration}
                sx={{ 
                  borderRadius: 6, 
                  bgcolor: '#ffffff', 
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  border: '1px solid',
                  borderColor: 'divider',
                  '&:hover': { bgcolor: '#f1f5f9' },
                  px: 2,
                  py: 0.5,
                  textTransform: 'none'
                }}
                startIcon={<SquareSquare size={14} fill="currentColor" />}
              >
                Stop generating
              </Button>
            </Box>
          )}

          {activeSession.messages.length === 0 && (
            <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
              {suggestedPrompts.map((prompt, idx) => (
                <Chip 
                  key={idx} 
                  label={prompt} 
                  onClick={() => handleSendPrompt(prompt)}
                  disabled={isGenerating}
                  sx={{ 
                    bgcolor: '#ffffff', 
                    border: '1px solid', 
                    borderColor: 'divider',
                    color: 'text.secondary',
                    fontSize: '0.75rem',
                    '&:hover': { bgcolor: '#f1f5f9', color: 'text.primary' }
                  }}
                  icon={<ArrowRight size={14} />}
                />
              ))}
            </Box>
          )}
          <ChatInput sessionId={activeSession.id} />
          <Typography variant="caption" sx={{ display: 'block', textAlign: 'center', mt: 1.5, color: 'text.disabled' }}>
            {t('aiMistakes')}
          </Typography>
        </Box>
      </Box>

      {/* Scroll Controls */}
      <Box sx={{ position: 'absolute', bottom: 120, right: { xs: 16, md: 40 }, zIndex: 11, display: 'flex', flexDirection: 'column', gap: 1 }}>
        {showScrollTopFab && (
          <Fab 
            size="small" 
            onClick={scrollToTop}
            sx={{ 
              bgcolor: 'rgba(255,255,255,0.9)',
              color: 'text.secondary',
              border: '1px solid',
              borderColor: 'divider',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
              '&:hover': { bgcolor: '#ffffff', color: 'primary.main' }
            }}
          >
            <ArrowUp size={20} />
          </Fab>
        )}
        {showScrollFab && (
          <Fab 
            size="small" 
            color="primary" 
            onClick={scrollToBottom}
            sx={{ 
              bgcolor: 'rgba(255,255,255,0.9)',
              color: 'text.secondary',
              border: '1px solid',
              borderColor: 'divider',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
              '&:hover': { bgcolor: '#ffffff', color: 'primary.main' }
            }}
          >
            <ArrowDown size={20} />
          </Fab>
        )}
      </Box>

      {/* Clear Chat Confirmation Dialog */}
      <Dialog open={clearDialogOpen} onClose={() => setClearDialogOpen(false)} sx={{ '& .MuiDialog-paper': { borderRadius: 3, p: 1 } }}>
        <DialogTitle sx={{ fontWeight: 600 }}>{t('clearChatTitle') || 'Clear Chat Messages?'}</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            {t('clearChatDesc') || 'Are you sure you want to clear all messages in this conversation?'}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setClearDialogOpen(false)} color="inherit" sx={{ fontWeight: 500 }}>{t('cancel')}</Button>
          <Button 
            onClick={() => {
              clearMessages(activeSession.id);
              setClearDialogOpen(false);
            }} 
            color="error" 
            variant="contained" 
            disableElevation 
            sx={{ borderRadius: 2, fontWeight: 500 }}
          >
            {t('clear')}
          </Button>
        </DialogActions>
      </Dialog>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1); }
        }
      `}} />
    </Box>
  );
}
