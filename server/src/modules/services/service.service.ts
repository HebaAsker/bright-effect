import { Types } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import { findReferences } from '../../common/db/referenceRegistry';
import { buildUniqueSlug } from '../../common/utils/slug';
import { buildPaginationMeta, toSkip } from '../../common/utils/pagination';
import { sanitizeLocalizedRichText } from '../../common/utils/richText';
import { pickLocalized, type Locale } from '../../common/utils/localization';
import { Category } from '../categories/category.model';
import { listMediaSummaries } from '../media/media.service';
import { Project } from '../projects/project.model';
import type { MediaSummary } from '../media/media.types';
import { Service, type ServiceDocument } from './service.model';
import {
  toAdminService,
  toPublicServiceDetail,
  toPublicServiceListItem,
  type CategoryRef,
} from './service.mapper';
import type { ServiceListFilters } from './service.types';
import type {
  CreateServiceBody,
  ServiceReorderBody,
  UpdateServiceBody,
} from './service.validation';

const sortMap: Record<ServiceListFilters['sort'], Record<string, 1 | -1>> = {
  order: { order: 1, 'title.ar': 1 },
  '-createdAt': { createdAt: -1 },
  title: { 'title.ar': 1 },
};

async function slugExists(slug: string, exceptId?: string): Promise<boolean> {
  const query: Record<string, unknown> = { slug };
  if (exceptId) query._id = { $ne: exceptId };
  return (await Service.countDocuments(query)) > 0;
}

async function requireCategory(categoryId: string): Promise<void> {
  const exists = await Category.countDocuments({ _id: categoryId });
  if (exists === 0) {
    throw AppError.validation('The selected category does not exist', {
      fieldErrors: { categoryId: ['Choose an existing category'] },
    });
  }
}

async function requireMedia(ids: string[], field: string): Promise<void> {
  if (ids.length === 0) return;
  const found = await listMediaSummaries(ids);
  const missing = ids.filter((id) => !found.has(id));
  if (missing.length > 0) {
    throw AppError.validation('One or more images do not exist', {
      fieldErrors: { [field]: ['Choose images that were uploaded to the media library'] },
    });
  }
}

async function categoriesByIds(ids: string[]): Promise<Map<string, CategoryRef>> {
  const unique = [...new Set(ids)];
  const documents = await Category.find({ _id: { $in: unique } }).select('name slug').lean();
  const map = new Map<string, CategoryRef>();
  for (const document of documents) {
    map.set(String(document._id), {
      id: String(document._id),
      slug: document.slug,
      name: { ar: document.name?.ar ?? '', en: document.name?.en ?? '' },
    });
  }
  return map;
}

export async function listPublicServices(filters: ServiceListFilters) {
  const query: Record<string, unknown> = { isActive: true };

  if (filters.categorySlug) {
    const category = await Category.findOne({ slug: filters.categorySlug }).select('_id').lean();
    // An unknown category slug is an empty result, not an error: the client asked
    // for a filter that matches nothing.
    if (!category) {
      return { items: [], meta: buildPaginationMeta(filters, 0) };
    }
    query.category = category._id;
  }

  if (filters.search) {
    query.$or = [
      { 'title.ar': { $regex: filters.search, $options: 'i' } },
      { 'title.en': { $regex: filters.search, $options: 'i' } },
      { 'shortDescription.ar': { $regex: filters.search, $options: 'i' } },
      { 'shortDescription.en': { $regex: filters.search, $options: 'i' } },
    ];
  }

  const [total, services] = await Promise.all([
    Service.countDocuments(query),
    Service.find(query)
      .sort(sortMap[filters.sort])
      .skip(toSkip(filters))
      .limit(filters.limit),
  ]);

  const categories = await categoriesByIds(services.map((service) => service.category.toString()));
  const images = await listMediaSummaries(services.map((service) => service.coverImage.toString()));

  return {
    items: services.map((service) =>
      toPublicServiceListItem(
        service,
        filters.locale,
        categories.get(service.category.toString()) ?? null,
        images.get(service.coverImage.toString()) ?? null,
      ),
    ),
    meta: buildPaginationMeta(filters, total),
  };
}

export async function getPublicServiceBySlug(slug: string, locale: Locale) {
  const service = await Service.findOne({ slug, isActive: true });
  if (!service) throw AppError.notFound('This service is not available');

  const relatedProjects = await Project.find({
    _id: { $in: service.relatedProjects },
    status: 'published',
  })
    .sort({ publishedAt: -1 })
    .limit(6);

  const [categories, images] = await Promise.all([
    categoriesByIds([service.category.toString()]),
    listMediaSummaries([
      service.coverImage.toString(),
      ...service.gallery.map((id) => id.toString()),
      ...(service.seo?.ogImage ? [service.seo.ogImage.toString()] : []),
      ...relatedProjects.map((project) => project.coverImage.toString()),
    ]),
  ]);

  const gallery = service.gallery
    .map((id) => images.get(id.toString()))
    .filter((item): item is MediaSummary => Boolean(item));

  return toPublicServiceDetail(
    service,
    locale,
    categories.get(service.category.toString()) ?? null,
    images.get(service.coverImage.toString()) ?? null,
    gallery,
    service.seo?.ogImage ? images.get(service.seo.ogImage.toString()) ?? null : null,
    relatedProjects.map((project) => ({
      id: project._id.toString(),
      slug: project.slug,
      title: pickLocalized(project.title, locale) ?? '',
      coverImage: images.get(project.coverImage.toString()) ?? null,
    })),
  );
}

