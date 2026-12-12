import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { AuthLayout } from '../layouts/AuthLayout';
import { RequireAuth } from '../features/auth/require-auth';
import { PageSkeleton } from '../components/shared/page-skeleton';

// Public pages stay as they were: placeholders until Phase 6.
import { HomePage } from '../pages/public/HomePage';
import { AboutPage } from '../pages/public/AboutPage';
import { ServicesPage } from '../pages/public/ServicesPage';
import { PortfolioPage } from '../pages/public/PortfolioPage';
import { ContactPage } from '../pages/public/ContactPage';
import { NotFoundPage } from '../pages/public/NotFoundPage';

// Every dashboard screen is its own chunk, and none of them is fetched until an
// authenticated administrator opens the route.
const AdminLoginPage = lazy(() =>
  import('../pages/admin/LoginPage').then((module) => ({ default: module.LoginPage })),
);
const AdminDashboardPage = lazy(() =>
  import('../pages/admin/DashboardPage').then((module) => ({ default: module.DashboardPage })),
);
const AdminProjectsPage = lazy(() =>
  import('../pages/admin/ProjectsPage').then((module) => ({ default: module.ProjectsPage })),
);
const AdminProjectFormPage = lazy(() =>
  import('../pages/admin/ProjectFormPage').then((module) => ({ default: module.ProjectFormPage })),
);
const AdminServicesPage = lazy(() =>
  import('../pages/admin/ServicesPage').then((module) => ({ default: module.ServicesPage })),
);
const AdminServiceFormPage = lazy(() =>
  import('../pages/admin/ServiceFormPage').then((module) => ({ default: module.ServiceFormPage })),
);
const AdminCategoriesPage = lazy(() =>
  import('../pages/admin/CategoriesPage').then((module) => ({ default: module.CategoriesPage })),
);
const AdminContentPage = lazy(() =>
  import('../pages/admin/ContentPage').then((module) => ({ default: module.ContentPage })),
);
const AdminMediaPage = lazy(() =>
  import('../pages/admin/MediaPage').then((module) => ({ default: module.MediaPage })),
);
const AdminInquiriesPage = lazy(() =>
  import('../pages/admin/InquiriesPage').then((module) => ({ default: module.InquiriesPage })),
);
const AdminInquiryDetailPage = lazy(() =>
  import('../pages/admin/InquiryDetailPage').then((module) => ({ default: module.InquiryDetailPage })),
);
const AdminSettingsPage = lazy(() =>
  import('../pages/admin/SettingsPage').then((module) => ({ default: module.SettingsPage })),
);

function Suspended({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageSkeleton />}>{children}</Suspense>;
}

function guarded(element: ReactNode) {
  return <RequireAuth>{element}</RequireAuth>;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'services', element: <ServicesPage /> },
      { path: 'portfolio', element: <PortfolioPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/admin/login',
    element: <AuthLayout />,
    children: [
      {
        index: true,
        element: (
          <Suspended>
            <AdminLoginPage />
          </Suspended>
        ),
      },
    ],
  },
  {
    path: '/admin',
    element: guarded(<AdminLayout />),
    children: [
      {
        index: true,
        element: (
          <Suspended>
            <AdminDashboardPage />
          </Suspended>
        ),
      },
      {
        path: 'projects',
        element: (
          <Suspended>
            <AdminProjectsPage />
          </Suspended>
        ),
      },
      {
        path: 'projects/new',
        element: (
          <Suspended>
            <AdminProjectFormPage />
          </Suspended>
        ),
      },
      {
        path: 'projects/:id',
        element: (
          <Suspended>
            <AdminProjectFormPage />
          </Suspended>
        ),
      },
      {
        path: 'services',
        element: (
          <Suspended>
            <AdminServicesPage />
          </Suspended>
        ),
      },
      {
        path: 'services/new',
        element: (
          <Suspended>
            <AdminServiceFormPage />
          </Suspended>
        ),
      },
      {
        path: 'services/:id',
        element: (
          <Suspended>
            <AdminServiceFormPage />
          </Suspended>
        ),
      },
      {
        path: 'categories',
        element: (
          <Suspended>
            <AdminCategoriesPage />
          </Suspended>
        ),
      },
      {
        path: 'content',
        element: <Navigate to="/admin/content/home" replace />,
      },
      {
        path: 'content/:key',
        element: (
          <Suspended>
            <AdminContentPage />
          </Suspended>
        ),
      },
      {
        path: 'media',
        element: (
          <Suspended>
            <AdminMediaPage />
          </Suspended>
        ),
      },
      {
        path: 'inquiries',
        element: (
          <Suspended>
            <AdminInquiriesPage />
          </Suspended>
        ),
      },
      {
        path: 'inquiries/:id',
        element: (
          <Suspended>
            <AdminInquiryDetailPage />
          </Suspended>
        ),
      },
      {
        path: 'settings',
        element: (
          <Suspended>
            <AdminSettingsPage />
          </Suspended>
        ),
      },
    ],
  },
]);
