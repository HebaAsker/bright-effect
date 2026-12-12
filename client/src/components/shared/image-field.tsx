import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ImageIcon, X } from 'lucide-react';
import { Button } from '../ui/button';
import { Label, FieldError, FieldHint } from '../ui/field';
import { MediaPickerDialog } from './media-picker';
import { useMediaDetail } from '../../features/media/api';
import { cn } from '../../lib/cn';

/** Resolves one media id into a thumbnail, or nothing while it loads. */
export function MediaThumb({ id, className }: { id: string; className?: string }) {
  const media = useMediaDetail(id);
  if (media.isPending) {
    return <div className={cn('animate-pulse rounded-md bg-slate-200/70', className)} />;
  }
  if (!media.data) {
    return (
      <div className={cn('flex items-center justify-center rounded-md bg-slate-100 text-slate-400', className)}>
        <ImageIcon aria-hidden className="size-4" />
      </div>
    );
  }
  return (
    <img
      src={media.data.url}
      alt={media.data.alt?.en || media.data.originalFilename}
      className={cn('rounded-md object-cover', className)}
    />
  );
}

export function ImageField({
  label,
  value,
  onChange,
  required,
  error,
  hint,
}: {
  label: string;
  value: string | null | undefined;
  onChange: (id: string | null) => void;
  required?: boolean;
  error?: string;
  hint?: string;
}) {
  const { t } = useTranslation();
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <div>
      <Label required={required}>{label}</Label>
      <div className="flex items-center gap-3">
        {value ? (
          <MediaThumb id={value} className="size-16 border border-slate-200" />
        ) : (
          <div className="flex size-16 items-center justify-center rounded-md border border-dashed border-slate-300 text-slate-300">
            <ImageIcon aria-hidden className="size-5" />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setPickerOpen(true)}>
            {value ? t('media.replace') : t('media.choose')}
          </Button>
          {value ? (
            <Button size="sm" variant="ghost" onClick={() => onChange(null)}>
              <X aria-hidden className="size-3.5" />
              {t('common.remove')}
            </Button>
          ) : null}
        </div>
      </div>
      <FieldError message={error} />
      {hint ? <FieldHint>{hint}</FieldHint> : null}

      <MediaPickerDialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        selectedIds={value ? [value] : []}
        onSelect={(ids) => onChange(ids[0] ?? null)}
      />
    </div>
  );
}

export function GalleryField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string[];
  onChange: (ids: string[]) => void;
  hint?: string;
}) {
  const { t } = useTranslation();
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <div>
      <Label>{label}</Label>
      {value.length === 0 ? (
        <p className="mb-2 text-xs text-slate-500">{t('media.galleryEmpty')}</p>
      ) : (
        <ul className="mb-2 flex flex-wrap gap-2">
          {value.map((id, index) => (
            <li key={id} className="relative">
              <MediaThumb id={id} className="size-16 border border-slate-200" />
              <button
                type="button"
                onClick={() => onChange(value.filter((item) => item !== id))}
                className="absolute -end-1 -top-1 rounded-full bg-slate-900 p-0.5 text-white hover:bg-red-600"
                aria-label={t('common.remove')}
              >
                <X aria-hidden className="size-3" />
              </button>
              <span className="absolute bottom-0.5 start-0.5 rounded bg-slate-900/70 px-1 text-[10px] text-white">
                {index + 1}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Button size="sm" variant="outline" onClick={() => setPickerOpen(true)}>
        {t('media.addToGallery')}
      </Button>
      {hint ? <FieldHint>{hint}</FieldHint> : null}

      <MediaPickerDialog
        open={pickerOpen}
        multiple
        selectedIds={value}
        onClose={() => setPickerOpen(false)}
        onSelect={(ids) => onChange(ids)}
      />
    </div>
  );
}
