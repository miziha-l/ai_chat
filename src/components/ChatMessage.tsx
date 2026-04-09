'use client';

import React, { useState, useEffect } from 'react';
import { Box, Avatar, Typography, Paper, IconButton, Tooltip, Dialog, Collapse } from '@mui/material';
import { Bot, Wrench, SearchCode, Copy, Check, RefreshCw, ZoomIn, X, ChevronDown } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Message } from '@/types/chat';
import TypingEffect from './TypingEffect';
import { useTranslation } from '@/hooks/useTranslation';

function GeneratedImage({ src }: { src: string }) {
  const [timestamp, setTimestamp] = useState(() => Date.now());
  const [attempts, setAttempts] = useState(0);
  const [openPreview, setOpenPreview] = useState(false);

  useEffect(() => {
    // Auto-refresh every 3 seconds up to 6 times (18 seconds total) to fetch the completed image
    if (attempts >= 6) return;
    const timer = setTimeout(() => {
      setTimestamp(Date.now());
      setAttempts((prev) => prev + 1);
    }, 3000);
    return () => clearTimeout(timer);
  }, [attempts]);

  const handleManualRefresh = (e: React.MouseEvent) => {
    e.stopPropagation();
    setTimestamp(Date.now());
  };

  const finalSrc = src.includes('?') ? `${src}&_t=${timestamp}` : `${src}?_t=${timestamp}`;

  return (
    <>
      <Box 
        sx={{ 
          position: 'relative', 
          width: '100%', 
          cursor: 'pointer',
          '&:hover .zoom-overlay': { opacity: 1 }
        }}
        onClick={() => setOpenPreview(true)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={finalSrc} alt="Generated output" style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'cover' }} />
        
        {/* Hover Overlay for Zoom icon */}
        <Box 
          className="zoom-overlay"
          sx={{
            position: 'absolute',
            top: 0, left: 0, right: 0, bottom: 0,
            bgcolor: 'rgba(0,0,0,0.1)',
            opacity: 0,
            transition: 'opacity 0.2s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Box sx={{ p: 1.5, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(4px)' }}>
            <ZoomIn size={24} color="#334155" />
          </Box>
        </Box>

        <Tooltip title="Refresh Image">
          <IconButton 
            onClick={handleManualRefresh}
            sx={{ 
              position: 'absolute', 
              top: 8, 
              right: 8, 
              bgcolor: 'rgba(255,255,255,0.8)', 
              backdropFilter: 'blur(4px)',
              '&:hover': { bgcolor: '#ffffff' } 
            }}
            size="small"
          >
            <RefreshCw size={16} color="#334155" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Fullscreen Preview Dialog */}
      <Dialog 
        open={openPreview} 
        onClose={() => setOpenPreview(false)} 
        maxWidth="lg"
        sx={{
          '& .MuiDialog-paper': {
            bgcolor: 'transparent',
            boxShadow: 'none',
            overflow: 'hidden'
          }
        }}
      >
        <Box sx={{ position: 'relative' }}>
          <IconButton
            onClick={() => setOpenPreview(false)}
            sx={{ position: 'absolute', top: -16, right: -16, bgcolor: 'rgba(0,0,0,0.5)', color: 'white', '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' } }}
          >
            <X size={20} />
          </IconButton>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={finalSrc} alt="Generated output fullscreen" style={{ maxWidth: '100%', maxHeight: '90vh', objectFit: 'contain', borderRadius: 12, display: 'block' }} />
        </Box>
      </Dialog>
    </>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const { t } = useTranslation();

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Tooltip title={copied ? t('copied') || 'Copied!' : t('copyCode') || 'Copy code'}>
      <IconButton 
        size="small" 
        onClick={handleCopy} 
        sx={{ 
          color: copied ? '#10b981' : '#94a3b8', 
          bgcolor: copied ? 'rgba(16, 185, 129, 0.1)' : 'transparent',
          '&:hover': { color: copied ? '#10b981' : '#f8fafc', bgcolor: copied ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255,255,255,0.1)' },
          transition: 'all 0.2s',
          borderRadius: 1.5,
          p: 0.5
        }}
      >
        {copied ? <Check size={14} strokeWidth={2.5} /> : <Copy size={14} />}
      </IconButton>
    </Tooltip>
  );
}

