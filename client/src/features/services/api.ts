import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request, requestWithMeta } from '../../api/httpClient';
import { endpoints } from '../../api/endpoints';

export interface LocalizedPair {
  ar: string;
  en: string;
}

export interface ServiceAdmin {
  id: string;
  title: LocalizedPair;
  slug: string;
  shortDescription: LocalizedPair;
  description: LocalizedPair;
  categoryId: string;
  coverImageId: string;
  galleryIds: string[];
  relatedProjectIds: string[];
  order: number;
  isActive: boolean;
  seo: {
    title: LocalizedPair | null;
    description: LocalizedPair | null;
    ogImageId: string | null;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceListParams {
  category?: string;
  search?: string;
  isActive?: 'true' | 'false';
  page?: number;
  limit?: number;
  sort?: 'order' | '-createdAt' | 'title';
}

export interface ServiceWriteBody {
  title: LocalizedPair;
  slug?: string;
  shortDescription: LocalizedPair;
  description: LocalizedPair;
  categoryId: string;
  coverImageId: string;
  galleryIds: string[];
  relatedProjectIds: string[];
  order: number;
  isActive: boolean;
  seo?: {
    title: LocalizedPair;
    description: LocalizedPair;
    ogImageId: string | null;
  };
}

export const serviceKeys = {
  all: ['services'] as const,
  list: (params: ServiceListParams) => ['services', 'list', params] as const,
  detail: (id: string) => ['services', 'detail', id] as const,
  options: ['services', 'options'] as const,
};

export function useServicesList(params: ServiceListParams) {
  return useQuery({
    queryKey: serviceKeys.list(params),
    queryFn: ({ signal }) =>
      requestWithMeta<ServiceAdmin[]>(endpoints.services.list(), {
        query: {
          category: params.category,
          search: params.search,
          isActive: params.isActive,
          page: params.page ?? 1,
          limit: params.limit ?? 20,
          sort: params.sort,
        },
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useServiceOptions() {
  return useQuery({
    queryKey: serviceKeys.options,
    queryFn: ({ signal }) =>
      requestWithMeta<ServiceAdmin[]>(endpoints.services.list(), {
        query: { page: 1, limit: 60, sort: 'order' },
        signal,
      }),
    staleTime: 5 * 60_000,
  });
}

export function useServiceDetail(id: string | undefined) {
  return useQuery({
    queryKey: serviceKeys.detail(id ?? 'none'),
    queryFn: ({ signal }) => request<ServiceAdmin>(endpoints.services.detail(id as string), { signal }),
    enabled: Boolean(id),
  });
}

function useInvalidateServices() {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: serviceKeys.all });
}

export function useCreateService() {
  const invalidate = useInvalidateServices();
  return useMutation({
    mutationFn: (body: ServiceWriteBody) =>
      request<ServiceAdmin>(endpoints.services.create(), { method: 'POST', body }),
    onSuccess: invalidate,
  });
}

export function useUpdateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<ServiceWriteBody> }) =>
      request<ServiceAdmin>(endpoints.services.detail(id), { method: 'PATCH', body }),
    onSuccess: (service) => {
      queryClient.setQueryData(serviceKeys.detail(service.id), service);
      void queryClient.invalidateQueries({ queryKey: serviceKeys.all });
    },
  });
}

export function useDeleteService() {
  const invalidate = useInvalidateServices();
  return useMutation({
    mutationFn: (id: string) => request<void>(endpoints.services.detail(id), { method: 'DELETE' }),
    onSuccess: invalidate,
  });
}

export function useSetServiceActive() {
  const invalidate = useInvalidateServices();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      request<ServiceAdmin>(endpoints.services.active(id), { method: 'PATCH', body: { isActive } }),
    onSuccess: invalidate,
  });
}

export function useReorderServices() {
  const invalidate = useInvalidateServices();
  return useMutation({
    mutationFn: (items: Array<{ id: string; order: number }>) =>
      request<ServiceAdmin[]>(endpoints.services.reorder(), { method: 'PATCH', body: { items } }),
    onSuccess: invalidate,
  });
}
