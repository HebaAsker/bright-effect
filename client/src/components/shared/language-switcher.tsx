import { useTranslation } from 'react-i18next';
import { Languages } from 'lucide-react';
import { supportedLanguages, type SupportedLanguage } from '../../i18n';
import { cn } from '../../lib/cn';

/** Interface language: Arabic (right to left) or English (left to right). */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { i18n, t } = useTranslation();
  const current = (i18n.language === 'en' ? 'en' : 'ar') as SupportedLanguage;

  return (
    <div
      className={cn('inline-flex items-center rounded-md border border-slate-300 bg-white p-0.5', className)}
      role="group"
      aria-label={t('common.interfaceLanguage')}
    >
      <Languages aria-hidden className="mx-1 size-3.5 text-slate-400" />
      {supportedLanguages.map((language) => (
        <button
          key={language}
          type="button"
          onClick={() => void i18n.changeLanguage(language)}
          aria-pressed={current === language}
          className={cn(
            'rounded px-2 py-1 text-xs font-medium transition-colors',
            current === language
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100',
          )}
        >
          {language === 'ar' ? 'العربية' : 'English'}
        </button>
      ))}
    </div>
  );
}
