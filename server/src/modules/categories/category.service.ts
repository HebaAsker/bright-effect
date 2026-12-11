import { Types } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import { findReferences } from '../../common/db/referenceRegistry';
import { buildUniqueSlug } from '../../common/utils/slug';
import { buildPaginationMeta, toSkip } from '../../common/utils/pagination';
import { Category, type CategoryDocument } from './category.model';
import type { CategoryListFilters } from './category.types';
import type { CreateCategoryBody, ReorderBody, UpdateCategoryBody } from './category.validation';
import { listMediaSummaries } from '../media/media.service';
import { Service } from '../services/service.model';
import { toAdminCategory, toPublicCategory } from './category.mapper';

async function slugExists(slug: string, exceptId?: string): Promise<boolean> {
  const query: Record<string, unknown> = { slug };
  if (exceptId) query._id = { $ne: exceptId };
  return (await Category.countDocuments(query)) > 0;
}

async function assertImageExists(imageId: string | null | undefined): Promise<void> {
  if (!imageId) return;
  const summaries = await listMediaSummaries([imageId]);
  if (summaries.size === 0) {
    throw AppError.validation('The selected image does not exist', {
      fieldErrors: { imageId: ['Choose an image that was uploaded to the media library'] },
    });
  }
}

export async function listPublicCategories(filters: CategoryListFilters) {
  const query = { isActive: true };
  const [total, categories] = await Promise.all([
    Category.countDocuments(query),
    Category.find(query)
      .sort({ order: 1, 'name.ar': 1 })
      .skip(toSkip(filters))
      .limit(filters.limit),
  ]);

  const images = await listMediaSummaries(
    categories.map((category) => category.image?.toString()).filter((id): id is string => Boolean(id)),
  );

  // Active services per category, in one aggregation instead of a query per row.
  const counts = await Service.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { isActive: true, category: { $in: categories.map((category) => category._id) } } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countsByCategory = new Map(counts.map((row) => [String(row._id), row.count]));

  return {
    items: categories.map((category) =>
      toPublicCategory(
        category,
        filters.locale,
        images.get(category.image?.toString() ?? '') ?? null,
        countsByCategory.get(category._id.toString()) ?? 0,
      ),
    ),
    meta: buildPaginationMeta(filters, total),
  };
}

export async function listAdminCategories(filters: {
  page: number;
  limit: number;
  search?: string;
  isActive?: boolean;
}) {
  const query: Record<string, unknown> = {};
  if (filters.search) {
    query.$or = [
      { 'name.ar': { $regex: filters.search, $options: 'i' } },
      { 'name.en': { $regex: filters.search, $options: 'i' } },
      { slug: { $regex: filters.search, $options: 'i' } },
    ];
  }
  if (filters.isActive !== undefined) query.isActive = filters.isActive;

  const [total, categories] = await Promise.all([
    Category.countDocuments(query),
    Category.find(query)
      .sort({ order: 1, 'name.ar': 1 })
      .skip(toSkip(filters))
      .limit(filters.limit),
  ]);

  return {
    items: categories.map(toAdminCategory),
    meta: buildPaginationMeta(filters, total),
  };
}

export async function getCategoryById(id: string): Promise<CategoryDocument> {
  const category = await Category.findById(id);
  if (!category) throw AppError.notFound('This category no longer exists');
  return category;
}

export async function createCategory(input: CreateCategoryBody): Promise<CategoryDocument> {
  await assertImageExists(input.imageId ?? null);

  const slug = await buildUniqueSlug(input.slug ?? input.name.en, (candidate) => slugExists(candidate));

  return Category.create({
    name: input.name,
    slug,
    description: input.description,
    image: input.imageId ? new Types.ObjectId(input.imageId) : null,
    order: input.order,
    isActive: input.isActive,
  });
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryBody,
): Promise<CategoryDocument> {
  const category = await getCategoryById(id);

  if (input.imageId !== undefined) await assertImageExists(input.imageId);

  if (input.slug && input.slug !== category.slug) {
    category.slug = await buildUniqueSlug(input.slug, (candidate) => slugExists(candidate, id));
  }

  if (input.name) category.name = input.name;
  if (input.description) category.description = input.description;
  if (input.imageId !== undefined) {
    category.image = input.imageId ? new Types.ObjectId(input.imageId) : null;
  }
  if (input.order !== undefined) category.order = input.order;
  if (input.isActive !== undefined) category.isActive = input.isActive;

  await category.save();
  return category;
}

export async function deleteCategory(id: string): Promise<void> {
  const category = await getCategoryById(id);
  const references = await findReferences('Category', id);

  if (references.length > 0) {
    throw new AppError(
      'CONFLICT',
      `This category is still used in ${references.length} place(s)`,
      { references },
    );
  }

  await category.deleteOne();
}

export async function setCategoryActive(id: string, isActive: boolean): Promise<CategoryDocument> {
  const category = await getCategoryById(id);
  category.isActive = isActive;
  await category.save();
  return category;
}

export async function reorderCategories(input: ReorderBody): Promise<void> {
  const ids = input.items.map((item) => item.id);
  const found = await Category.countDocuments({ _id: { $in: ids } });

  if (found !== ids.length) {
    throw AppError.validation('One or more categories in the list no longer exist');
  }

  await Category.bulkWrite(
    input.items.map((item) => ({
      updateOne: {
        filter: { _id: item.id },
        update: { $set: { order: item.order } },
      },
    })),
  );
}
