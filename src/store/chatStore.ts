import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ChatSession, Message } from '@/types/chat';
import { v4 as uuidv4 } from 'uuid';

export interface VideoTask {
  taskId: string;
  prompt: string;
  status: 'PROCESSING' | 'SUCCESS' | 'FAIL';
  video_url?: string;
  createdAt: number;
}

interface ChatState {
  sessions: ChatSession[];
  activeSessionId: string | null;
  generatingSessions: Record<string, boolean>;
  language: 'en' | 'zh';
  systemPrompt: string;
  isSidebarOpen: boolean;
  videoTasks: VideoTask[];
  createSession: () => void;
  setActiveSession: (id: string | null) => void;
  deleteSession: (id: string) => void;
  clearAllSessions: () => void;
  addMessage: (sessionId: string, message: Message) => void;
  updateMessage: (sessionId: string, messageId: string, messageUpdater: (msg: Message) => Message) => void;
  setGenerating: (sessionId: string, generating: boolean) => void;
  toggleRag: (sessionId: string, useRag: boolean) => void;
  setLanguage: (lang: 'en' | 'zh') => void;
  setSystemPrompt: (prompt: string) => void;
  clearMessages: (sessionId: string) => void;
  toggleSidebar: () => void;
  addVideoTask: (task: VideoTask) => void;
  updateVideoTask: (taskId: string, updates: Partial<VideoTask>) => void;
  removeVideoTask: (taskId: string) => void;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      sessions: [],
      activeSessionId: null,
      generatingSessions: {},
      language: 'en',
      systemPrompt: '',
      isSidebarOpen: true,
      videoTasks: [],
      
      setLanguage: (lang) => set({ language: lang }),
      setSystemPrompt: (prompt) => set({ systemPrompt: prompt }),
      toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),

      addVideoTask: (task) => set((state) => ({ videoTasks: [task, ...state.videoTasks] })),
      updateVideoTask: (taskId, updates) => set((state) => ({
        videoTasks: state.videoTasks.map(t => t.taskId === taskId ? { ...t, ...updates } : t)
      })),
      removeVideoTask: (taskId) => set((state) => ({
        videoTasks: state.videoTasks.filter(t => t.taskId !== taskId)
      })),

      createSession: () => {
        const newSession: ChatSession = {
          id: uuidv4(),
          title: 'New Chat',
          messages: [],
          updatedAt: Date.now(),
          useRag: false,
        };
        set((state) => ({
          sessions: [newSession, ...state.sessions],
          activeSessionId: newSession.id,
        }));
      },

      setActiveSession: (id) => {
        set({ activeSessionId: id });
      },

      deleteSession: (id) => {
        set((state) => {
          const newSessions = state.sessions.filter((s) => s.id !== id);
          return {
            sessions: newSessions,
            activeSessionId: state.activeSessionId === id ? (newSessions[0]?.id || null) : state.activeSessionId,
          };
        });
      },

      clearAllSessions: () => {
        set({ sessions: [], activeSessionId: null });
      },

      addMessage: (sessionId, message) => {
        set((state) => ({
          sessions: state.sessions.map((session) => {
            if (session.id === sessionId) {
              const updatedSession = {
                ...session,
                messages: [...session.messages, message],
                updatedAt: Date.now(),
              };
              // Auto-generate title if it's the first user message
              if (session.messages.length === 0 && message.role === 'user') {
                updatedSession.title = message.content.slice(0, 20) + (message.content.length > 20 ? '...' : '');
              }
              return updatedSession;
            }
            return session;
          }),
        }));
      },

      updateMessage: (sessionId, messageId, messageUpdater) => {
        set((state) => ({
          sessions: state.sessions.map((session) => {
            if (session.id === sessionId) {
              return {
                ...session,
                messages: session.messages.map((msg) => 
                  msg.id === messageId ? messageUpdater(msg) : msg
                ),
              };
            }
            return session;
          }),
        }));
      },

      clearMessages: (sessionId) => {
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id === sessionId ? { ...session, messages: [] } : session
          ),
        }));
      },

      setGenerating: (sessionId, generating) => {
        set((state) => ({
          generatingSessions: {
            ...state.generatingSessions,
            [sessionId]: generating,
          }
        }));
      },

      toggleRag: (sessionId, useRag) => {
        set((state) => ({
          sessions: state.sessions.map((s) => s.id === sessionId ? { ...s, useRag } : s)
        }));
      }
    }),
    {
      name: 'chat-storage',
      partialize: (state) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { generatingSessions, ...rest } = state;
        return rest;
      },
    }
  )
);
