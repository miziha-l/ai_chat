'use client';

import React, { useState } from 'react';
import { 
  Box, List, ListItem, ListItemButton, ListItemText, IconButton, 
  Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  Divider, Tooltip, Switch, FormControlLabel, TextField
} from '@mui/material';
import { Plus, Trash2, MessageSquare, Settings, HelpCircle, Info, ChevronLeft, ChevronRight } from 'lucide-react';
import { useChatStore } from '@/store/chatStore';
import { useTranslation } from '@/hooks/useTranslation';

export default function Sidebar() {
  const { sessions, activeSessionId, createSession, setActiveSession, deleteSession, clearAllSessions, language, setLanguage, systemPrompt, setSystemPrompt, toggleSidebar, isSidebarOpen } = useChatStore();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [clearAllOpen, setClearAllOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { t } = useTranslation();

  const handleDeleteConfirm = () => {
    if (deleteId) {
      deleteSession(deleteId);
      setDeleteId(null);
    }
  };

  const handleClearAllConfirm = () => {
    clearAllSessions();
    setClearAllOpen(false);
  };

  return (
    <Box sx={{ position: 'relative', height: '100vh', display: 'flex' }}>
      <Box
        sx={{
          width: isSidebarOpen ? 280 : 72,
          flexShrink: 0,
          borderRight: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          flexDirection: 'column',
          bgcolor: '#f8fafc',
          height: '100vh',
          transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          position: 'relative'
        }}
      >
        <Box sx={{ p: 2, display: 'flex', justifyContent: isSidebarOpen ? 'space-between' : 'center', alignItems: 'center', height: 64 }}>
          <Box 
            onClick={() => setActiveSession(null)}
            sx={{ display: 'flex', gap: 1, alignItems: 'center', cursor: 'pointer', transition: 'opacity 0.2s', '&:hover': { opacity: 0.8 } }}
          >
            <Box sx={{ width: 32, height: 32, borderRadius: 2, bgcolor: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>
              <Typography sx={{ fontWeight: 800, fontSize: '1.2rem', lineHeight: 1 }}>A</Typography>
            </Box>
            {isSidebarOpen && (
              <Typography sx={{ fontWeight: 700, fontSize: '1.1rem', letterSpacing: '-0.5px', color: 'primary.main', whiteSpace: 'nowrap' }}>
                Agent.ai
              </Typography>
            )}
          </Box>
        </Box>
        
        <Box sx={{ px: isSidebarOpen ? 2 : 1, pb: 2, display: 'flex', justifyContent: 'center' }}>
          <Tooltip title={!isSidebarOpen ? t('newChat') : ''} placement="right">
            <Button
              fullWidth={isSidebarOpen}
              variant="contained"
              onClick={createSession}
              sx={{
                justifyContent: isSidebarOpen ? 'flex-start' : 'center',
                textTransform: 'none',
                borderRadius: isSidebarOpen ? 3 : '50%',
                py: isSidebarOpen ? 1.2 : 1,
                px: isSidebarOpen ? 2 : 0,
                minWidth: isSidebarOpen ? 'auto' : 40,
                width: isSidebarOpen ? '100%' : 40,
                height: isSidebarOpen ? 'auto' : 40,
                bgcolor: '#ffffff',
                color: 'text.primary',
                border: '1px solid',
                borderColor: 'divider',
                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                transition: 'all 0.2s ease',
                '&:hover': {
                  bgcolor: '#f1f5f9',
                  transform: 'translateY(-1px)',
                  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                },
              }}
            >
              <Plus size={20} style={{ marginRight: isSidebarOpen ? 12 : 0, flexShrink: 0 }} />
              {isSidebarOpen && <Typography sx={{ fontWeight: 500, whiteSpace: 'nowrap' }}>{t('newChat')}</Typography>}
            </Button>
          </Tooltip>
        </Box>

        {isSidebarOpen ? (
          <Box sx={{ px: 2, pb: 1, mt: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
              {t('recentChats')}
            </Typography>
            {sessions.length > 0 && (
              <Tooltip title={t('clearAllChatsTitle') as string}>
                <IconButton 
                  size="small" 
                  onClick={() => setClearAllOpen(true)}
                  sx={{ color: 'text.secondary', '&:hover': { color: 'error.main', bgcolor: 'error.lighter' } }}
                >
                  <Trash2 size={14} />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        ) : (
          <Box sx={{ px: 1, pb: 1, mt: 1, display: 'flex', justifyContent: 'center' }}>
            {sessions.length > 0 ? (
              <Tooltip title={t('clearAllChatsTitle') as string} placement="right">
                <IconButton 
                  size="small" 
                  onClick={() => setClearAllOpen(true)}
                  sx={{ color: 'text.secondary', '&:hover': { color: 'error.main', bgcolor: 'error.lighter' } }}
                >
                  <Trash2 size={14} />
                </IconButton>
              </Tooltip>
            ) : (
              <Box sx={{ width: 24, height: 1, bgcolor: 'divider' }} />
            )}
          </Box>
        )}

        <List sx={{ flexGrow: 1, overflowY: 'auto', overflowX: 'hidden', px: isSidebarOpen ? 2 : 1, pt: 0, pb: 2 }}>
          {sessions.map((session) => {
            const isActive = activeSessionId === session.id;
            return (
              <ListItem
                key={session.id}
                disablePadding
                sx={{ mb: 0.5 }}
                secondaryAction={
                  isSidebarOpen ? (
                    <IconButton
                      edge="end"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteId(session.id);
                      }}
                      size="small"
                      sx={{
                        color: isActive ? 'primary.main' : 'text.secondary',
                        opacity: isActive ? 1 : 0,
                        transition: 'all 0.2s',
                        '&:hover': { opacity: 1, color: 'error.main', bgcolor: 'error.lighter' },
                      }}
                      className="delete-btn"
                    >
                      <Trash2 size={16} />
                    </IconButton>
                  ) : null
                }
              >
                <Tooltip title={!isSidebarOpen ? session.title : ''} placement="right">
                  <ListItemButton
                    selected={isActive}
                    onClick={() => setActiveSession(session.id)}
                    sx={{
                      borderRadius: 2,
                      py: 1,
                      px: isSidebarOpen ? 1.5 : 0,
                      justifyContent: isSidebarOpen ? 'flex-start' : 'center',
                      transition: 'all 0.2s ease',
                      bgcolor: isActive ? 'rgba(15, 23, 42, 0.04)' : 'transparent',
                      '&.Mui-selected': {
                        bgcolor: 'rgba(15, 23, 42, 0.06)',
                        '&:hover': {
                          bgcolor: 'rgba(15, 23, 42, 0.08)',
                        },
                      },
                      '&:hover': {
                        bgcolor: 'rgba(15, 23, 42, 0.04)',
                        '& .delete-btn': { opacity: 0.5 }
                      },
                    }}
                  >
                    <MessageSquare size={18} style={{ marginRight: isSidebarOpen ? 12 : 0, flexShrink: 0, color: isActive ? '#0f172a' : '#64748b' }} />
                    {isSidebarOpen && (
                      <ListItemText
                        primary={
                          <Typography noWrap sx={{ fontSize: '0.875rem', fontWeight: isActive ? 500 : 400, color: isActive ? 'text.primary' : 'text.secondary' }}>
                            {session.title}
                          </Typography>
                        }
                      />
                    )}
                  </ListItemButton>
                </Tooltip>
              </ListItem>
            );
          })}
        </List>

        <Divider />
        <Box sx={{ p: isSidebarOpen ? 2 : 1 }}>
          <Tooltip title={!isSidebarOpen ? t('settings') : ''} placement="right">
            <ListItemButton
              onClick={() => setSettingsOpen(true)}
              sx={{
                borderRadius: 2,
                py: 1,
                px: isSidebarOpen ? 1.5 : 0,
                justifyContent: isSidebarOpen ? 'flex-start' : 'center',
                mb: 1,
                color: 'text.secondary',
                '&:hover': { bgcolor: 'rgba(15, 23, 42, 0.04)', color: 'text.primary' }
              }}
            >
              <Settings size={18} style={{ marginRight: isSidebarOpen ? 12 : 0, flexShrink: 0 }} />
              {isSidebarOpen && <Typography sx={{ fontSize: '0.875rem', fontWeight: 500, whiteSpace: 'nowrap' }}>{t('settings')}</Typography>}
            </ListItemButton>
          </Tooltip>
          
          {isSidebarOpen && (
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 1, mt: 2 }}>
              <Typography variant="caption" color="text.disabled" sx={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
                Agent.ai v1.2
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                <Tooltip title={t('help')}>
                  <IconButton size="small" sx={{ color: 'text.disabled', '&:hover': { color: 'text.primary' } }}>
                    <HelpCircle size={16} />
                  </IconButton>
                </Tooltip>
                <Tooltip title={t('about')}>
                  <IconButton size="small" sx={{ color: 'text.disabled', '&:hover': { color: '#1da1f2' } }}>
                    <Info size={16} />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
          )}
        </Box>
      </Box>

      {/* Floating Toggle Button */}
      <Box
        onClick={toggleSidebar}
        sx={{
          position: 'absolute',
          top: 16, // Near the top, aligning with the logo
          right: -16,
          width: 16,
          height: 32,
          bgcolor: '#ffffff',
          border: '1px solid',
          borderColor: 'divider',
          borderLeft: 'none',
          borderRadius: '0 8px 8px 0',
          display: { xs: 'none', md: 'flex' }, // Hide on mobile drawer
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          zIndex: 1200,
          color: 'text.secondary',
          boxShadow: '2px 0 8px -2px rgba(0,0,0,0.05)',
          transition: 'all 0.2s',
          '&:hover': {
            bgcolor: '#f1f5f9',
            color: 'primary.main',
            width: 20,
            right: -20
          }
        }}
      >
        {isSidebarOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
      </Box>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteId} onClose={() => setDeleteId(null)} sx={{ '& .MuiDialog-paper': { borderRadius: 3, p: 1 } }}>
        <DialogTitle sx={{ fontWeight: 600 }}>{t('deleteChatTitle') as string}</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            {t('deleteChatDesc') as string}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteId(null)} color="inherit" sx={{ fontWeight: 500 }}>{t('cancel') as string}</Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained" disableElevation sx={{ borderRadius: 2, fontWeight: 500 }}>
            {t('delete') as string}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Clear All Confirmation Dialog */}
      <Dialog open={clearAllOpen} onClose={() => setClearAllOpen(false)} sx={{ '& .MuiDialog-paper': { borderRadius: 3, p: 1 } }}>
        <DialogTitle sx={{ fontWeight: 600 }}>{t('clearAllChatsTitle') as string}</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            {t('clearAllChatsDesc') as string}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setClearAllOpen(false)} color="inherit" sx={{ fontWeight: 500 }}>{t('cancel') as string}</Button>
          <Button onClick={handleClearAllConfirm} color="error" variant="contained" disableElevation sx={{ borderRadius: 2, fontWeight: 500 }}>
            {t('clearAll') as string}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Settings Dialog */}
      <Dialog open={settingsOpen} onClose={() => setSettingsOpen(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 600, borderBottom: '1px solid', borderColor: 'divider', pb: 2 }}>
          {t('settings')}
        </DialogTitle>
        <DialogContent sx={{ py: 3 }}>
          <Box sx={{ mb: 4 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1, color: 'text.primary' }}>
              {t('systemPrompt')}
            </Typography>
            <Typography variant="caption" sx={{ display: 'block', mb: 2, color: 'text.secondary' }}>
              {t('systemPromptDesc')}
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={3}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder={language === 'zh' ? '例如：你是一个幽默的编程助手...' : 'e.g. You are a humorous coding assistant...'}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            />
          </Box>

          <Box sx={{ mb: 4 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1, color: 'text.primary' }}>
              {t('language')}
            </Typography>
            <FormControlLabel
              control={
                <Switch
                  checked={language === 'zh'}
                  onChange={(e) => setLanguage(e.target.checked ? 'zh' : 'en')}
                  color="primary"
                />
              }
              label={<Typography variant="body2">{language === 'zh' ? '中文' : 'English'}</Typography>}
            />
          </Box>

          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1, color: 'text.primary' }}>
            {t('about')}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {t('aboutDesc')}
          </Typography>
          
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1, color: 'text.primary' }}>
            {t('features')}
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main' }} />
              <Typography variant="body2">{t('feature1')}</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main' }} />
              <Typography variant="body2">{t('feature2')}</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main' }} />
              <Typography variant="body2">{t('feature3')}</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main' }} />
              <Typography variant="body2">{t('feature4')}</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main' }} />
              <Typography variant="body2">{t('feature5')}</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main' }} />
              <Typography variant="body2">{t('feature6')}</Typography>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          <Button onClick={() => setSettingsOpen(false)} variant="contained" disableElevation sx={{ borderRadius: 2, fontWeight: 500 }}>
            {t('done')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
