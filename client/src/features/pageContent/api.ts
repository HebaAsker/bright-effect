import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request } from '../../api/httpClient';
import { endpoints } from '../../api/endpoints';

export const sectionKeys = [
  'hero',
  'aboutPreview',
  'servicesOverview',
  'featuredProjects',
  'whyChooseUs',
  'statistics',
  'workProcess',
  'testimonials',
  'clients',
  'contactCta',
] as const;

export type SectionKey = (typeof sectionKeys)[number];
export type PageKey = 'home' | 'about';

export interface LocalizedPair {
  ar: string;
  en: string;
}

export interface AdminSection {
  key: SectionKey;
  isVisible: boolean;
  order: number;
  title: LocalizedPair | null;
  subtitle: LocalizedPair | null;
  body: LocalizedPair | null;
  backgroundImageId: string | null;
  imageIds: string[];
  videoUrl: string | null;
  ctaLabel: LocalizedPair | null;
  ctaUrl: string | null;
  items: Array<{ title: LocalizedPair; description: LocalizedPair; iconId: string | null; order: number }>;
  statistics: Array<{ label: LocalizedPair; value: string; order: number; isVisible: boolean }>;
}

export interface AdminPage {
  key: PageKey;
  status: 'draft' | 'published';
  sections: AdminSection[];
  introduction: LocalizedPair | null;
  story: LocalizedPair | null;
  mission: LocalizedPair | null;
  vision: LocalizedPair | null;
  values: Array<{ title: LocalizedPair; description: LocalizedPair; order: number }>;
  strengths: Array<{ title: LocalizedPair; description: LocalizedPair; order: number }>;
  teamMembers: Array<{
    name: LocalizedPair;
    role: LocalizedPair;
    photoId: string | null;
    order: number;
    isVisible: boolean;
  }>;
  seo: { title: LocalizedPair | null; description: LocalizedPair | null; ogImageId: string | null } | null;
  updatedAt: string | null;
}

export interface PageWriteBody {
  sections?: Array<Partial<Omit<AdminSection, 'items' | 'statistics'>> & {
    key: SectionKey;
    items?: AdminSection['items'];
    statistics?: AdminSection['statistics'];
  }>;
  introduction?: LocalizedPair;
  story?: LocalizedPair;
  mission?: LocalizedPair;
  vision?: LocalizedPair;
  values?: AdminPage['values'];
  strengths?: AdminPage['strengths'];
  teamMembers?: AdminPage['teamMembers'];
  seo?: { title: LocalizedPair; description: LocalizedPair; ogImageId: string | null };
}

export const pageKeys = {
  all: ['pageContent'] as const,
  detail: (key: PageKey) => ['pageContent', key] as const,
};

export function usePageQuery(key: PageKey) {
  return useQuery({
    queryKey: pageKeys.detail(key),
    queryFn: ({ signal }) => request<AdminPage>(endpoints.pages.detail(key), { signal }),
    staleTime: 10 * 60_000,
  });
}

export function useUpdatePage(key: PageKey) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: PageWriteBody) =>
      request<AdminPage>(endpoints.pages.detail(key), { method: 'PATCH', body }),
    onSuccess: (page) => {
      queryClient.setQueryData(pageKeys.detail(key), page);
    },
  });
}

export function useSetSectionOrder(key: PageKey) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (keys: SectionKey[]) =>
      request<AdminPage>(endpoints.pages.order(key), { method: 'PATCH', body: { keys } }),
    onSuccess: (page) => {
      queryClient.setQueryData(pageKeys.detail(key), page);
    },
  });
}

export function useSetSectionVisibility(key: PageKey) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ sectionKey, isVisible }: { sectionKey: SectionKey; isVisible: boolean }) =>
      request<AdminPage>(endpoints.pages.visibility(key, sectionKey), {
        method: 'PATCH',
        body: { isVisible },
      }),
    onSuccess: (page) => {
      queryClient.setQueryData(pageKeys.detail(key), page);
    },
  });
}

export function useSetPageStatus(key: PageKey) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: 'draft' | 'published') =>
      request<AdminPage>(endpoints.pages.status(key), { method: 'PATCH', body: { status } }),
    onSuccess: (page) => {
      queryClient.setQueryData(pageKeys.detail(key), page);
    },
  });
}
