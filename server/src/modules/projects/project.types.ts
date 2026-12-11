import type { MediaSummary } from '../media/media.types';

export interface ProjectCard {
  id: string;
  slug: string;
  title: string | null;
  coverImage: MediaSummary | null;
}

export interface ProjectPublicListItem {
  id: string;
  slug: string;
  title: string | null;
  excerpt: string | null;
  categories: Array<{ slug: string; name: string | null }>;
  coverImage: MediaSummary | null;
  publishedAt: string | null;
  featured: boolean;
}

export interface ProjectPublicDetail extends ProjectPublicListItem {
  description: string | null;
  gallery: MediaSummary[];
  client: { name: string | null } | null;
  services: Array<{ slug: string; title: string | null }>;
  completedAt: string | null;
  externalUrl: string | null;
  relatedProjects: ProjectCard[];
  seo: {
    title: string | null;
    description: string | null;
    ogImage: MediaSummary | null;
  } | null;
}

export interface ProjectAdminDto {
  id: string;
  title: { ar: string; en: string };
  slug: string;
  excerpt: { ar: string; en: string };
  description: { ar: string; en: string };
  clientId: string | null;
  clientName: { ar: string; en: string } | null;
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
  seo: {
    title: { ar: string; en: string } | null;
    description: { ar: string; en: string } | null;
    ogImageId: string | null;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export type ProjectSort = '-publishedAt' | 'order' | 'title' | '-createdAt';
