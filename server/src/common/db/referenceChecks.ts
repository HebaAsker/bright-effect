import { Category } from '../../modules/categories/category.model';
import { Service } from '../../modules/services/service.model';
import { Project } from '../../modules/projects/project.model';
import { WebsiteSettings } from '../../modules/settings/settings.model';
import { Inquiry } from '../../modules/inquiries/inquiry.model';
import { Testimonial } from '../../modules/testimonials/testimonial.model';
import { Client } from '../../modules/clients/client.model';
import { PageContent } from '../../modules/pages/page.model';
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

registerReferenceCheck({
  targetModel: 'Category',
  sourceModel: 'Service',
  field: 'category',
  find: async (categoryId) => {
    const documents = await Service.find({ category: categoryId }).select('title slug').lean();
    return documents.map((document) => ({
      documentId: String(document._id),
      label: document.title?.ar || document.title?.en || document.slug,
    }));
  },
});

registerReferenceCheck({
  targetModel: 'Media',
  sourceModel: 'Service',
  field: 'coverImage',
  find: async (mediaId) => {
    const documents = await Service.find({ coverImage: mediaId }).select('title slug').lean();
    return documents.map((document) => ({
      documentId: String(document._id),
      label: document.title?.ar || document.title?.en || document.slug,
    }));
  },
});

registerReferenceCheck({
  targetModel: 'Media',
  sourceModel: 'Service',
  field: 'gallery',
  find: async (mediaId) => {
    const documents = await Service.find({ gallery: mediaId }).select('title slug').lean();
    return documents.map((document) => ({
      documentId: String(document._id),
      label: document.title?.ar || document.title?.en || document.slug,
    }));
  },
});

registerReferenceCheck({
  targetModel: 'Project',
  sourceModel: 'Service',
  field: 'relatedProjects',
  find: async (projectId) => {
    const documents = await Service.find({ relatedProjects: projectId }).select('title slug').lean();
    return documents.map((document) => ({
      documentId: String(document._id),
      label: document.title?.ar || document.title?.en || document.slug,
    }));
  },
});

registerReferenceCheck({
  targetModel: 'Category',
  sourceModel: 'Project',
  field: 'categories',
  find: async (categoryId) => {
    const documents = await Project.find({ categories: categoryId }).select('title slug').lean();
    return documents.map((document) => ({
      documentId: String(document._id),
      label: document.title?.ar || document.title?.en || document.slug,
    }));
  },
});

registerReferenceCheck({
  targetModel: 'Service',
  sourceModel: 'Project',
  field: 'services',
  find: async (serviceId) => {
    const documents = await Project.find({ services: serviceId }).select('title slug').lean();
    return documents.map((document) => ({
      documentId: String(document._id),
      label: document.title?.ar || document.title?.en || document.slug,
    }));
  },
});

registerReferenceCheck({
  targetModel: 'Media',
  sourceModel: 'Project',
  field: 'coverImage',
  find: async (mediaId) => {
    const documents = await Project.find({ coverImage: mediaId }).select('title slug').lean();
    return documents.map((document) => ({
      documentId: String(document._id),
      label: document.title?.ar || document.title?.en || document.slug,
    }));
  },
});

registerReferenceCheck({
  targetModel: 'Media',
  sourceModel: 'Project',
  field: 'gallery',
  find: async (mediaId) => {
    const documents = await Project.find({ gallery: mediaId }).select('title slug').lean();
    return documents.map((document) => ({
      documentId: String(document._id),
      label: document.title?.ar || document.title?.en || document.slug,
    }));
  },
});

// Settings hold the logo, the dark logo, the favicon and the default share
// image, so each of those fields guards its own image.
for (const field of ['logo', 'logoDark', 'favicon'] as const) {
  registerReferenceCheck({
    targetModel: 'Media',
    sourceModel: 'WebsiteSettings',
    field,
    find: async (mediaId) => {
      const documents = await WebsiteSettings.find({ [field]: mediaId }).select('key').lean();
      return documents.map((document) => ({
        documentId: String(document._id),
        label: `Website settings (${field})`,
      }));
    },
  });
}

registerReferenceCheck({
  targetModel: 'Media',
  sourceModel: 'WebsiteSettings',
  field: 'seoDefaults.ogImage',
  find: async (mediaId) => {
    const documents = await WebsiteSettings.find({ 'seoDefaults.ogImage': mediaId })
      .select('key')
      .lean();
    return documents.map((document) => ({
      documentId: String(document._id),
      label: 'Website settings (default share image)',
    }));
  },
});

registerReferenceCheck({
  targetModel: 'Service',
  sourceModel: 'Inquiry',
  field: 'service',
  find: async (serviceId) => {
    const documents = await Inquiry.find({ service: serviceId }).select('fullName').lean();
    return documents.map((document) => ({
      documentId: String(document._id),
      label: `Inquiry from ${document.fullName}`,
    }));
  },
});

registerReferenceCheck({
  targetModel: 'Media',
  sourceModel: 'Testimonial',
  field: 'avatar',
  find: async (mediaId) => {
    const documents = await Testimonial.find({ avatar: mediaId }).select('authorName').lean();
    return documents.map((document) => ({
      documentId: String(document._id),
      label: document.authorName?.ar || document.authorName?.en || 'Testimonial',
    }));
  },
});

registerReferenceCheck({
  targetModel: 'Media',
  sourceModel: 'Client',
  field: 'logo',
  find: async (mediaId) => {
    const documents = await Client.find({ logo: mediaId }).select('name').lean();
    return documents.map((document) => ({
      documentId: String(document._id),
      label: document.name?.ar || document.name?.en || 'Client',
    }));
  },
});

registerReferenceCheck({
  targetModel: 'Client',
  sourceModel: 'Project',
  field: 'client',
  find: async (clientId) => {
    const documents = await Project.find({ client: clientId }).select('title slug').lean();
    return documents.map((document) => ({
      documentId: String(document._id),
      label: document.title?.ar || document.title?.en || document.slug,
    }));
  },
});

// Page content holds section images, gallery images, process icons, team photos
// and the page share image, so each of those guards its own media record.
for (const field of [
  'sections.backgroundImage',
  'sections.images',
  'sections.items.icon',
  'teamMembers.photo',
  'seo.ogImage',
] as const) {
  registerReferenceCheck({
    targetModel: 'Media',
    sourceModel: 'PageContent',
    field,
    find: async (mediaId) => {
      const documents = await PageContent.find({ [field]: mediaId }).select('key').lean();
      return documents.map((document) => ({
        documentId: String(document._id),
        label: `Page content (${document.key})`,
      }));
    },
  });
}
