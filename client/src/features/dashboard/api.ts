import { useQuery } from '@tanstack/react-query';
import { request } from '../../api/httpClient';
import { endpoints } from '../../api/endpoints';
import type { InquiryStatus } from '../inquiries/api';

export interface DashboardStats {
  projects: { total: number; published: number; draft: number };
  services: { total: number; active: number };
  categories: { total: number; active: number };
  inquiries: { total: number; new: number; byStatus: Record<InquiryStatus, number> };
  media: { total: number; totalBytes: number };
  recentInquiries: Array<{
    id: string;
    fullName: string;
    service: string | null;
    status: InquiryStatus;
    createdAt: string;
  }>;
  recentProjects: Array<{
    id: string;
    title: string;
    status: 'draft' | 'published';
    updatedAt: string;
  }>;
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: ({ signal }) => request<DashboardStats>(endpoints.dashboard.stats(), { signal }),
    staleTime: 30_000,
  });
}
