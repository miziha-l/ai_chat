'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Paper, InputBase, IconButton, Box } from '@mui/material';
import { SendHorizonal } from 'lucide-react';
import { useChatStore } from '@/store/chatStore';
import { v4 as uuidv4 } from 'uuid';
import { Message } from '@/types/chat';

import { useTranslation } from '@/hooks/useTranslation';

export default function ChatInput({ sessionId }: { sessionId: string }) {
  const { sessions, addMessage, generatingSessions, setGenerating } = useChatStore();
  const isGenerating = generatingSessions[sessionId] || false;
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { t } = useTranslation();

  const activeSession = sessions.find((s) => s.id === sessionId);

  useEffect(() => {
    if (!isGenerating) {
      inputRef.current?.focus();
    }
  }, [isGenerating]);

  const handleSend = async () => {
    if (!input.trim() || isGenerating) return;

    const userMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content: input,
      createdAt: Date.now(),
    };

    addMessage(sessionId, userMessage);
    setInput('');
    setGenerating(sessionId, true);

    try {
      let continueLoop = true;
      let loopMessages = [...(activeSession?.messages || []), userMessage];
      
      while (continueLoop) {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: loopMessages,
            useRag: activeSession?.useRag || false,
          }),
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
                      useChatStore.getState().addMessage(sessionId, {
                        id: assistantMessageId,
                        role: 'assistant',
                        content: currentText,
                        createdAt: Date.now(),
                      });
                      isFirstChunk = false;
                    } else {
                      useChatStore.getState().updateMessage(sessionId, assistantMessageId, (msg) => ({
                        ...msg,
                        content: currentText
                      }));
                    }
                  } else if (data.type === 'tool_call') {
                      const assistantToolMessage: Message = {
                        id: uuidv4(),
                        role: 'assistant',
                        content: '',
                        tool_calls: [data.tool_call],
                        createdAt: Date.now(),
                      };
                      useChatStore.getState().addMessage(sessionId, assistantToolMessage);
                        loopMessages = [...loopMessages, assistantToolMessage];

                        const toolResultMessage: Message = {
                          id: uuidv4(),
                          role: 'tool',
                          content: data.tool_result,
                          tool_call_id: data.tool_call.id,
                          name: data.tool_call.function.name,
                          createdAt: Date.now(),
                        };
                        useChatStore.getState().addMessage(sessionId, toolResultMessage);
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
                    
                    done = true;
                  }
                } catch (e) {
                  console.error('Error parsing stream chunk', e, dataStr);
                }
              }
            }
          }
        }
        
        if (isFirstChunk || currentText) {
          continueLoop = false;
        }
      }
    } catch (error) {
      console.error(error);
      addMessage(sessionId, {
        id: uuidv4(),
        role: 'system',
        content: t('errorFetch'),
        createdAt: Date.now(),
      });
    } finally {
      setGenerating(sessionId, false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: '8px 12px',
        display: 'flex',
        alignItems: 'flex-end',
        borderRadius: '24px',
        bgcolor: '#f8fafc',
        border: '1px solid',
        borderColor: 'divider',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
        transition: 'border-color 0.2s',
        '&:focus-within': {
          borderColor: 'primary.main',
          bgcolor: '#ffffff',
        }
      }}
    >
      <InputBase
        sx={{ ml: 1, flex: 1, p: '8px 4px', fontSize: '1rem', lineHeight: 1.5 }}
        placeholder={t('messagePlaceholder')}
        multiline
        maxRows={8}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={isGenerating}
        inputRef={inputRef}
      />
      <Box sx={{ mb: '4px', ml: 1 }}>
        <IconButton
          color="primary"
          onClick={handleSend}
          disabled={!input.trim() || isGenerating}
          sx={{ 
            bgcolor: input.trim() && !isGenerating ? 'primary.main' : 'transparent',
            color: input.trim() && !isGenerating ? '#fff' : 'text.disabled',
            '&:hover': {
              bgcolor: input.trim() && !isGenerating ? 'primary.dark' : 'transparent',
            },
            transition: 'all 0.2s',
            p: '8px'
          }}
        >
          <SendHorizonal size={20} />
        </IconButton>
      </Box>
    </Paper>
  );
}
