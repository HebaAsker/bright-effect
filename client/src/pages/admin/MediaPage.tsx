import { useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Check, Copy, Pencil, Trash2, Upload } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Field } from '../../components/ui/field';
import { Dialog } from '../../components/ui/dialog';
import { Alert } from '../../components/ui/alert';
import { Pagination } from '../../components/ui/pagination';
import { Skeleton } from '../../components/ui/skeleton';
import { useToast } from '../../components/ui/toast';
import { ConfirmDialog } from '../../components/shared/confirm-dialog';
import { EmptyState } from '../../components/shared/empty-state';
import { ErrorState } from '../../components/shared/error-state';
import { PageHeader } from '../../components/shared/page-header';
import { SearchInput } from '../../components/shared/search-input';
import {
  EditingLanguageProvider,
  FormLanguageTabs,
  LocalizedField,
} from '../../components/shared/localized-field';
import {
  useDeleteMedia,
  useMediaList,
  useUpdateMedia,
  useUploadMedia,
  type MediaItem,
} from '../../features/media/api';
import { formatBytes, formatDateTime } from '../../lib/format';
import { messageFor } from '../../lib/errors';
import { ApiError } from '../../api/httpClient';

interface MediaEditValues {
  alt: { ar: string; en: string };
  caption: { ar: string; en: string };
  tags: string;
}

