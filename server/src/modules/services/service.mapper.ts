import type { MediaSummary } from '../media/media.types';
import type { ServiceDocument } from './service.model';
import type {
  ServiceAdminDto,
  ServicePublicDetail,
  ServicePublicListItem,
} from './service.types';
import type { ProjectCard } from '../projects/project.types';
import { pickLocalized, type Locale } from '../../common/utils/localization';

export interface CategoryRef {
  id: string;
  slug: string;
  name: { ar: string; en: string };
}

export function toPublicServiceListItem(
  service: ServiceDocument,
  locale: Locale,
  category: CategoryRef | null,
  coverImage: MediaSummary | null,
): ServicePublicListItem {
  return {
    id: service._id.toString(),
    slug: service.slug,
    title: pickLocalized(service.title, locale),
    shortDescription: pickLocalized(service.shortDescription, locale),
    category: category
      ? { id: category.id, slug: category.slug, name: pickLocalized(category.name, locale) }
      : null,
    coverImage,
    order: service.order,
  };
}

export function toPublicServiceDetail(
  service: ServiceDocument,
  locale: Locale,
  category: CategoryRef | null,
  coverImage: MediaSummary | null,
  gallery: MediaSummary[],
  ogImage: MediaSummary | null,
  relatedProjects: ProjectCard[],
): ServicePublicDetail {
  return {
    ...toPublicServiceListItem(service, locale, category, coverImage),
    description: pickLocalized(service.description, locale),
    gallery,
    seo: service.seo
      ? {
          title: pickLocalized(service.seo.title ?? null, locale),
          description: pickLocalized(service.seo.description ?? null, locale),
          ogImage,
        }
      : null,
    relatedProjects,
  };
}

export function toAdminService(service: ServiceDocument): ServiceAdminDto {
  return {
    id: service._id.toString(),
    title: { ar: service.title.ar, en: service.title.en },
    slug: service.slug,
    shortDescription: {
      ar: service.shortDescription.ar,
      en: service.shortDescription.en,
    },
    description: {
      ar: service.description?.ar ?? '',
      en: service.description?.en ?? '',
    },
    categoryId: service.category.toString(),
    coverImageId: service.coverImage.toString(),
    galleryIds: service.gallery.map((id) => id.toString()),
    relatedProjectIds: service.relatedProjects.map((id) => id.toString()),
    order: service.order,
    isActive: service.isActive,
    seo: service.seo
      ? {
          title: service.seo.title
            ? { ar: service.seo.title.ar ?? '', en: service.seo.title.en ?? '' }
            : null,
          description: service.seo.description
            ? { ar: service.seo.description.ar ?? '', en: service.seo.description.en ?? '' }
            : null,
          ogImageId: service.seo.ogImage ? service.seo.ogImage.toString() : null,
        }
      : null,
    createdAt: service.createdAt.toISOString(),
    updatedAt: service.updatedAt.toISOString(),
  };
}
