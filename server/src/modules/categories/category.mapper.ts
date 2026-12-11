import type { MediaSummary } from '../media/media.types';
import type { CategoryDocument } from './category.model';
import type { CategoryAdminDto, CategoryPublicDto } from './category.types';
import type { Locale } from '../../common/utils/localization';
import { pickLocalized } from '../../common/utils/localization';

export function toPublicCategory(
  category: CategoryDocument,
  locale: Locale,
  image: MediaSummary | null,
  serviceCount: number,
): CategoryPublicDto {
  return {
    id: category._id.toString(),
    slug: category.slug,
    name: pickLocalized(category.name, locale),
    description: pickLocalized(category.description ?? null, locale),
    image,
    serviceCount,
    order: category.order,
  };
}

export function toAdminCategory(category: CategoryDocument): CategoryAdminDto {
  return {
    id: category._id.toString(),
    slug: category.slug,
    name: { ar: category.name.ar, en: category.name.en },
    description: category.description
      ? { ar: category.description.ar ?? '', en: category.description.en ?? '' }
      : null,
    imageId: category.image ? category.image.toString() : null,
    order: category.order,
    isActive: category.isActive,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}
