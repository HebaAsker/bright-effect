import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { Dialog } from '../ui/dialog';
import { Button } from '../ui/button';
import { EmptyState } from './empty-state';
import { ErrorState } from './error-state';
import { Skeleton } from '../ui/skeleton';
import { SearchInput } from './search-input';
import { Pagination } from '../ui/pagination';
import { useMediaList } from '../../features/media/api';
import { cn } from '../../lib/cn';

export function MediaPickerDialog({
  open,
  onClose,
  onSelect,
  multiple = false,
  selectedIds = [],
  title,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (ids: string[]) => void;
  multiple?: boolean;
  selectedIds?: string[];
  title?: string;
}) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selection, setSelection] = useState<string[]>(selectedIds);

  useEffect(() => {
    if (open) {
      setSelection(selectedIds);
      setPage(1);
    }
  }, [open, selectedIds]);

  const media = useMediaList({ page, limit: 24, search: search || undefined });

  const toggle = (id: string) => {
    setSelection((current) => {
      if (!multiple) return [id];
      return current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      title={title ?? t('media.choose')}
      description={multiple ? t('media.chooseManyHint') : t('media.chooseOneHint')}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            size="sm"
            disabled={selection.length === 0}
            onClick={() => {
              onSelect(selection);
              onClose();
            }}
          >
            {t('media.useSelection', { count: selection.length })}
          </Button>
        </>
      }
    >
      <div className="mb-3">
        <SearchInput value={search} onChange={setSearch} placeholder={t('media.searchPlaceholder')} />
      </div>

      {media.isPending ? (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="aspect-4/3 w-full" />
          ))}
        </div>
      ) : media.isError ? (
        <ErrorState error={media.error} onRetry={() => void media.refetch()} />
      ) : media.data.data.length === 0 ? (
        <EmptyState title={t('media.emptyTitle')} description={t('media.emptyBody')} />
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {media.data.data.map((item) => {
            const isSelected = selection.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggle(item.id)}
                aria-pressed={isSelected}
                className={cn(
                  'group relative overflow-hidden rounded-md border-2 bg-slate-50 text-start transition-colors',
                  isSelected ? 'border-slate-900' : 'border-transparent hover:border-slate-300',
                )}
              >
                <img
                  src={item.url}
                  alt={item.alt?.en || item.originalFilename}
                  className="aspect-4/3 w-full object-cover"
                  loading="lazy"
                />
                {isSelected ? (
                  <span className="absolute end-1 top-1 rounded-full bg-slate-900 p-1 text-white">
                    <Check aria-hidden className="size-3" />
                  </span>
                ) : null}
                <span className="block truncate px-1.5 py-1 text-[11px] text-slate-600">
                  {item.originalFilename}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {media.data?.meta ? (
        <Pagination meta={media.data.meta} onPageChange={setPage} disabled={media.isFetching} />
      ) : null}
    </Dialog>
  );
}
