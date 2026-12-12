import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request, requestWithMeta } from '../../api/httpClient';
import { endpoints } from '../../api/endpoints';
import type { PaginationMeta } from '../../types/api';

export interface LocalizedPair {
  ar: string;
  en: string;
}

export interface SeoPayload {
  title: LocalizedPair | null;
  description: LocalizedPair | null;
  ogImageId: string | null;
}

export interface ProjectAdmin {
  id: string;
  title: LocalizedPair;
  slug: string;
  excerpt: LocalizedPair;
  description: LocalizedPair;
  clientId: string | null;
  clientName: LocalizedPair | null;
  categoryIds: string[];
  serviceIds: string[];
  coverImageId: string;
  galleryIds: string[];
  featured: boolean;
  status: 'draft' | 'published';
  publishedAt: string | null;
  completedAt: string | null;
  externalUrl: string | null;
  order: number;
  seo: SeoPayload | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectListParams {
  status?: 'draft' | 'published';
  category?: string;
  service?: string;
  featured?: 'true' | 'false';
  search?: string;
  page?: number;
  limit?: number;
  sort?: '-publishedAt' | 'order' | 'title' | '-createdAt';
}

export interface ProjectWriteBody {
  title: LocalizedPair;
  slug?: string;
  excerpt: LocalizedPair;
  description: LocalizedPair;
  clientId?: string | null;
  clientName?: LocalizedPair;
  categoryIds: string[];
  serviceIds: string[];
  coverImageId: string;
  galleryIds: string[];
  featured: boolean;
  status: 'draft' | 'published';
  completedAt?: string | null;
  externalUrl?: string | null;
  order: number;
  seo?: {
    title: LocalizedPair;
    description: LocalizedPair;
    ogImageId: string | null;
  };
}

export const projectKeys = {
  all: ['projects'] as const,
  list: (params: ProjectListParams) => ['projects', 'list', params] as const,
  detail: (id: string) => ['projects', 'detail', id] as const,
};

export function useProjectsList(params: ProjectListParams) {
  return useQuery({
    queryKey: projectKeys.list(params),
    queryFn: ({ signal }) =>
      requestWithMeta<ProjectAdmin[]>(endpoints.projects.list(), {
        query: {
          status: params.status,
          category: params.category,
          service: params.service,
          featured: params.featured,
          search: params.search,
          page: params.page ?? 1,
          limit: params.limit ?? 20,
          sort: params.sort,
        },
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useProjectDetail(id: string | undefined) {
  return useQuery({
    queryKey: projectKeys.detail(id ?? 'none'),
    queryFn: ({ signal }) => request<ProjectAdmin>(endpoints.projects.detail(id as string), { signal }),
    enabled: Boolean(id),
  });
}

function useInvalidateProjects() {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: projectKeys.all });
}

export function useCreateProject() {
  const invalidate = useInvalidateProjects();
  return useMutation({
    mutationFn: (body: ProjectWriteBody) =>
      request<ProjectAdmin>(endpoints.projects.create(), { method: 'POST', body }),
    onSuccess: invalidate,
  });
}

export function useUpdateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<ProjectWriteBody> }) =>
      request<ProjectAdmin>(endpoints.projects.detail(id), { method: 'PATCH', body }),
    onSuccess: (project) => {
      queryClient.setQueryData(projectKeys.detail(project.id), project);
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useDeleteProject() {
  const invalidate = useInvalidateProjects();
  return useMutation({
    mutationFn: (id: string) => request<void>(endpoints.projects.detail(id), { method: 'DELETE' }),
    onSuccess: invalidate,
  });
}

export function useSetProjectStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'draft' | 'published' }) =>
      request<ProjectAdmin>(endpoints.projects.status(id), { method: 'PATCH', body: { status } }),
    onSuccess: (project) => {
      queryClient.setQueryData(projectKeys.detail(project.id), project);
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useSetProjectFeatured() {
  const invalidate = useInvalidateProjects();
  return useMutation({
    mutationFn: ({ id, featured }: { id: string; featured: boolean }) =>
      request<ProjectAdmin>(endpoints.projects.featured(id), { method: 'PATCH', body: { featured } }),
    onSuccess: invalidate,
  });
}

export type { PaginationMeta };
