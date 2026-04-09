import { NextResponse } from 'next/server';
import { availableTools, executeTool } from '@/lib/skills';
import { retrieveKnowledge } from '@/lib/rag';

const ZHIPU_API_KEY = process.env.ZHIPU_API_KEY || '17646506d396a5d45eb0c563e414c77c.Yn9vU96Wc4x9Hj5V';

export async function POST(req: Request) {
  try {
    const { messages, useRag, systemPrompt } = await req.json();

    // Deep clone messages to avoid modifying the original
    const chatMessages = JSON.parse(JSON.stringify(messages));

    if (systemPrompt && systemPrompt.trim()) {
      chatMessages.unshift({
        role: 'system',
        content: systemPrompt
      });
    }

    // Handle RAG
    if (useRag) {
      const lastUserMessage = chatMessages.slice().reverse().find((m: { role: string; content: string }) => m.role === 'user');
      if (lastUserMessage) {
        const ragContext = await retrieveKnowledge(lastUserMessage.content);
        if (ragContext) {
          chatMessages.push({
            role: 'system',
            content: `Here is some additional context that might help answer the user's question:\n${ragContext}`
          });
        }
      }
    }

    const payload = {
      model: 'glm-4.7-flash',
      messages: chatMessages.map((m: { role: string; content: string; tool_calls?: unknown; tool_call_id?: string; name?: string }) => ({
        role: m.role,
        content: m.content || '',
        ...(m.tool_calls ? { tool_calls: m.tool_calls } : {}),
        ...(m.tool_call_id ? { tool_call_id: m.tool_call_id } : {}),
        ...(m.name ? { name: m.name } : {})
      })),
      tools: availableTools,
      stream: true,
    };

    const response = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ZHIPU_API_KEY}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Zhipu API Error:', response.status, errorText);
      return NextResponse.json({ error: 'Zhipu API error', details: errorText }, { status: response.status });
    }

    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader();
        if (!reader) {
          controller.close();
          return;
        }

        const decoder = new TextDecoder();
        let isToolCall = false;
        let toolCallName = '';
        let toolCallArgs = '';
        let toolCallId = '';
        
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');
            
            for (const line of lines) {
              if (line.startsWith('data: ') && line !== 'data: [DONE]') {
                const dataStr = line.substring(6);
                if (!dataStr.trim()) continue;
                
                try {
                  const data = JSON.parse(dataStr);
                  if (!data.choices || data.choices.length === 0) continue;
                  
                  const delta = data.choices[0].delta;
                  
                  if (delta.tool_calls && delta.tool_calls.length > 0) {
                    isToolCall = true;
                    const tc = delta.tool_calls[0];
                    if (tc.id) toolCallId = tc.id;
                    if (tc.function?.name) toolCallName = tc.function.name;
                    if (tc.function?.arguments) toolCallArgs += tc.function.arguments;
                  } else if (delta.content) {
                    if (!isToolCall) {
                      const msgData = JSON.stringify({ type: 'text', content: delta.content });
                      controller.enqueue(new TextEncoder().encode(`data: ${msgData}\n\n`));
                    }
                  }
                } catch (err) {
                  // Ignore JSON parse errors for incomplete chunks, though SSE lines should be complete
                  console.warn('Failed to parse SSE line', err, line);
                }
              }
            }
          }
          
          if (isToolCall) {
            try {
              const parsedArgs = JSON.parse(toolCallArgs);
              const toolResult = await executeTool(toolCallName, JSON.stringify(parsedArgs));
              
              const msgData = JSON.stringify({
                type: 'tool_call',
                tool_call: {
                  id: toolCallId,
                  type: 'function',
                  function: { name: toolCallName, arguments: toolCallArgs }
                },
                tool_result: JSON.stringify(toolResult)
              });
              controller.enqueue(new TextEncoder().encode(`data: ${msgData}\n\n`));
            } catch (e) {
              console.error('Tool execution error in stream', e);
              const msgData = JSON.stringify({ type: 'error', content: 'Tool execution failed' });
              controller.enqueue(new TextEncoder().encode(`data: ${msgData}\n\n`));
            }
          }
        } catch (e) {
           console.error('Stream processing error', e);
        } finally {
          controller.close();
          reader.releaseLock();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('Chat API Error:', error);
    return NextResponse.json({ error: 'Failed to generate response' }, { status: 500 });
  }
}
