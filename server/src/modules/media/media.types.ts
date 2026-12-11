import type { Locale } from '../../common/utils/localization';

/** The shape every other module uses when it needs an image on a response. */
export interface MediaSummary {
  id: string;
  url: string;
  alt: string | null;
  width: number | null;
  height: number | null;
}

export interface MediaAdminDto {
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
  alt: { ar: string; en: string } | null;
  caption: { ar: string; en: string } | null;
  tags: string[];
  createdAt: string;
}

export interface MediaListFilters {
  page: number;
  limit: number;
  search?: string;
  folder?: string;
  tag?: string;
}

export interface MediaUsageDto {
  sourceModel: string;
  field: string;
  documentId: string;
  label: string;
}

export interface MediaSummaryRequest {
  locale: Locale;
}