export function MediaPage() {
  const { t, i18n } = useTranslation();
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [folder, setFolder] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFolder, setUploadFolder] = useState('general');
  const [uploadTags, setUploadTags] = useState('');
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MediaItem | null>(null);
  const [deleteBlockers, setDeleteBlockers] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const media = useMediaList({
    page,
    limit: 24,
    search: search || undefined,
    folder: folder || undefined,
  });
  const upload = useUploadMedia();
  const updateMedia = useUpdateMedia();
  const deleteMedia = useDeleteMedia();

  const form = useForm<MediaEditValues>({
    defaultValues: { alt: { ar: '', en: '' }, caption: { ar: '', en: '' }, tags: '' },
  });

  const items = useMemo(() => media.data?.data ?? [], [media.data]);

  const startEdit = (item: MediaItem) => {
    setEditing(item);
    form.reset({
      alt: item.alt ?? { ar: '', en: '' },
      caption: item.caption ?? { ar: '', en: '' },
      tags: item.tags.join(', '),
    });
  };

  const copyUrl = async (item: MediaItem) => {
    try {
      await navigator.clipboard.writeText(item.url);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.show('error', t('media.copyFailed'));
    }
  };

  const onUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    upload.mutate(
      {
        files: Array.from(files),
        folder: uploadFolder || 'general',
        tags: uploadTags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      },
      {
        onSuccess: () => {
          toast.show('success', t('media.uploaded'));
          setUploadOpen(false);
          setUploadTags('');
          if (fileInput.current) fileInput.current.value = '';
        },
        onError: (error) => toast.show('error', messageFor(error, t)),
      },
    );
  };

  return (
    <div>
      <PageHeader
        title={t('media.title')}
        description={t('media.subtitle')}
        actions={
          <Button onClick={() => setUploadOpen(true)}>
            <Upload aria-hidden className="size-4" />
            {t('media.upload')}
          </Button>
        }
      />

      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder={t('media.searchPlaceholder')}
          />
          <Input
            value={folder}
            onChange={(event) => {
              setFolder(event.target.value);
              setPage(1);
            }}
            placeholder={t('media.folderFilter')}
            className="w-auto min-w-40"
            dir="ltr"
            aria-label={t('media.folderFilter')}
          />
        </div>

        {media.isPending ? (
          <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="aspect-4/3 w-full" />
            ))}
          </div>
        ) : media.isError ? (
          <ErrorState error={media.error} onRetry={() => void media.refetch()} />
        ) : items.length === 0 ? (
          <EmptyState
            title={t('media.emptyTitle')}
            description={t('media.emptyBody')}
            action={
              <Button size="sm" onClick={() => setUploadOpen(true)}>
                <Upload aria-hidden className="size-4" />
                {t('media.upload')}
              </Button>
            }
          />
        ) : (
          <ul className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => (
              <li
                key={item.id}
                className="group overflow-hidden rounded-md border border-slate-200 bg-white"
              >
                <div className="relative aspect-4/3 bg-slate-100">
                  <img
                    src={item.url}
                    alt={item.alt?.en || item.originalFilename}
                    className="size-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-slate-900/60 to-transparent p-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      type="button"
                      onClick={() => void copyUrl(item)}
                      className="rounded bg-white/90 p-1 text-slate-700 hover:bg-white"
                      title={t('media.copyUrl')}
                    >
                      {copiedId === item.id ? (
                        <Check aria-hidden className="size-3.5 text-emerald-600" />
                      ) : (
                        <Copy aria-hidden className="size-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="rounded bg-white/90 p-1 text-slate-700 hover:bg-white"
                      title={t('common.edit')}
                    >
                      <Pencil aria-hidden className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteBlockers([]);
                        setPendingDelete(item);
                      }}
                      className="rounded bg-white/90 p-1 text-red-600 hover:bg-white"
                      title={t('common.delete')}
                    >
                      <Trash2 aria-hidden className="size-3.5" />
                    </button>
                  </div>
                </div>
                <div className="px-2 py-1.5">
                  <p className="truncate text-xs font-medium text-slate-800" title={item.originalFilename}>
                    {item.originalFilename}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {formatBytes(item.bytes)}
                    {item.width && item.height ? ` · ${item.width}×${item.height}` : ''}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {formatDateTime(item.createdAt, i18n.language)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}

        {media.data?.meta ? (
          <Pagination meta={media.data.meta} onPageChange={setPage} disabled={media.isFetching} />
        ) : null}
      </Card>

      <Dialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title={t('media.upload')}
        description={t('media.uploadHint')}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setUploadOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              size="sm"
              loading={upload.isPending}
              onClick={() => onUpload(fileInput.current?.files ?? null)}
            >
              {t('media.upload')}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label={t('media.fields.files')} htmlFor="media-files" required hint={t('media.fields.filesHint')}>
            <input
              id="media-files"
              ref={fileInput}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="block w-full text-sm text-slate-700 file:me-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:text-white hover:file:bg-slate-800"
            />
          </Field>
          <Field label={t('media.fields.folder')} htmlFor="media-folder">
            <Input
              id="media-folder"
              dir="ltr"
              value={uploadFolder}
              onChange={(event) => setUploadFolder(event.target.value)}
              placeholder="general"
            />
          </Field>
          <Field label={t('media.fields.tags')} htmlFor="media-tags" hint={t('media.fields.tagsHint')}>
            <Input
              id="media-tags"
              dir="ltr"
              value={uploadTags}
              onChange={(event) => setUploadTags(event.target.value)}
            />
          </Field>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={t('media.editTitle')}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              size="sm"
              loading={updateMedia.isPending}
              onClick={() => {
                if (!editing) return;
                const values = form.getValues();
                updateMedia.mutate(
                  {
                    id: editing.id,
                    alt: values.alt,
                    caption: values.caption,
                    tags: values.tags
                      .split(',')
                      .map((tag) => tag.trim())
                      .filter(Boolean),
                  },
                  {
                    onSuccess: () => {
                      toast.show('success', t('media.updated'));
                      setEditing(null);
                    },
                    onError: (error) => toast.show('error', messageFor(error, t)),
                  },
                );
              }}
            >
              {t('common.save')}
            </Button>
          </>
        }
      >
        <EditingLanguageProvider>
          <div className="space-y-4">
            <div className="flex justify-end">
              <FormLanguageTabs />
            </div>
            {editing ? (
              <img
                src={editing.url}
                alt={editing.alt?.en || editing.originalFilename}
                className="max-h-48 w-full rounded-md border border-slate-200 object-contain"
              />
            ) : null}
            <LocalizedField control={form.control} name="alt" label={t('media.fields.alt')} maxLength={200} />
            <LocalizedField
              control={form.control}
              name="caption"
              label={t('media.fields.caption')}
              multiline
              rows={2}
            />
            <Field label={t('media.fields.tags')} htmlFor="media-edit-tags" hint={t('media.fields.tagsHint')}>
              <Input id="media-edit-tags" dir="ltr" {...form.register('tags')} />
            </Field>
          </div>
        </EditingLanguageProvider>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t('media.deleteTitle')}
        message={t('media.deleteMessage', { name: pendingDelete?.originalFilename ?? '' })}
        confirmLabel={t('common.delete')}
        loading={deleteMedia.isPending}
        onClose={() => {
          setPendingDelete(null);
          setDeleteBlockers([]);
        }}
        onConfirm={() => {
          if (!pendingDelete) return;
          deleteMedia.mutate(pendingDelete.id, {
            onSuccess: () => {
              toast.show('success', t('media.deleted'));
              setPendingDelete(null);
            },
            onError: (error) => {
              if (error instanceof ApiError && error.code === 'MEDIA_IN_USE') {
                const details = error.details as
                  | { usages?: Array<{ model?: string; field?: string; label?: string }> }
                  | undefined;
                setDeleteBlockers(
                  (details?.usages ?? []).map(
                    (usage) => `${usage.label ?? usage.field ?? ''} (${usage.model ?? ''})`,
                  ),
                );
                return;
              }
              toast.show('error', messageFor(error, t));
              setPendingDelete(null);
            },
          });
        }}
      />

      {deleteBlockers.length > 0 ? (
        <div className="fixed inset-x-0 bottom-4 z-[70] mx-auto w-full max-w-md px-4">
          <Alert tone="error" title={t('media.inUse')}>
            <ul className="list-inside list-disc text-xs">
              {deleteBlockers.map((blocker) => (
                <li key={blocker}>{blocker}</li>
              ))}
            </ul>
          </Alert>
        </div>
      ) : null}
    </div>
  );
}
