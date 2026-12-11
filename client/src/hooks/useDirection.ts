import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Keeps the document language and direction in sync with the active locale.
 * Arabic is right to left, English is left to right.
 */
export function useDirection(): { language: string; direction: 'rtl' | 'ltr' } {
  const { i18n } = useTranslation();
  const language = i18n.language === 'en' ? 'en' : 'ar';
  const direction = language === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
  }, [language, direction]);

  return { language, direction };
}
