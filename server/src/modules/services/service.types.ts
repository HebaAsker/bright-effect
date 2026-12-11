import type { Locale } from '../../common/utils/localization';
import type { MediaSummary } from '../media/media.types';

export interface ServicePublicListItem {
  id: string;
  slug: string;
  title: string | null;
  shortDescription: string | null;
  category: { id: string; slug: string; name: string | null } | null;
  coverImage: MediaSummary | null;
  order: number;
}

export interface ServicePublicDetail extends ServicePublicListItem {
  description: string | null;
  gallery: MediaSummary[];
  seo: {
    title: string | null;
    description: string | null;
    ogImage: MediaSummary | null;
  } | null;
  relatedProjects: Array<{
    id: string;
    slug: string;
    title: string;
    coverImage: MediaSummary | null;
  }>;
}

export interface ServiceAdminDto {
  id: string;
  title: { ar: string; en: string };
  slug: string;
  shortDescription: { ar: string; en: string };
  description: { ar: string; en: string };
  categoryId: string;
  coverImageId: string;
  galleryIds: string[];
  relatedProjectIds: string[];
  order: number;
  isActive: boolean;
  seo: {
    title: { ar: string; en: string } | null;
    description: { ar: string; en: string } | null;
    ogImageId: string | null;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceListFilters {
  locale: Locale;
  page: number;
  limit: number;
  categorySlug?: string;
  search?: string;
  sort: 'order' | '-createdAt' | 'title';
}