export async function listAdminServices(filters: {
  page: number;
  limit: number;
  search?: string;
  category?: string;
  isActive?: boolean;
  sort: ServiceListFilters['sort'];
}) {
  const query: Record<string, unknown> = {};
  if (filters.search) {
    query.$or = [
      { 'title.ar': { $regex: filters.search, $options: 'i' } },
      { 'title.en': { $regex: filters.search, $options: 'i' } },
      { slug: { $regex: filters.search, $options: 'i' } },
    ];
  }
  if (filters.category) query.category = filters.category;
  if (filters.isActive !== undefined) query.isActive = filters.isActive;

  const [total, services] = await Promise.all([
    Service.countDocuments(query),
    Service.find(query)
      .sort(sortMap[filters.sort])
      .skip(toSkip(filters))
      .limit(filters.limit),
  ]);

  return {
    items: services.map(toAdminService),
    meta: buildPaginationMeta(filters, total),
  };
}

export async function getServiceById(id: string): Promise<ServiceDocument> {
  const service = await Service.findById(id);
  if (!service) throw AppError.notFound('This service no longer exists');
  return service;
}

export async function createService(input: CreateServiceBody): Promise<ServiceDocument> {
  await requireCategory(input.categoryId);
  await requireMedia([input.coverImageId, ...input.galleryIds], 'coverImageId');

  const slug = await buildUniqueSlug(input.slug ?? input.title.en, (candidate) =>
    slugExists(candidate),
  );

  return Service.create({
    title: input.title,
    slug,
    shortDescription: input.shortDescription,
    description: sanitizeLocalizedRichText(input.description),
    category: new Types.ObjectId(input.categoryId),
    coverImage: new Types.ObjectId(input.coverImageId),
    gallery: input.galleryIds.map((id) => new Types.ObjectId(id)),
    relatedProjects: input.relatedProjectIds.map((id) => new Types.ObjectId(id)),
    order: input.order,
    isActive: input.isActive,
    seo: input.seo
      ? {
          title: input.seo.title,
          description: input.seo.description,
          ogImage: input.seo.ogImageId ? new Types.ObjectId(input.seo.ogImageId) : null,
        }
      : undefined,
  });
}

export async function updateService(
  id: string,
  input: UpdateServiceBody,
): Promise<ServiceDocument> {
  const service = await getServiceById(id);

  if (input.categoryId) await requireCategory(input.categoryId);
  if (input.coverImageId) await requireMedia([input.coverImageId], 'coverImageId');
  if (input.galleryIds) await requireMedia(input.galleryIds, 'galleryIds');
  if (input.seo?.ogImageId) await requireMedia([input.seo.ogImageId], 'seo.ogImageId');

  if (input.slug && input.slug !== service.slug) {
    service.slug = await buildUniqueSlug(input.slug, (candidate) => slugExists(candidate, id));
  }

  if (input.title) service.title = input.title;
  if (input.shortDescription) service.shortDescription = input.shortDescription;
  if (input.description) service.description = sanitizeLocalizedRichText(input.description);
  if (input.categoryId) service.category = new Types.ObjectId(input.categoryId);
  if (input.coverImageId) service.coverImage = new Types.ObjectId(input.coverImageId);
  if (input.galleryIds) service.gallery = input.galleryIds.map((mediaId) => new Types.ObjectId(mediaId));
  if (input.relatedProjectIds) {
    service.relatedProjects = input.relatedProjectIds.map(
      (projectId) => new Types.ObjectId(projectId),
    );
  }
  if (input.order !== undefined) service.order = input.order;
  if (input.isActive !== undefined) service.isActive = input.isActive;
  if (input.seo !== undefined) {
    service.seo = {
      title: input.seo.title,
      description: input.seo.description,
      ogImage: input.seo.ogImageId ? new Types.ObjectId(input.seo.ogImageId) : null,
    };
  }

  await service.save();
  return service;
}

export async function setServiceActive(id: string, isActive: boolean): Promise<ServiceDocument> {
  const service = await getServiceById(id);
  service.isActive = isActive;
  await service.save();
  return service;
}

export async function setServiceGallery(id: string, mediaIds: string[]): Promise<ServiceDocument> {
  const service = await getServiceById(id);
  await requireMedia(mediaIds, 'mediaIds');
  service.gallery = mediaIds.map((mediaId) => new Types.ObjectId(mediaId));
  await service.save();
  return service;
}

export async function reorderServices(input: ServiceReorderBody): Promise<void> {
  const ids = input.items.map((item) => item.id);
  const found = await Service.countDocuments({ _id: { $in: ids } });
  if (found !== ids.length) {
    throw AppError.validation('One or more services in the list no longer exist');
  }

  await Service.bulkWrite(
    input.items.map((item) => ({
      updateOne: { filter: { _id: item.id }, update: { $set: { order: item.order } } },
    })),
  );
}

export async function deleteService(id: string): Promise<void> {
  const service = await getServiceById(id);
  const references = await findReferences('Service', id);

  if (references.length > 0) {
    throw new AppError(
      'CONFLICT',
      `This service is still used in ${references.length} place(s)`,
      { references },
    );
  }

  await service.deleteOne();
}
