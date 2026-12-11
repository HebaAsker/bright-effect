import { Category } from '../../modules/categories/category.model';
import { registerReferenceCheck } from './referenceRegistry';

/**
 * Registers which collections point at a record another module owns. Imported
 * once at boot so the guards are in place before the first request. Each module
 * adds its own entry when it is built.
 */
registerReferenceCheck({
  targetModel: 'Media',
  sourceModel: 'Category',
  field: 'image',
  find: async (mediaId) => {
    const documents = await Category.find({ image: mediaId }).select('name slug').lean();
    return documents.map((document) => ({
      documentId: String(document._id),
      label: document.name?.ar || document.name?.en || document.slug,
    }));
  },
});
