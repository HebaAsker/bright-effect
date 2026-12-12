import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input, Select } from '../../components/ui/input';
import { Pagination } from '../../components/ui/pagination';
import { Table, TBody, TD, TH, THead, TR } from '../../components/ui/table';
import { TableSkeleton } from '../../components/ui/skeleton';
import { EmptyState } from '../../components/shared/empty-state';
import { ErrorState } from '../../components/shared/error-state';
import { PageHeader } from '../../components/shared/page-header';
import { InquiryStatusBadge } from '../../components/shared/status-badge';
import { SearchInput } from '../../components/shared/search-input';
import {
  inquiryStatuses,
  useInquiriesList,
  type InquiryStatus,
} from '../../features/inquiries/api';
import { formatDateTime } from '../../lib/format';

export function InquiriesPage() {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const statusParam = searchParams.get('status') as InquiryStatus | null;
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const inquiries = useInquiriesList({
    page,
    limit: 20,
    status: statusParam ?? undefined,
    search: search || undefined,
    from: from || undefined,
    to: to || undefined,
  });

  const items = inquiries.data?.data ?? [];

  return (
    <div>
      <PageHeader title={t('inquiries.title')} description={t('inquiries.subtitle')} />

      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder={t('inquiries.searchPlaceholder')}
          />

          <Select
            value={statusParam ?? ''}
            onChange={(event) => {
              const value = event.target.value;
              setPage(1);
              if (value) {
                setSearchParams({ status: value });
              } else {
                setSearchParams({});
              }
            }}
            className="w-auto min-w-36"
            aria-label={t('inquiries.filters.status')}
          >
            <option value="">{t('inquiries.filters.allStatuses')}</option>
            {inquiryStatuses.map((status) => (
              <option key={status} value={status}>
                {t(`inquiries.status.${status}`)}
              </option>
            ))}
          </Select>

          <div className="flex items-center gap-1.5">
            <Input
              type="date"
              dir="ltr"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(1);
              }}
              className="w-auto"
              aria-label={t('inquiries.filters.from')}
            />
            <span className="text-xs text-slate-400">–</span>
            <Input
              type="date"
              dir="ltr"
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
                setPage(1);
              }}
              className="w-auto"
              aria-label={t('inquiries.filters.to')}
            />
          </div>
        </div>

        {inquiries.isPending ? (
          <TableSkeleton rows={6} columns={5} />
        ) : inquiries.isError ? (
          <ErrorState error={inquiries.error} onRetry={() => void inquiries.refetch()} />
        ) : items.length === 0 ? (
          <EmptyState title={t('inquiries.emptyTitle')} description={t('inquiries.emptyBody')} />
        ) : (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>{t('inquiries.columns.sender')}</TH>
                  <TH>{t('inquiries.columns.service')}</TH>
                  <TH>{t('inquiries.columns.status')}</TH>
                  <TH>{t('inquiries.columns.received')}</TH>
                  <TH className="text-end">{t('common.actions')}</TH>
                </TR>
              </THead>
              <TBody>
                {items.map((inquiry) => (
                  <TR key={inquiry.id}>
                    <TD>
                      <Link
                        to={`/admin/inquiries/${inquiry.id}`}
                        className="block font-medium text-slate-900 hover:underline"
                      >
                        {inquiry.fullName}
                      </Link>
                      <p className="truncate text-xs text-slate-500" dir="ltr">
                        {inquiry.phone}
                        {inquiry.email ? ` · ${inquiry.email}` : ''}
                      </p>
                    </TD>
                    <TD className="text-xs text-slate-600">
                      {inquiry.service?.title ?? '—'}
                    </TD>
                    <TD>
                      <div className="flex items-center gap-1.5">
                        <InquiryStatusBadge status={inquiry.status} />
                        {inquiry.noteCount > 0 ? (
                          <span className="text-[11px] text-slate-400">
                            {t('inquiries.noteCount', { count: inquiry.noteCount })}
                          </span>
                        ) : null}
                      </div>
                    </TD>
                    <TD className="whitespace-nowrap text-xs text-slate-500">
                      {formatDateTime(inquiry.createdAt, i18n.language)}
                    </TD>
                    <TD>
                      <div className="flex justify-end">
                        <Link to={`/admin/inquiries/${inquiry.id}`}>
                          <Button size="sm" variant="outline">
                            <Eye aria-hidden className="size-3.5" />
                            {t('common.open')}
                          </Button>
                        </Link>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>

            {inquiries.data?.meta ? (
              <Pagination
                meta={inquiries.data.meta}
                onPageChange={setPage}
                disabled={inquiries.isFetching}
              />
            ) : null}
          </>
        )}
      </Card>
    </div>
  );
}
