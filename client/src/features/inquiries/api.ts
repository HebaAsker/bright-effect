import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request, requestWithMeta } from '../../api/httpClient';
import { endpoints } from '../../api/endpoints';

export const inquiryStatuses = [
  'new',
  'in_review',
  'contacted',
  'in_progress',
  'completed',
  'cancelled',
] as const;

export type InquiryStatus = (typeof inquiryStatuses)[number];

export type InquirySource = 'contact_page' | 'service_page' | 'project_page' | 'home_cta';

export interface InquiryListItem {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  service: { id: string; slug: string; title: string } | null;
  message: string;
  status: InquiryStatus;
  source: InquirySource;
  locale: 'ar' | 'en';
  noteCount: number;
  createdAt: string;
}

export interface InquiryDetail extends InquiryListItem {
  notes: Array<{ id: string; body: string; authorId: string; createdAt: string }>;
  updatedAt: string;
}

export interface InquiryListParams {
  status?: InquiryStatus;
  service?: string;
  search?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
  sort?: '-createdAt' | 'createdAt';
}

export const inquiryKeys = {
  all: ['inquiries'] as const,
  list: (params: InquiryListParams) => ['inquiries', 'list', params] as const,
  detail: (id: string) => ['inquiries', 'detail', id] as const,
};

export function useInquiriesList(params: InquiryListParams) {
  return useQuery({
    queryKey: inquiryKeys.list(params),
    queryFn: ({ signal }) =>
      requestWithMeta<InquiryListItem[]>(endpoints.inquiries.list(), {
        query: {
          status: params.status,
          service: params.service,
          search: params.search,
          from: params.from,
          to: params.to,
          page: params.page ?? 1,
          limit: params.limit ?? 20,
          sort: params.sort,
        },
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useInquiryDetail(id: string | undefined) {
  return useQuery({
    queryKey: inquiryKeys.detail(id ?? 'none'),
    queryFn: ({ signal }) =>
      request<InquiryDetail>(endpoints.inquiries.detail(id as string), { signal }),
    enabled: Boolean(id),
  });
}

export function useSetInquiryStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: InquiryStatus }) =>
      request<InquiryDetail>(endpoints.inquiries.status(id), { method: 'PATCH', body: { status } }),
    onSuccess: (inquiry) => {
      queryClient.setQueryData(inquiryKeys.detail(inquiry.id), inquiry);
      void queryClient.invalidateQueries({ queryKey: inquiryKeys.all });
    },
  });
}

export function useAddInquiryNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) =>
      request<InquiryDetail>(endpoints.inquiries.notes(id), { method: 'POST', body: { body } }),
    onSuccess: (inquiry) => {
      queryClient.setQueryData(inquiryKeys.detail(inquiry.id), inquiry);
      void queryClient.invalidateQueries({ queryKey: inquiryKeys.all });
    },
  });
}

export function useDeleteInquiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => request<void>(endpoints.inquiries.detail(id), { method: 'DELETE' }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: inquiryKeys.all }),
  });
}
