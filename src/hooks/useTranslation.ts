'use client';

import { useChatStore } from '@/store/chatStore';
import { en } from '@/locales/en';
import { zh } from '@/locales/zh';

const translations = {
  en,
  zh,
};

export function useTranslation() {
  const language = useChatStore((state) => state.language || 'en');
  
  const t = (key: keyof typeof en) => {
    return translations[language][key] || en[key] || key;
  };

  return { t, language };
}