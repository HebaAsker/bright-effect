import type { MediaSummary } from '../media/media.types';
import type { ProjectDocument } from './project.model';
import type {
  ProjectAdminDto,
  ProjectCard,
  ProjectPublicDetail,
  ProjectPublicListItem,
} from './project.types';
import { pickLocalized, type Locale } from '../../common/utils/localization';

export interface CategoryRef {
  slug: string;
  name: { ar: string; en: string };
}

export interface ServiceRef {
  slug: string;
  title: { ar: string; en: string };
}

export function toPublicProjectListItem(
  project: ProjectDocument,
  locale: Locale,
  categories: CategoryRef[],
  coverImage: MediaSummary | null,
): ProjectPublicListItem {
  return {
    id: project._id.toString(),
    slug: project.slug,
    title: pickLocalized(project.title, locale),
    excerpt: pickLocalized(project.excerpt, locale),
    categories: categories.map((category) => ({
      slug: category.slug,
      name: pickLocalized(category.name, locale),
    })),
    coverImage,
    publishedAt: project.publishedAt ? project.publishedAt.toISOString() : null,
    featured: project.featured,
  };
}

export function toProjectCard(
  project: ProjectDocument,
  locale: Locale,
  coverImage: MediaSummary | null,
): ProjectCard {
  return {
    id: project._id.toString(),
    slug: project.slug,
    title: pickLocalized(project.title, locale),
    coverImage,
  };
}

export function toPublicProjectDetail(
  project: ProjectDocument,
  locale: Locale,
  categories: CategoryRef[],
  coverImage: MediaSummary | null,
  gallery: MediaSummary[],
  services: ServiceRef[],
  ogImage: MediaSummary | null,
  clientName: { ar?: string; en?: string } | null,
  relatedProjects: ProjectCard[],
): ProjectPublicDetail {
  return {
    ...toPublicProjectListItem(project, locale, categories, coverImage),
    description: pickLocalized(project.description, locale),
    gallery,
    // A client is named only when the record itself can be published; otherwise
    // the project falls back to the free-text name the administrator entered.
    client: clientName ? { name: pickLocalized(clientName, locale) } : null,
    services: services.map((service) => ({
      slug: service.slug,
      title: pickLocalized(service.title, locale),
    })),
    completedAt: project.completedAt ? project.completedAt.toISOString() : null,
    externalUrl: project.externalUrl,
    relatedProjects,
    seo: project.seo
      ? {
          title: pickLocalized(project.seo.title ?? null, locale),
          description: pickLocalized(project.seo.description ?? null, locale),
          ogImage,
        }
      : null,
  };
}

export function toAdminProject(project: ProjectDocument): ProjectAdminDto {
  return {
    id: project._id.toString(),
    title: { ar: project.title.ar, en: project.title.en },
    slug: project.slug,
    excerpt: { ar: project.excerpt.ar, en: project.excerpt.en },
    description: { ar: project.description?.ar ?? '', en: project.description?.en ?? '' },
    clientId: project.client ? project.client.toString() : null,
    clientName: project.clientName
      ? { ar: project.clientName.ar ?? '', en: project.clientName.en ?? '' }
      : null,
    categoryIds: project.categories.map((id) => id.toString()),
    serviceIds: project.services.map((id) => id.toString()),
    coverImageId: project.coverImage.toString(),
    galleryIds: project.gallery.map((id) => id.toString()),
    featured: project.featured,
    status: project.status,
    publishedAt: project.publishedAt ? project.publishedAt.toISOString() : null,
    completedAt: project.completedAt ? project.completedAt.toISOString() : null,
    externalUrl: project.externalUrl,
    order: project.order,
    seo: project.seo
      ? {
          title: project.seo.title
            ? { ar: project.seo.title.ar ?? '', en: project.seo.title.en ?? '' }
            : null,
          description: project.seo.description
            ? { ar: project.seo.description.ar ?? '', en: project.seo.description.en ?? '' }
            : null,
          ogImageId: project.seo.ogImage ? project.seo.ogImage.toString() : null,
        }
      : null,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}
