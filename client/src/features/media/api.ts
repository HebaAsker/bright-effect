import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { request, requestWithMeta } from '../../api/httpClient';
import { endpoints } from '../../api/endpoints';
import type { PaginationMeta } from '../../types/api';

export interface LocalizedPair {
  ar: string;
  en: string;
}

export interface MediaItem {
  id: string;
  provider: 'local' | 'cloudinary';
  publicId: string;
  url: string;
  format: string;
  bytes: number;
  width: number | null;
  height: number | null;
  folder: string;
  originalFilename: string;
  alt: LocalizedPair | null;
  caption: LocalizedPair | null;
  tags: string[];
  createdAt: string;
}

export interface MediaUsage {
  sourceModel: string;
  field: string;
  documentId: string;
  label: string;
}

export type MediaDetail = MediaItem & { usages: MediaUsage[] };

export interface MediaListParams {
  page?: number;
  limit?: number;
  search?: string;
  folder?: string;
  tag?: string;
}

export const mediaKeys = {
  all: ['media'] as const,
  list: (params: MediaListParams) => ['media', 'list', params] as const,
  detail: (id: string) => ['media', 'detail', id] as const,
};

export function useMediaList(params: MediaListParams) {
  return useQuery({
    queryKey: mediaKeys.list(params),
    queryFn: ({ signal }) =>
      requestWithMeta<MediaItem[]>(endpoints.media.list(), {
        query: {
          page: params.page ?? 1,
          limit: params.limit ?? 20,
          search: params.search,
          folder: params.folder,
          tag: params.tag,
        },
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useMediaDetail(id: string | null) {
  return useQuery({
    queryKey: mediaKeys.detail(id ?? 'none'),
    queryFn: ({ signal }) => request<MediaDetail>(endpoints.media.detail(id as string), { signal }),
    enabled: Boolean(id),
  });
}

export interface UploadMediaInput {
  files: File[];
  folder?: string;
  tags?: string[];
}

export function useUploadMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ files, folder, tags }: UploadMediaInput) => {
      const form = new FormData();
      if (folder) form.append('folder', folder);
      for (const tag of tags ?? []) form.append('tags', tag);

      if (files.length === 1 && files[0]) {
        form.append('file', files[0]);
        return request<MediaItem>(endpoints.media.upload(), { method: 'POST', form });
      }

      for (const file of files) form.append('files', file);
      return request<MediaItem[]>(endpoints.media.bulk(), { method: 'POST', form });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: mediaKeys.all });
    },
  });
}

export interface UpdateMediaInput {
  id: string;
  alt?: LocalizedPair;
  caption?: LocalizedPair;
  tags?: string[];
}

export function useUpdateMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...body }: UpdateMediaInput) =>
      request<MediaItem>(endpoints.media.detail(id), { method: 'PATCH', body }),
    onSuccess: (media) => {
      queryClient.setQueryData(mediaKeys.detail(media.id), media);
      void queryClient.invalidateQueries({ queryKey: mediaKeys.all });
    },
  });
}

export function useDeleteMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => request<void>(endpoints.media.detail(id), { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: mediaKeys.all });
    },
  });
}

export type { PaginationMeta };
