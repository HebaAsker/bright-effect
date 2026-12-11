import { Types } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import { findReferences } from '../../common/db/referenceRegistry';
import { buildPaginationMeta, toSkip } from '../../common/utils/pagination';
import type { Locale } from '../../common/utils/localization';
import { Media, type MediaDocument } from './media.model';
import { getStorageProvider } from './storage';
import type { MediaListFilters, MediaSummary } from './media.types';
import { toAdminMedia } from './media.mapper';

export interface StoreUploadInput {
  buffer: Buffer;
  filename: string;
  mimetype: string;
  folder: string;
  tags: string[];
  uploadedBy: string | null;
}

export async function storeUpload(input: StoreUploadInput): Promise<MediaDocument> {
  const provider = getStorageProvider();

  const stored = await provider.upload(input.buffer, {
    folder: input.folder,
    filename: input.filename,
  });

  return Media.create({
    provider: stored.provider,
    publicId: stored.publicId,
    url: stored.url,
    secureUrl: stored.secureUrl,
    format: stored.format,
    bytes: stored.bytes,
    width: stored.width,
    height: stored.height,
    folder: input.folder,
    originalFilename: input.filename,
    tags: input.tags,
    uploadedBy: input.uploadedBy ? new Types.ObjectId(input.uploadedBy) : null,
  });
}

/**
 * Resolves a set of media ids into summaries for other modules, in one query.
 * Missing or deleted ids are simply absent from the map, so callers can fall
 * back to a placeholder instead of failing the whole response.
 */
export async function listMediaSummaries(ids: string[]): Promise<Map<string, MediaSummary>> {
  const valid = ids.filter((id) => Types.ObjectId.isValid(id));
  if (valid.length === 0) return new Map();

  const documents = await Media.find({ _id: { $in: valid } }).lean();
  const map = new Map<string, MediaSummary>();

  for (const document of documents) {
    map.set(String(document._id), {
      id: String(document._id),
      url: document.secureUrl,
      alt: document.alt?.ar ?? document.alt?.en ?? null,
      width: document.width ?? null,
      height: document.height ?? null,
    });
  }

  return map;
}

export async function listMedia(filters: MediaListFilters) {
  const query: Record<string, unknown> = {};

  if (filters.search) {
    query.$or = [
      { originalFilename: { $regex: filters.search, $options: 'i' } },
      { tags: { $regex: filters.search, $options: 'i' } },
      { 'alt.ar': { $regex: filters.search, $options: 'i' } },
      { 'alt.en': { $regex: filters.search, $options: 'i' } },
    ];
  }
  if (filters.folder) query.folder = filters.folder;
  if (filters.tag) query.tags = filters.tag;

  const [total, documents] = await Promise.all([
    Media.countDocuments(query),
    Media.find(query)
      .sort({ createdAt: -1 })
      .skip(toSkip(filters))
      .limit(filters.limit),
  ]);

  return {
    items: documents.map(toAdminMedia),
    meta: buildPaginationMeta(filters, total),
  };
}

export async function getMediaById(id: string): Promise<MediaDocument> {
  const media = await Media.findById(id);
  if (!media) throw AppError.notFound('This media item no longer exists');
  return media;
}

export async function getMediaUsages(id: string) {
  return findReferences('Media', id);
}

export async function updateMedia(
  id: string,
  input: { alt?: { ar: string; en: string }; caption?: { ar: string; en: string }; tags?: string[] },
): Promise<MediaDocument> {
  const media = await getMediaById(id);

  if (input.alt !== undefined) media.alt = input.alt;
  if (input.caption !== undefined) media.caption = input.caption;
  if (input.tags !== undefined) media.tags = input.tags;

  await media.save();
  return media;
}

/**
 * Deletion is refused while any document still points at the file, so a page
 * cannot end up with a broken image because the asset was cleaned up first.
 */
export async function deleteMedia(id: string): Promise<void> {
  const media = await getMediaById(id);
  const usages = await findReferences('Media', id);

  if (usages.length > 0) {
    throw new AppError(
      'MEDIA_IN_USE',
      `This image is still used in ${usages.length} place(s)`,
      { usages },
    );
  }

  await getStorageProvider().remove(media.publicId);
  await media.deleteOne();
}

export async function summarizeOne(id: string, locale: Locale): Promise<MediaSummary | null> {
  const map = await listMediaSummaries([id]);
  const summary = map.get(id);
  if (!summary) return null;
  return { ...summary, alt: locale === 'ar' ? summary.alt : summary.alt };
}
