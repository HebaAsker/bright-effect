/** Path builders, so feature code never writes a raw URL string. */
const admin = '/admin';

export const endpoints = {
  health: () => '/health',

  auth: {
    login: () => '/auth/login',
    refresh: () => '/auth/refresh',
    logout: () => '/auth/logout',
    me: () => '/auth/me',
  },

  dashboard: {
    stats: () => `${admin}/dashboard/stats`,
  },

  projects: {
    list: () => `${admin}/projects`,
    create: () => `${admin}/projects`,
    detail: (id: string) => `${admin}/projects/${id}`,
    status: (id: string) => `${admin}/projects/${id}/status`,
    featured: (id: string) => `${admin}/projects/${id}/featured`,
    gallery: (id: string) => `${admin}/projects/${id}/gallery`,
    reorder: () => `${admin}/projects/reorder`,
  },

  services: {
    list: () => `${admin}/services`,
    create: () => `${admin}/services`,
    detail: (id: string) => `${admin}/services/${id}`,
    active: (id: string) => `${admin}/services/${id}/active`,
    gallery: (id: string) => `${admin}/services/${id}/gallery`,
    reorder: () => `${admin}/services/reorder`,
  },

  categories: {
    list: () => `${admin}/categories`,
    create: () => `${admin}/categories`,
    detail: (id: string) => `${admin}/categories/${id}`,
    active: (id: string) => `${admin}/categories/${id}/active`,
    reorder: () => `${admin}/categories/reorder`,
  },

  media: {
    list: () => `${admin}/media`,
    upload: () => `${admin}/media`,
    bulk: () => `${admin}/media/bulk`,
    detail: (id: string) => `${admin}/media/${id}`,
  },

  inquiries: {
    list: () => `${admin}/inquiries`,
    detail: (id: string) => `${admin}/inquiries/${id}`,
    status: (id: string) => `${admin}/inquiries/${id}/status`,
    notes: (id: string) => `${admin}/inquiries/${id}/notes`,
  },

  settings: {
    detail: () => `${admin}/settings`,
  },

  pages: {
    detail: (key: 'home' | 'about') => `${admin}/content/${key}`,
    order: (key: 'home' | 'about') => `${admin}/content/${key}/sections/order`,
    visibility: (key: 'home' | 'about', sectionKey: string) =>
      `${admin}/content/${key}/sections/${sectionKey}/visibility`,
    status: (key: 'home' | 'about') => `${admin}/content/${key}/status`,
  },
} as const;
