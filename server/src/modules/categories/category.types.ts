import type { Locale } from '../../common/utils/localization';

export interface CategoryPublicDto {
  id: string;
  slug: string;
  name: string | null;
  description: string | null;
  image: { id: string; url: string; alt: string | null } | null;
  serviceCount: number;
  order: number;
}

export interface CategoryAdminDto {
  id: string;
  slug: string;
  name: { ar: string; en: string };
  description: { ar: string; en: string } | null;
  imageId: string | null;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryListFilters {
  locale: Locale;
  page: number;
  limit: number;
  includeInactive: boolean;
  search?: string;
}
