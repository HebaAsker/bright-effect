import { Types } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import { findReferences } from '../../common/db/referenceRegistry';
import { buildUniqueSlug } from '../../common/utils/slug';
import { buildPaginationMeta, toSkip } from '../../common/utils/pagination';
import { sanitizeLocalizedRichText } from '../../common/utils/richText';
import { assertPublishable, type Locale } from '../../common/utils/localization';
import { Category } from '../categories/category.model';
import { Client } from '../clients/client.model';
import { Service } from '../services/service.model';
import { listMediaSummaries } from '../media/media.service';
import type { MediaSummary } from '../media/media.types';
import { Project, type ProjectDocument, type PublishStatus } from './project.model';
import {
  toAdminProject,
  toProjectCard,
  toPublicProjectDetail,
  toPublicProjectListItem,
  type CategoryRef,
  type ServiceRef,
} from './project.mapper';
import type { ProjectSort } from './project.types';
import type {
  CreateProjectBody,
  ProjectReorderBody,
  UpdateProjectBody,
} from './project.validation';

const sortMap: Record<ProjectSort, Record<string, 1 | -1>> = {
  '-publishedAt': { publishedAt: -1, createdAt: -1 },
  order: { order: 1, publishedAt: -1 },
  title: { 'title.ar': 1 },
  '-createdAt': { createdAt: -1 },
};

async function slugExists(slug: string, exceptId?: string): Promise<boolean> {
  const query: Record<string, unknown> = { slug };
  if (exceptId) query._id = { $ne: exceptId };
  return (await Project.countDocuments(query)) > 0;
}

async function requireCategories(ids: string[]): Promise<void> {
  const found = await Category.countDocuments({ _id: { $in: ids } });
  if (found !== new Set(ids).size) {
    throw AppError.validation('One or more categories do not exist', {
      fieldErrors: { categoryIds: ['Choose categories that still exist'] },
    });
  }
}

async function requireServices(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const found = await Service.countDocuments({ _id: { $in: ids } });
  if (found !== new Set(ids).size) {
    throw AppError.validation('One or more services do not exist', {
      fieldErrors: { serviceIds: ['Choose services that still exist'] },
    });
  }
}

