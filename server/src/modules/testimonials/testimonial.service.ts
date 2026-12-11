import { Types } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import { buildPaginationMeta, toSkip } from '../../common/utils/pagination';
import { pickLocalized, type Locale } from '../../common/utils/localization';
import { listMediaSummaries } from '../media/media.service';
import type { MediaSummary } from '../media/media.types';
import { Testimonial, type TestimonialDocument } from './testimonial.model';
import type {
  CreateTestimonialBody,
  UpdateTestimonialBody,
} from './testimonial.validation';

export interface TestimonialPublicDto {
  id: string;
  authorName: string | null;
  authorTitle: string | null;
  content: string | null;
  avatar: MediaSummary | null;
  rating: number | null;
}

export interface TestimonialAdminDto {
  id: string;
  authorName: { ar: string; en: string };
  authorTitle: { ar: string; en: string } | null;
  content: { ar: string; en: string };
  avatarId: string | null;
  rating: number | null;
  isPublished: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export function toPublicTestimonial(
  testimonial: TestimonialDocument,
  locale: Locale,
  avatar: MediaSummary | null,
): TestimonialPublicDto {
  return {
    id: testimonial._id.toString(),
    authorName: pickLocalized(testimonial.authorName, locale),
    authorTitle: pickLocalized(testimonial.authorTitle ?? null, locale),
    content: pickLocalized(testimonial.content, locale),
    avatar,
    rating: testimonial.rating,
  };
}

export function toAdminTestimonial(testimonial: TestimonialDocument): TestimonialAdminDto {
  return {
    id: testimonial._id.toString(),
    authorName: { ar: testimonial.authorName.ar, en: testimonial.authorName.en },
    authorTitle: testimonial.authorTitle
      ? { ar: testimonial.authorTitle.ar ?? '', en: testimonial.authorTitle.en ?? '' }
      : null,
    content: { ar: testimonial.content.ar, en: testimonial.content.en },
    avatarId: testimonial.avatar ? testimonial.avatar.toString() : null,
    rating: testimonial.rating,
    isPublished: testimonial.isPublished,
    order: testimonial.order,
    createdAt: testimonial.createdAt.toISOString(),
    updatedAt: testimonial.updatedAt.toISOString(),
  };
}

async function requireAvatar(avatarId: string | null | undefined): Promise<void> {
  if (!avatarId) return;
  const found = await listMediaSummaries([avatarId]);
  if (found.size === 0) {
    throw AppError.validation('The selected image does not exist', {
      fieldErrors: { avatarId: ['Choose an image that was uploaded to the media library'] },
    });
  }
}

export async function listPublishedTestimonials(locale: Locale, page: number, limit: number) {
  const query = { isPublished: true };
  const [total, testimonials] = await Promise.all([
    Testimonial.countDocuments(query),
    Testimonial.find(query)
      .sort({ order: 1, createdAt: 1 })
      .skip(toSkip({ page, limit }))
      .limit(limit),
  ]);

  const avatars = await listMediaSummaries(
    testimonials.map((item) => item.avatar?.toString()).filter((id): id is string => Boolean(id)),
  );

  return {
    items: testimonials.map((item) =>
      toPublicTestimonial(
        item,
        locale,
        item.avatar ? avatars.get(item.avatar.toString()) ?? null : null,
      ),
    ),
    meta: buildPaginationMeta({ page, limit }, total),
  };
}

export async function listAdminTestimonials(filters: {
  page: number;
  limit: number;
  isPublished?: boolean;
}) {
  const query: Record<string, unknown> = {};
  if (filters.isPublished !== undefined) query.isPublished = filters.isPublished;

  const [total, testimonials] = await Promise.all([
    Testimonial.countDocuments(query),
    Testimonial.find(query)
      .sort({ order: 1, createdAt: -1 })
      .skip(toSkip(filters))
      .limit(filters.limit),
  ]);

  return {
    items: testimonials.map(toAdminTestimonial),
    meta: buildPaginationMeta(filters, total),
  };
}

export async function getTestimonial(id: string): Promise<TestimonialDocument> {
  const testimonial = await Testimonial.findById(id);
  if (!testimonial) throw AppError.notFound('This testimonial no longer exists');
  return testimonial;
}

export async function createTestimonial(
  input: CreateTestimonialBody,
): Promise<TestimonialDocument> {
  await requireAvatar(input.avatarId ?? null);
  return Testimonial.create({
    authorName: input.authorName,
    authorTitle: input.authorTitle,
    content: input.content,
    avatar: input.avatarId ? new Types.ObjectId(input.avatarId) : null,
    rating: input.rating ?? null,
    isPublished: input.isPublished,
    order: input.order,
  });
}

export async function updateTestimonial(
  id: string,
  input: UpdateTestimonialBody,
): Promise<TestimonialDocument> {
  const testimonial = await getTestimonial(id);
  if (input.avatarId !== undefined) await requireAvatar(input.avatarId);

  if (input.authorName) testimonial.authorName = input.authorName;
  if (input.authorTitle !== undefined) testimonial.authorTitle = input.authorTitle;
  if (input.content) testimonial.content = input.content;
  if (input.avatarId !== undefined) {
    testimonial.avatar = input.avatarId ? new Types.ObjectId(input.avatarId) : null;
  }
  if (input.rating !== undefined) testimonial.rating = input.rating;
  if (input.isPublished !== undefined) testimonial.isPublished = input.isPublished;
  if (input.order !== undefined) testimonial.order = input.order;

  await testimonial.save();
  return testimonial;
}

export async function setTestimonialPublished(
  id: string,
  isPublished: boolean,
): Promise<TestimonialDocument> {
  const testimonial = await getTestimonial(id);
  testimonial.isPublished = isPublished;
  await testimonial.save();
  return testimonial;
}

export async function reorderTestimonials(
  items: Array<{ id: string; order: number }>,
): Promise<void> {
  const ids = items.map((item) => item.id);
  const found = await Testimonial.countDocuments({ _id: { $in: ids } });
  if (found !== ids.length) {
    throw AppError.validation('One or more testimonials in the list no longer exist');
  }
  await Testimonial.bulkWrite(
    items.map((item) => ({
      updateOne: { filter: { _id: item.id }, update: { $set: { order: item.order } } },
    })),
  );
}

export async function deleteTestimonial(id: string): Promise<void> {
  const testimonial = await getTestimonial(id);
  await testimonial.deleteOne();
}
