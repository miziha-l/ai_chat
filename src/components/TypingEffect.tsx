'use client';

import React, { useState, useEffect } from 'react';

export default function TypingEffect({ content, speed = 10, onComplete }: { content: string, speed?: number, onComplete?: () => void }) {
  const [displayedContent, setDisplayedContent] = useState('');

  useEffect(() => {
    let i = 0;
    const intervalId = setInterval(() => {
      setDisplayedContent(content.substring(0, i + 1));
      i++;
      if (i >= content.length) {
        clearInterval(intervalId);
        if (onComplete) onComplete();
      }
    }, speed);

    return () => clearInterval(intervalId);
  }, [content, speed, onComplete]);

  return <>{displayedContent}</>;
}