async function requireClient(clientId: string | null | undefined): Promise<void> {
  if (!clientId) return;
  const exists = await Client.countDocuments({ _id: clientId });
  if (exists === 0) {
    throw AppError.validation('The selected client does not exist', {
      fieldErrors: { clientId: ['Choose a client that still exists'] },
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

async function categoriesByRef(ids: string[]): Promise<Map<string, CategoryRef>> {
  const unique = [...new Set(ids)];
  const documents = await Category.find({ _id: { $in: unique } }).select('name slug').lean();
  const map = new Map<string, CategoryRef>();
  for (const document of documents) {
    map.set(String(document._id), {
      slug: document.slug,
      name: { ar: document.name?.ar ?? '', en: document.name?.en ?? '' },
    });
  }
  return map;
}

async function servicesByRef(ids: string[]): Promise<Map<string, ServiceRef>> {
  const unique = [...new Set(ids)];
  const documents = await Service.find({ _id: { $in: unique } }).select('title slug').lean();
  const map = new Map<string, ServiceRef>();
  for (const document of documents) {
    map.set(String(document._id), {
      slug: document.slug,
      title: { ar: document.title?.ar ?? '', en: document.title?.en ?? '' },
    });
  }
  return map;
}

/** Both languages must be filled before a project can be published. */
function assertProjectPublishable(project: {
  status: PublishStatus;
  title: { ar: string; en: string };
  excerpt: { ar: string; en: string };
  description: { ar?: string; en?: string };
  seo?: { title?: { ar?: string; en?: string }; description?: { ar?: string; en?: string } };
}): void {
  const fields: Record<string, { ar?: string; en?: string } | null | undefined> = {
    title: project.title,
    excerpt: project.excerpt,
    description: project.description,
  };
  // SEO is optional, so it is only checked when the administrator filled it in.
  if (project.seo?.title) fields.seoTitle = project.seo.title;
  if (project.seo?.description) fields.seoDescription = project.seo.description;

  assertPublishable(project.status, fields);
}

export async function listPublicProjects(filters: {
  locale: Locale;
  page: number;
  limit: number;
  categorySlug?: string;
  serviceSlug?: string;
  featured?: boolean;
  search?: string;
  sort: ProjectSort;
}) {
  const query: Record<string, unknown> = { status: 'published' };

  if (filters.categorySlug) {
    const category = await Category.findOne({ slug: filters.categorySlug }).select('_id').lean();
    if (!category) return { items: [], meta: buildPaginationMeta(filters, 0) };
    query.categories = category._id;
  }
  if (filters.serviceSlug) {
    const service = await Service.findOne({ slug: filters.serviceSlug }).select('_id').lean();
    if (!service) return { items: [], meta: buildPaginationMeta(filters, 0) };
    query.services = service._id;
  }
  if (filters.featured !== undefined) query.featured = filters.featured;
  if (filters.search) {
    query.$or = [
      { 'title.ar': { $regex: filters.search, $options: 'i' } },
      { 'title.en': { $regex: filters.search, $options: 'i' } },
      { 'excerpt.ar': { $regex: filters.search, $options: 'i' } },
      { 'excerpt.en': { $regex: filters.search, $options: 'i' } },
    ];
  }

  const [total, projects] = await Promise.all([
    Project.countDocuments(query),
    Project.find(query)
      .sort(sortMap[filters.sort])
      .skip(toSkip(filters))
      .limit(filters.limit),
  ]);

  const categories = await categoriesByRef(projects.flatMap((project) => project.categories.map(String)));
  const images = await listMediaSummaries(projects.map((project) => project.coverImage.toString()));

  return {
    items: projects.map((project) =>
      toPublicProjectListItem(
        project,
        filters.locale,
        project.categories.map((id) => categories.get(id.toString())).filter((item): item is CategoryRef => Boolean(item)),
        images.get(project.coverImage.toString()) ?? null,
      ),
    ),
    meta: buildPaginationMeta(filters, total),
  };
}

export async function getPublicProjectBySlug(slug: string, locale: Locale) {
  const project = await Project.findOne({ slug, status: 'published' });
  // A draft answers exactly like a missing project, so drafts stay private.
  if (!project) throw AppError.notFound('This project is not available');

  const categories = await categoriesByRef(project.categories.map(String));
  const services = await servicesByRef(project.services.map(String));

  // A client is named only when its record is active; otherwise the free-text
  // name the administrator entered is used, so an unpublished client is hidden.
  const clientRecord = project.client
    ? await Client.findOne({ _id: project.client, isActive: true }).select('name').lean()
    : null;

  const related = await Project.find({
    _id: { $ne: project._id },
    status: 'published',
    $or: [{ categories: { $in: project.categories } }, { services: { $in: project.services } }],
  })
    .sort({ publishedAt: -1 })
    .limit(3);

  const images = await listMediaSummaries([
    project.coverImage.toString(),
    ...project.gallery.map(String),
    ...(project.seo?.ogImage ? [project.seo.ogImage.toString()] : []),
    ...related.map((item) => item.coverImage.toString()),
  ]);

  return toPublicProjectDetail(
    project,
    locale,
    project.categories
      .map((id) => categories.get(id.toString()))
      .filter((item): item is CategoryRef => Boolean(item)),
    images.get(project.coverImage.toString()) ?? null,
    project.gallery
      .map((id) => images.get(id.toString()))
      .filter((item): item is MediaSummary => Boolean(item)),
    project.services
      .map((id) => services.get(id.toString()))
      .filter((item): item is ServiceRef => Boolean(item)),
    project.seo?.ogImage ? images.get(project.seo.ogImage.toString()) ?? null : null,
    clientRecord
      ? { ar: clientRecord.name?.ar ?? '', en: clientRecord.name?.en ?? '' }
      : project.clientName ?? null,
    related.map((item) =>
      toProjectCard(item, locale, images.get(item.coverImage.toString()) ?? null),
    ),
  );
}

export async function listAdminProjects(filters: {
  page: number;
  limit: number;
  status?: PublishStatus;
  category?: string;
  service?: string;
  featured?: boolean;
  search?: string;
  sort: ProjectSort;
}) {
  const query: Record<string, unknown> = {};
  if (filters.status) query.status = filters.status;
  if (filters.category) query.categories = filters.category;
  if (filters.service) query.services = filters.service;
  if (filters.featured !== undefined) query.featured = filters.featured;
  if (filters.search) {
    query.$or = [
      { 'title.ar': { $regex: filters.search, $options: 'i' } },
      { 'title.en': { $regex: filters.search, $options: 'i' } },
      { slug: { $regex: filters.search, $options: 'i' } },
    ];
  }

  const [total, projects] = await Promise.all([
    Project.countDocuments(query),
    Project.find(query)
      .sort(sortMap[filters.sort])
      .skip(toSkip(filters))
      .limit(filters.limit),
  ]);

  return {
    items: projects.map(toAdminProject),
    meta: buildPaginationMeta(filters, total),
  };
}

export async function getProjectById(id: string): Promise<ProjectDocument> {
  const project = await Project.findById(id);
  if (!project) throw AppError.notFound('This project no longer exists');
  return project;
}

export async function createProject(input: CreateProjectBody): Promise<ProjectDocument> {
  await requireCategories(input.categoryIds);
  await requireServices(input.serviceIds);
  await requireClient(input.clientId);
  await requireMedia([input.coverImageId, ...input.galleryIds], 'coverImageId');
  if (input.seo?.ogImageId) await requireMedia([input.seo.ogImageId], 'seo.ogImageId');

  const slug = await buildUniqueSlug(input.slug ?? input.title.en, (candidate) =>
    slugExists(candidate),
  );

  const project = new Project({
    title: input.title,
    slug,
    excerpt: input.excerpt,
    description: sanitizeLocalizedRichText(input.description),
    client: input.clientId ? new Types.ObjectId(input.clientId) : null,
    clientName: input.clientName,
    categories: input.categoryIds.map((id) => new Types.ObjectId(id)),
    services: input.serviceIds.map((id) => new Types.ObjectId(id)),
    coverImage: new Types.ObjectId(input.coverImageId),
    gallery: input.galleryIds.map((id) => new Types.ObjectId(id)),
    featured: input.featured,
    status: input.status,
    publishedAt: input.status === 'published' ? new Date() : null,
    completedAt: input.completedAt ? new Date(input.completedAt) : null,
    externalUrl: input.externalUrl ?? null,
    order: input.order,
    seo: input.seo
      ? {
          title: input.seo.title,
          description: input.seo.description,
          ogImage: input.seo.ogImageId ? new Types.ObjectId(input.seo.ogImageId) : null,
        }
      : undefined,
  });

  assertProjectPublishable(project);
  await project.save();
  return project;
}

export async function updateProject(
  id: string,
  input: UpdateProjectBody,
): Promise<ProjectDocument> {
  const project = await getProjectById(id);

  if (input.categoryIds) await requireCategories(input.categoryIds);
  if (input.serviceIds) await requireServices(input.serviceIds);
  if (input.clientId) await requireClient(input.clientId);
  if (input.coverImageId) await requireMedia([input.coverImageId], 'coverImageId');
  if (input.galleryIds) await requireMedia(input.galleryIds, 'galleryIds');
  if (input.seo?.ogImageId) await requireMedia([input.seo.ogImageId], 'seo.ogImageId');

  if (input.slug && input.slug !== project.slug) {
    project.slug = await buildUniqueSlug(input.slug, (candidate) => slugExists(candidate, id));
  }

  if (input.title) project.title = input.title;
  if (input.excerpt) project.excerpt = input.excerpt;
  if (input.description) project.description = sanitizeLocalizedRichText(input.description);
  if (input.clientId !== undefined) {
    project.client = input.clientId ? new Types.ObjectId(input.clientId) : null;
  }
  if (input.clientName !== undefined) project.clientName = input.clientName;
  if (input.categoryIds) project.categories = input.categoryIds.map((categoryId) => new Types.ObjectId(categoryId));
  if (input.serviceIds) project.services = input.serviceIds.map((serviceId) => new Types.ObjectId(serviceId));
  if (input.coverImageId) project.coverImage = new Types.ObjectId(input.coverImageId);
  if (input.galleryIds) project.gallery = input.galleryIds.map((mediaId) => new Types.ObjectId(mediaId));
  if (input.featured !== undefined) project.featured = input.featured;
  if (input.completedAt !== undefined) {
    project.completedAt = input.completedAt ? new Date(input.completedAt) : null;
  }
  if (input.externalUrl !== undefined) project.externalUrl = input.externalUrl;
  if (input.order !== undefined) project.order = input.order;
  if (input.seo !== undefined) {
    project.seo = {
      title: input.seo.title,
      description: input.seo.description,
      ogImage: input.seo.ogImageId ? new Types.ObjectId(input.seo.ogImageId) : null,
    };
  }
  if (input.status) project.status = input.status;

  assertProjectPublishable(project);
  if (project.status === 'published' && !project.publishedAt) project.publishedAt = new Date();

  await project.save();
  return project;
}

export async function setProjectStatus(
  id: string,
  status: PublishStatus,
): Promise<ProjectDocument> {
  const project = await getProjectById(id);
  project.status = status;

  assertProjectPublishable(project);
  if (status === 'published' && !project.publishedAt) project.publishedAt = new Date();

  await project.save();
  return project;
}

export async function setProjectFeatured(
  id: string,
  featured: boolean,
): Promise<ProjectDocument> {
  const project = await getProjectById(id);
  project.featured = featured;
  await project.save();
  return project;
}

export async function setProjectGallery(
  id: string,
  mediaIds: string[],
): Promise<ProjectDocument> {
  const project = await getProjectById(id);
  await requireMedia(mediaIds, 'mediaIds');
  project.gallery = mediaIds.map((mediaId) => new Types.ObjectId(mediaId));
  await project.save();
  return project;
}

export async function reorderProjects(input: ProjectReorderBody): Promise<void> {
  const ids = input.items.map((item) => item.id);
  const found = await Project.countDocuments({ _id: { $in: ids } });
  if (found !== ids.length) {
    throw AppError.validation('One or more projects in the list no longer exist');
  }

  await Project.bulkWrite(
    input.items.map((item) => ({
      updateOne: { filter: { _id: item.id }, update: { $set: { order: item.order } } },
    })),
  );
}

export async function deleteProject(id: string): Promise<void> {
  const project = await getProjectById(id);
  const references = await findReferences('Project', id);

  if (references.length > 0) {
    throw new AppError(
      'CONFLICT',
      `This project is still used in ${references.length} place(s)`,
      { references },
    );
  }

  await project.deleteOne();
}
