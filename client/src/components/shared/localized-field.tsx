import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { Controller, useFormState, useWatch, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Input, Textarea } from '../ui/input';
import { FieldError, FieldHint, Label } from '../ui/field';
import { cn } from '../../lib/cn';

export type EditingLanguage = 'ar' | 'en';

interface EditingLanguageValue {
  language: EditingLanguage;
  setLanguage: (language: EditingLanguage) => void;
}

const EditingLanguageContext = createContext<EditingLanguageValue | null>(null);

/**
 * One language is edited at a time. The switch sits at the top of the form and
 * every bilingual field follows it, so a form never shows two of everything.
 */
export function EditingLanguageProvider({
  children,
  initial = 'ar',
}: {
  children: ReactNode;
  initial?: EditingLanguage;
}) {
  const [language, setLanguage] = useState<EditingLanguage>(initial);
  const value = useMemo(() => ({ language, setLanguage }), [language]);

  return <EditingLanguageContext.Provider value={value}>{children}</EditingLanguageContext.Provider>;
}

export function useEditingLanguage(): EditingLanguageValue {
  const context = useContext(EditingLanguageContext);
  if (!context) throw new Error('useEditingLanguage must be used inside EditingLanguageProvider');
  return context;
}

export function FormLanguageTabs() {
  const { language, setLanguage } = useEditingLanguage();
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium text-slate-500">{t('common.editingLanguage')}</span>
      <div
        role="group"
        aria-label={t('common.editingLanguage')}
        className="inline-flex rounded-md border border-slate-300 bg-white p-0.5"
      >
        {(['ar', 'en'] as const).map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => setLanguage(code)}
            aria-pressed={language === code}
            className={cn(
              'rounded px-3 py-1 text-xs font-medium transition-colors',
              language === code ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100',
            )}
          >
            {code === 'ar' ? t('common.arabic') : t('common.english')}
          </button>
        ))}
      </div>
    </div>
  );
}

function pickError(errors: unknown, path: string): string | undefined {
  let current: unknown = errors;
  for (const part of path.split('.')) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  const message = (current as { message?: unknown } | undefined)?.message;
  return typeof message === 'string' ? message : undefined;
}

export interface LocalizedFieldProps<T extends FieldValues> {
  control: Control<T>;
  /** Path of the pair, without the language: "title" registers title.ar and title.en. */
  name: FieldPath<T>;
  label: string;
  required?: boolean;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  hint?: ReactNode;
  maxLength?: number;
}

export function LocalizedField<T extends FieldValues>({
  control,
  name,
  label,
  required,
  multiline = false,
  rows = 4,
  placeholder,
  hint,
  maxLength,
}: LocalizedFieldProps<T>) {
  const { language } = useEditingLanguage();
  const { t } = useTranslation();
  const { errors } = useFormState({ control });
  const pair = useWatch({ control, name }) as { ar?: string; en?: string } | undefined;

  const path = `${String(name)}.${language}` as FieldPath<T>;
  const otherLanguage: EditingLanguage = language === 'ar' ? 'en' : 'ar';
  const otherPath = `${String(name)}.${otherLanguage}` as FieldPath<T>;
  const error = pickError(errors, path) ?? pickError(errors, otherPath);
  const otherEmpty = required ? !(pair?.[otherLanguage] ?? '').trim() : false;

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <Label htmlFor={path} required={required} className="mb-0">
          {label}
          <span className="ms-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500">
            {language}
          </span>
        </Label>
        {otherEmpty ? (
          <span className="text-[11px] font-medium text-amber-700">
            {t('common.otherLanguageMissing', {
              language: otherLanguage === 'ar' ? t('common.arabic') : t('common.english'),
            })}
          </span>
        ) : null}
      </div>

      <Controller
        control={control}
        name={path}
        render={({ field }) =>
          multiline ? (
            <Textarea
              id={path}
              rows={rows}
              dir={language === 'ar' ? 'rtl' : 'ltr'}
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              ref={field.ref}
              invalid={Boolean(error)}
              placeholder={placeholder}
              maxLength={maxLength}
            />
          ) : (
            <Input
              id={path}
              dir={language === 'ar' ? 'rtl' : 'ltr'}
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              ref={field.ref}
              invalid={Boolean(error)}
              placeholder={placeholder}
              maxLength={maxLength}
            />
          )
        }
      />

      <FieldError message={error} />
      {hint ? <FieldHint>{hint}</FieldHint> : null}
    </div>
  );
}
