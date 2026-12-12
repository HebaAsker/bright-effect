import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Mail, MessageCircle, Phone, Send, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardBody, CardHeader } from '../../components/ui/card';
import { Select, Textarea } from '../../components/ui/input';
import { Field } from '../../components/ui/field';
import { Alert } from '../../components/ui/alert';
import { Skeleton } from '../../components/ui/skeleton';
import { useToast } from '../../components/ui/toast';
import { ConfirmDialog } from '../../components/shared/confirm-dialog';
import { ErrorState } from '../../components/shared/error-state';
import { PageHeader } from '../../components/shared/page-header';
import { InquiryStatusBadge } from '../../components/shared/status-badge';
import {
  inquiryStatuses,
  useAddInquiryNote,
  useDeleteInquiry,
  useInquiryDetail,
  useSetInquiryStatus,
  type InquiryStatus,
} from '../../features/inquiries/api';
import { formatDateTime } from '../../lib/format';
import { messageFor } from '../../lib/errors';

export function InquiryDetailPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const inquiry = useInquiryDetail(id);
  const setStatus = useSetInquiryStatus();
  const addNote = useAddInquiryNote();
  const deleteInquiry = useDeleteInquiry();

  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (inquiry.isPending) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (inquiry.isError) {
    return <ErrorState error={inquiry.error} onRetry={() => void inquiry.refetch()} />;
  }

  const data = inquiry.data;
  const digits = data.phone.replace(/[^\d]/g, '');

  return (
    <div>
      <PageHeader
        title={data.fullName}
        description={t('inquiries.receivedAt', {
          date: formatDateTime(data.createdAt, i18n.language),
        })}
        actions={
          <>
            <Link to="/admin/inquiries">
              <Button variant="outline" size="sm">
                <ArrowLeft aria-hidden className="size-4 rtl:rotate-180" />
                {t('common.back')}
              </Button>
            </Link>
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)}>
              <Trash2 aria-hidden className="size-3.5 text-red-600" />
              {t('common.delete')}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader
              title={t('inquiries.message')}
              actions={<InquiryStatusBadge status={data.status} />}
            />
            <CardBody>
              <p className="whitespace-pre-wrap text-sm text-slate-700">{data.message}</p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title={t('inquiries.notes')}
              description={t('inquiries.notesHint')}
            />
            <CardBody className="space-y-3">
              {data.notes.length === 0 ? (
                <p className="text-xs text-slate-500">{t('inquiries.noNotes')}</p>
              ) : (
                <ul className="space-y-2">
                  {data.notes.map((item) => (
                    <li key={item.id} className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
                      <p className="whitespace-pre-wrap text-sm text-slate-700">{item.body}</p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {formatDateTime(item.createdAt, i18n.language)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              {noteError ? <Alert tone="error">{noteError}</Alert> : null}

              <div>
                <Field label={t('inquiries.addNote')} htmlFor="note">
                  <Textarea
                    id="note"
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    maxLength={2000}
                    placeholder={t('inquiries.addNotePlaceholder')}
                  />
                </Field>
                <div className="mt-2 flex justify-end">
                  <Button
                    size="sm"
                    loading={addNote.isPending}
                    onClick={() => {
                      const body = note.trim();
                      if (!body) {
                        setNoteError(t('validation.required'));
                        return;
                      }
                      setNoteError(null);
                      addNote.mutate(
                        { id: data.id, body },
                        {
                          onSuccess: () => {
                            setNote('');
                            toast.show('success', t('inquiries.noteAdded'));
                          },
                          onError: (error) => setNoteError(messageFor(error, t)),
                        },
                      );
                    }}
                  >
                    <Send aria-hidden className="size-3.5 rtl:rotate-180" />
                    {t('inquiries.saveNote')}
                  </Button>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title={t('inquiries.statusTitle')} />
            <CardBody className="space-y-2">
              <Select
                value={data.status}
                disabled={setStatus.isPending}
                onChange={(event) =>
                  setStatus.mutate(
                    { id: data.id, status: event.target.value as InquiryStatus },
                    {
                      onSuccess: () => toast.show('success', t('inquiries.statusChanged')),
                      onError: (error) => toast.show('error', messageFor(error, t)),
                    },
                  )
                }
                aria-label={t('inquiries.statusTitle')}
              >
                {inquiryStatuses.map((status) => (
                  <option key={status} value={status}>
                    {t(`inquiries.status.${status}`)}
                  </option>
                ))}
              </Select>
              <p className="text-[11px] text-slate-500">{t('inquiries.statusHint')}</p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('inquiries.contact')} />
            <CardBody className="space-y-2 text-sm">
              <a
                href={`tel:${data.phone.replace(/\s/g, '')}`}
                className="flex items-center gap-2 text-slate-700 hover:underline"
                dir="ltr"
              >
                <Phone aria-hidden className="size-3.5 text-slate-400" />
                {data.phone}
              </a>
              {data.email ? (
                <a
                  href={`mailto:${data.email}`}
                  className="flex items-center gap-2 break-all text-slate-700 hover:underline"
                  dir="ltr"
                >
                  <Mail aria-hidden className="size-3.5 text-slate-400" />
                  {data.email}
                </a>
              ) : null}
              {digits ? (
                <a
                  href={`https://wa.me/${digits}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 text-slate-700 hover:underline"
                >
                  <MessageCircle aria-hidden className="size-3.5 text-slate-400" />
                  {t('inquiries.openWhatsapp')}
                </a>
              ) : null}

              <dl className="mt-3 space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-600">
                <div className="flex justify-between gap-2">
                  <dt>{t('inquiries.fields.service')}</dt>
                  <dd className="font-medium text-slate-800">{data.service?.title ?? '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>{t('inquiries.fields.source')}</dt>
                  <dd className="font-medium text-slate-800">
                    {t(`inquiries.source.${data.source}`)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>{t('inquiries.fields.locale')}</dt>
                  <dd className="font-medium text-slate-800">
                    {data.locale === 'ar' ? t('common.arabic') : t('common.english')}
                  </dd>
                </div>
              </dl>
            </CardBody>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={t('inquiries.deleteTitle')}
        message={t('inquiries.deleteMessage', { name: data.fullName })}
        confirmLabel={t('common.delete')}
        loading={deleteInquiry.isPending}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() =>
          deleteInquiry.mutate(data.id, {
            onSuccess: () => {
              toast.show('success', t('inquiries.deleted'));
              navigate('/admin/inquiries');
            },
            onError: (error) => {
              toast.show('error', messageFor(error, t));
              setConfirmDelete(false);
            },
          })
        }
      />
    </div>
  );
}
