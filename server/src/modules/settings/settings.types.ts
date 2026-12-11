import type { MediaSummary } from '../media/media.types';
import type { SocialPlatform } from './settings.model';

export interface PublicSettings {
  companyName: string | null;
  logo: MediaSummary | null;
  logoDark: MediaSummary | null;
  favicon: MediaSummary | null;
  phones: Array<{ label: string | null; number: string; isPrimary: boolean }>;
  whatsappNumber: string | null;
  whatsappUrl: string | null;
  email: string | null;
  address: string | null;
  workingHours: string | null;
  mapsUrl: string | null;
  socialLinks: Array<{ platform: SocialPlatform; label?: string; url: string; order: number }>;
  seoDefaults: {
    title: string | null;
    description: string | null;
    ogImage: MediaSummary | null;
  };
}

export interface AdminSettings {
  companyName: { ar: string; en: string };
  logoId: string | null;
  logoDarkId: string | null;
  faviconId: string | null;
  phones: Array<{ label: { ar: string; en: string }; number: string; isPrimary: boolean }>;
  whatsappNumber: string | null;
  email: string | null;
  address: { ar: string; en: string } | null;
  workingHours: { ar: string; en: string } | null;
  mapsUrl: string | null;
  socialLinks: Array<{
    platform: SocialPlatform;
    label?: string;
    url: string;
    isVisible: boolean;
    order: number;
  }>;
  seoDefaults: {
    title: { ar: string; en: string } | null;
    description: { ar: string; en: string } | null;
    ogImageId: string | null;
  };
  updatedAt: string | null;
}
