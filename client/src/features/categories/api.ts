import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request, requestWithMeta } from '../../api/httpClient';
import { endpoints } from '../../api/endpoints';

export interface LocalizedPair {
  ar: string;
  en: string;
}

export interface CategoryAdmin {
  id: string;
  slug: string;
  name: LocalizedPair;
  description: LocalizedPair | null;
  imageId: string | null;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryListParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: 'true' | 'false';
}

export interface CategoryWriteBody {
  name: LocalizedPair;
  slug?: string;
  description?: LocalizedPair;
  imageId?: string | null;
  order?: number;
  isActive?: boolean;
}

export const categoryKeys = {
  all: ['categories'] as const,
  list: (params: CategoryListParams) => ['categories', 'list', params] as const,
  options: ['categories', 'options'] as const,
};

export function useCategoriesList(params: CategoryListParams) {
  return useQuery({
    queryKey: categoryKeys.list(params),
    queryFn: ({ signal }) =>
      requestWithMeta<CategoryAdmin[]>(endpoints.categories.list(), {
        query: {
          page: params.page ?? 1,
          limit: params.limit ?? 20,
          search: params.search,
          isActive: params.isActive,
        },
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}

/** Every category, for the pickers in the project and service forms. */
export function useCategoryOptions() {
  return useQuery({
    queryKey: categoryKeys.options,
    queryFn: ({ signal }) =>
      requestWithMeta<CategoryAdmin[]>(endpoints.categories.list(), {
        query: { page: 1, limit: 60, sort: 'order' },
        signal,
      }),
    staleTime: 5 * 60_000,
  });
}

function useInvalidateCategories() {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: categoryKeys.all });
}

export function useCreateCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (body: CategoryWriteBody) =>
      request<CategoryAdmin>(endpoints.categories.create(), { method: 'POST', body }),
    onSuccess: invalidate,
  });
}

export function useUpdateCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<CategoryWriteBody> }) =>
      request<CategoryAdmin>(endpoints.categories.detail(id), { method: 'PATCH', body }),
    onSuccess: invalidate,
  });
}

export function useDeleteCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (id: string) => request<void>(endpoints.categories.detail(id), { method: 'DELETE' }),
    onSuccess: invalidate,
  });
}

export function useSetCategoryActive() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      request<CategoryAdmin>(endpoints.categories.active(id), { method: 'PATCH', body: { isActive } }),
    onSuccess: invalidate,
  });
}

export function useReorderCategories() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (items: Array<{ id: string; order: number }>) =>
      request<CategoryAdmin[]>(endpoints.categories.reorder(), { method: 'PATCH', body: { items } }),
    onSuccess: invalidate,
  });
}
