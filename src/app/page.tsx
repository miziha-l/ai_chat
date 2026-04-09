'use client';

import React, { useEffect, useState } from 'react';
import { Box, Drawer, IconButton, useMediaQuery, useTheme } from '@mui/material';
import { Menu } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import ChatArea from '@/components/ChatArea';
import { useChatStore } from '@/store/chatStore';

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isSidebarOpen } = useChatStore();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  if (!mounted) {
    return null; // prevent hydration mismatch
  }

  return (
    <Box sx={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden' }}>
      {isMobile ? (
        <>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ position: 'absolute', top: 12, left: 16, zIndex: 1100 }}
          >
            <Menu />
          </IconButton>
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={handleDrawerToggle}
            ModalProps={{
              keepMounted: true, // Better open performance on mobile.
            }}
            sx={{
              display: { xs: 'block', md: 'none' },
              '& .MuiDrawer-paper': { boxSizing: 'border-box', width: 280 },
            }}
          >
            <Box onClick={handleDrawerToggle}>
              <Sidebar />
            </Box>
          </Drawer>
        </>
      ) : (
        <Box 
          sx={{ 
            width: isSidebarOpen ? 280 : 72, 
            flexShrink: 0, 
            transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)', 
            position: 'relative',
            zIndex: 100
          }}
        >
          <Sidebar />
        </Box>
      )}
      
      <Box sx={{ flexGrow: 1, position: 'relative', minWidth: 0 }}>
        <ChatArea />
      </Box>
    </Box>
  );
}
