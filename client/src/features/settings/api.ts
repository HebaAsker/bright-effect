import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request } from '../../api/httpClient';
import { endpoints } from '../../api/endpoints';

export interface LocalizedPair {
  ar: string;
  en: string;
}

export const socialPlatforms = [
  'instagram',
  'facebook',
  'tiktok',
  'behance',
  'linkedin',
  'youtube',
  'x',
  'pinterest',
  'other',
] as const;

export type SocialPlatform = (typeof socialPlatforms)[number];

export interface AdminSettings {
  companyName: LocalizedPair;
  logoId: string | null;
  logoDarkId: string | null;
  faviconId: string | null;
  phones: Array<{ label: LocalizedPair; number: string; isPrimary: boolean }>;
  whatsappNumber: string | null;
  email: string | null;
  address: LocalizedPair | null;
  workingHours: LocalizedPair | null;
  mapsUrl: string | null;
  socialLinks: Array<{
    platform: SocialPlatform;
    label?: string;
    url: string;
    isVisible: boolean;
    order: number;
  }>;
  seoDefaults: {
    title: LocalizedPair | null;
    description: LocalizedPair | null;
    ogImageId: string | null;
  };
  updatedAt: string | null;
}

export type SettingsWriteBody = Partial<Omit<AdminSettings, 'updatedAt'>>;

export const settingsKeys = { detail: ['settings', 'detail'] as const };

export function useSettingsQuery() {
  return useQuery({
    queryKey: settingsKeys.detail,
    queryFn: ({ signal }) => request<AdminSettings>(endpoints.settings.detail(), { signal }),
    staleTime: 10 * 60_000,
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SettingsWriteBody) =>
      request<AdminSettings>(endpoints.settings.detail(), { method: 'PATCH', body }),
    onSuccess: (settings) => {
      queryClient.setQueryData(settingsKeys.detail, settings);
    },
  });
}
