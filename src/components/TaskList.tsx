'use client';

import React, { useState, useEffect } from 'react';
import { 
  Box, IconButton, Typography, Badge, Popover, List, ListItem, 
  CircularProgress, Tooltip, Dialog
} from '@mui/material';
import { Clapperboard, CheckCircle2, XCircle, Play, X } from 'lucide-react';
import { useChatStore } from '@/store/chatStore';

export default function TaskList() {
  const { videoTasks, updateVideoTask } = useChatStore();
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const processingTasks = videoTasks.filter(t => t.status === 'PROCESSING');

  // Polling hook
  useEffect(() => {
    if (processingTasks.length === 0) return;

    const interval = setInterval(() => {
      processingTasks.forEach(async (task) => {
        try {
          const res = await fetch(`/api/tasks/check?taskId=${task.taskId}`);
          if (!res.ok) return;
          const data = await res.json();

          if (data.task_status === 'SUCCESS') {
            updateVideoTask(task.taskId, {
              status: 'SUCCESS',
              video_url: data.video_result?.[0]?.url
            });
          } else if (data.task_status === 'FAIL') {
            updateVideoTask(task.taskId, { status: 'FAIL' });
          }
        } catch (e) {
          console.error('Polling error', e);
        }
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [processingTasks, updateVideoTask]);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const open = Boolean(anchorEl);

  return (
    <>
      <Tooltip title="Video Generation Tasks">
        <IconButton onClick={handleClick} size="small" sx={{ color: 'text.secondary', '&:hover': { color: 'primary.main', bgcolor: 'rgba(37,99,235,0.08)' } }}>
          <Badge badgeContent={processingTasks.length} color="primary" sx={{ '& .MuiBadge-badge': { scale: 0.8 } }}>
            <Clapperboard size={20} />
          </Badge>
        </IconButton>
      </Tooltip>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        sx={{
          '& .MuiPopover-paper': { width: 320, maxHeight: 400, borderRadius: 3, mt: 1, border: '1px solid', borderColor: 'divider', boxShadow: '0 12px 32px rgba(0,0,0,0.1)' }
        }}
      >
        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider', bgcolor: '#f8fafc' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Task Center</Typography>
        </Box>
        <List sx={{ p: 0 }}>
          {videoTasks.length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center', color: 'text.disabled' }}>
              <Typography variant="body2">No active tasks.</Typography>
            </Box>
          ) : (
            videoTasks.map(task => (
              <ListItem key={task.taskId} divider sx={{ px: 2, py: 1.5, display: 'flex', gap: 2, alignItems: 'center' }}>
                <Box sx={{ position: 'relative', width: 40, height: 40, borderRadius: 2, bgcolor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' }}>
                  {task.status === 'PROCESSING' && <CircularProgress size={20} thickness={4} sx={{ color: '#8b5cf6' }} />}
                  {task.status === 'FAIL' && <XCircle size={20} color="#ef4444" />}
                  {task.status === 'SUCCESS' && task.video_url && (
                    <>
                      <video src={task.video_url} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.6 }} />
                      <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(0,0,0,0.2)', cursor: 'pointer', '&:hover': { bgcolor: 'rgba(0,0,0,0.4)' } }} onClick={() => setPreviewUrl(task.video_url!)}>
                        <Play size={16} color="#fff" fill="#fff" />
                      </Box>
                    </>
                  )}
                  {task.status === 'SUCCESS' && !task.video_url && <CheckCircle2 size={20} color="#10b981" />}
                </Box>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography variant="caption" sx={{ display: 'block', fontWeight: 600, color: 'text.primary' }}>
                    {task.status === 'PROCESSING' ? 'Generating Video...' : task.status === 'SUCCESS' ? 'Video Ready' : 'Failed'}
                  </Typography>
                  <Typography variant="caption" noWrap sx={{ display: 'block', color: 'text.secondary' }}>
                    {task.prompt}
                  </Typography>
                </Box>
              </ListItem>
            ))
          )}
        </List>
      </Popover>

      {/* Video Preview Modal */}
      <Dialog 
        open={!!previewUrl} 
        onClose={() => setPreviewUrl(null)}
        maxWidth="lg"
        sx={{ '& .MuiDialog-paper': { bgcolor: 'transparent', boxShadow: 'none', overflow: 'hidden' } }}
      >
        <Box sx={{ position: 'relative' }}>
          <IconButton
            onClick={() => setPreviewUrl(null)}
            sx={{ position: 'absolute', top: -16, right: -16, bgcolor: 'rgba(0,0,0,0.5)', color: 'white', '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' }, zIndex: 10 }}
          >
            <X size={20} />
          </IconButton>
          {previewUrl && (
            <video src={previewUrl} controls autoPlay loop style={{ maxWidth: '100%', maxHeight: '90vh', borderRadius: 12, display: 'block' }} />
          )}
        </Box>
      </Dialog>
    </>
  );
}