export default function ChatMessage({ message, isLast }: { message: Message, isLast?: boolean }) {
  const [isToolExpanded, setIsToolExpanded] = useState(false);
  const isUser = message.role === 'user';
  const isTool = message.role === 'tool';
  const isAssistant = message.role === 'assistant';
  const [isTyping, setIsTyping] = useState(() => isAssistant && isLast && !message.tool_calls?.length && Date.now() - message.createdAt < 5000);
  const { t } = useTranslation();

  if (message.role === 'system') return null;

  if (isAssistant && message.tool_calls && message.tool_calls.length > 0) {
    const toolCall = message.tool_calls[0];
    let args = toolCall.function.arguments;
    if (typeof args === 'string') {
      try {
        args = JSON.stringify(JSON.parse(args), null, 2);
      } catch {
        // keep as is
      }
    } else {
      args = JSON.stringify(args, null, 2);
    }

    return (
      <Box sx={{ display: 'flex', gap: 2, mb: 4, px: 2 }}>
        <Avatar sx={{ bgcolor: 'transparent', border: '1px solid', borderColor: 'divider', color: 'text.secondary', width: 36, height: 36 }}>
          <SearchCode size={20} />
        </Avatar>
        <Box sx={{ flexGrow: 1, maxWidth: 'calc(100% - 50px)' }}>
          <Box 
            onClick={() => setIsToolExpanded(!isToolExpanded)}
            sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 1, 
              cursor: 'pointer', 
              userSelect: 'none',
              mb: isToolExpanded ? 1 : 0
            }}
          >
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              {t('usingTool')}
            </Typography>
            <Box sx={{ color: 'text.disabled', display: 'flex', alignItems: 'center', transition: 'transform 0.2s', transform: isToolExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
              <ChevronDown size={14} />
            </Box>
          </Box>
          
          <Collapse in={isToolExpanded}>
            <Paper elevation={0} sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
              <Box sx={{ mb: 1.5, display: 'flex', gap: 1 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>{t('action')}</Typography>
                <Typography variant="caption" sx={{ fontFamily: 'monospace', color: '#0f172a', bgcolor: '#e2e8f0', px: 1, borderRadius: 1 }}>{toolCall.function.name}</Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{t('args')}</Typography>
                <Typography variant="caption" sx={{ fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all', color: '#475569' }}>
                  {args as string}
                </Typography>
              </Box>
            </Paper>
          </Collapse>
        </Box>
      </Box>
    );
  }

  if (isTool) {
    let parsedContent;
    try {
      parsedContent = JSON.parse(message.content);
    } catch {
      parsedContent = message.content;
    }

    return (
      <Box sx={{ display: 'flex', gap: 2, mb: 4, px: 2 }}>
        <Avatar sx={{ bgcolor: '#f1f5f9', color: '#64748b', width: 36, height: 36 }}>
          <Wrench size={18} />
        </Avatar>
        <Box sx={{ flexGrow: 1, maxWidth: 'calc(100% - 50px)' }}>
          <Box 
            onClick={() => setIsToolExpanded(!isToolExpanded)}
            sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 1, 
              cursor: 'pointer', 
              userSelect: 'none',
              mb: 1
            }}
          >
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              {t('toolResult')} {message.name}
            </Typography>
            <Box sx={{ color: 'text.disabled', display: 'flex', alignItems: 'center', transition: 'transform 0.2s', transform: isToolExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
              <ChevronDown size={14} />
            </Box>
          </Box>

          {parsedContent?.video_url ? (
            <Box sx={{ mt: 1, borderRadius: 3, overflow: 'hidden', border: '1px solid', borderColor: 'divider', maxWidth: 400 }}>
              <video src={parsedContent.video_url} controls loop style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'cover' }} />
            </Box>
          ) : parsedContent?.image_url ? (
            <Box sx={{ mt: 1, borderRadius: 3, overflow: 'hidden', border: '1px solid', borderColor: 'divider', maxWidth: 400 }}>
              <GeneratedImage src={parsedContent.image_url} />
            </Box>
          ) : (
            <Collapse in={isToolExpanded}>
              <Paper elevation={0} sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2, border: '1px dashed', borderColor: 'divider' }}>
                <Typography variant="body2" sx={{ fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all', color: 'text.secondary' }}>
                  {message.content}
                </Typography>
              </Paper>
            </Collapse>
          )}
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', gap: 2, mb: 4, flexDirection: isUser ? 'row-reverse' : 'row', px: isUser ? 0 : 2 }}>
      {!isUser && (
        <Avatar sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', width: 36, height: 36 }}>
          <Bot size={20} />
        </Avatar>
      )}
      
      <Box sx={{ maxWidth: isUser ? '75%' : '85%', minWidth: 0 }}>
        {isUser ? (
          <Box
            sx={{
              p: 2,
              px: 2.5,
              bgcolor: '#f1f5f9',
              color: 'text.primary',
              borderRadius: '24px',
              borderTopRightRadius: '4px',
              typography: 'body1',
              lineHeight: 1.6,
            }}
          >
            <Typography sx={{ whiteSpace: 'pre-wrap' }}>{message.content}</Typography>
          </Box>
        ) : (
          <Box
            sx={{
              pt: 0.5,
              color: 'text.primary',
              typography: 'body1',
              lineHeight: 1.7,
              '& p': { m: 0, mb: 1.5 },
              '& p:last-child': { mb: 0 },
              '& a': { color: 'primary.main', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } },
              '& ul, & ol': { mt: 0, mb: 1.5, pl: 3 },
              '& li': { mb: 0.5 },
              '& blockquote': { borderLeft: '4px solid', borderColor: 'divider', pl: 2, ml: 0, color: 'text.secondary', fontStyle: 'italic' },
              '& table': { borderCollapse: 'collapse', width: '100%', mb: 2 },
              '& th, & td': { border: '1px solid', borderColor: 'divider', p: 1 },
              '& th': { bgcolor: '#f8fafc', fontWeight: 600, textAlign: 'left' },
            }}
          >
            {isTyping ? (
              <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                <TypingEffect content={message.content} onComplete={() => setIsTyping(false)} speed={15} />
              </Typography>
            ) : (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code(props) {
                    // eslint-disable-next-line @typescript-eslint/no-unused-vars
                    const { children, className, ref, ...rest } = props;
                    const match = /language-(\w+)/.exec(className || '');
                    const inline = !match;
                    return !inline && match ? (
                      <Box sx={{ position: 'relative', mb: 3, borderRadius: 2, overflow: 'hidden', border: '1px solid', borderColor: 'divider', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#1e293b', px: 2, py: 0.75, borderBottom: '1px solid', borderColor: 'rgba(255,255,255,0.1)' }}>
                          <Typography variant="caption" sx={{ color: '#94a3b8', fontFamily: 'monospace', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                            {match[1]}
                          </Typography>
                          <CopyButton text={String(children).replace(/\n$/, '')} />
                        </Box>
                        <SyntaxHighlighter
                          {...rest}
                          PreTag="div"
                          language={match[1]}
                          style={vscDarkPlus}
                          customStyle={{ margin: 0, borderRadius: 0, background: '#0f172a', padding: '1.25rem', fontSize: '0.9rem', lineHeight: 1.5 }}
                        >
                          {String(children).replace(/\n$/, '')}
                        </SyntaxHighlighter>
                      </Box>
                    ) : (
                      <code {...rest} className={className} style={{ backgroundColor: '#f1f5f9', padding: '0.2rem 0.4rem', borderRadius: '4px', fontFamily: 'monospace', fontSize: '0.875em', color: '#db2777' }}>
                        {children}
                      </code>
                    );
                  }
                }}
              >
                {message.content}
              </ReactMarkdown>
            )}
          </Box>
        )}
      </Box>
    </Box>
  );
}
