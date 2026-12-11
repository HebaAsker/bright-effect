import { Project } from '../projects/project.model';
import { Service } from '../services/service.model';

export const staticPages = ['/', '/about', '/services', '/portfolio', '/contact'];

/**
 * The client build or the server renders sitemap.xml from this, so it needs no
 * admin session and only lists what is actually published.
 */
export async function getSitemapEntries() {
  const [projects, services] = await Promise.all([
    Project.find({ status: 'published' }).select('slug updatedAt').sort({ publishedAt: -1 }).lean(),
    Service.find({ isActive: true }).select('slug updatedAt').sort({ order: 1 }).lean(),
  ]);

  return {
    staticPages,
    projects: projects.map((project) => ({
      slug: project.slug,
      updatedAt: project.updatedAt.toISOString(),
    })),
    services: services.map((service) => ({
      slug: service.slug,
      updatedAt: service.updatedAt.toISOString(),
    })),
  };
}
