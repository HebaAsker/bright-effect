import { Project } from '../projects/project.model';
import { Service } from '../services/service.model';
import { Category } from '../categories/category.model';
import { Inquiry, inquiryStatuses, type InquiryStatus } from '../inquiries/inquiry.model';
import { Media } from '../media/media.model';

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

/**
 * Every number here is a live count. Nothing is cached beyond the request, so
 * the dashboard cannot show a stale total after the admin changes something.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  const [
    projectTotal,
    projectPublished,
    serviceTotal,
    serviceActive,
    categoryTotal,
    categoryActive,
    inquiryTotal,
    inquiryNew,
    inquiryByStatus,
    mediaTotals,
    recentInquiries,
    recentProjects,
  ] = await Promise.all([
    Project.countDocuments(),
    Project.countDocuments({ status: 'published' }),
    Service.countDocuments(),
    Service.countDocuments({ isActive: true }),
    Category.countDocuments(),
    Category.countDocuments({ isActive: true }),
    Inquiry.countDocuments(),
    Inquiry.countDocuments({ status: 'new' }),
    Inquiry.aggregate<{ _id: InquiryStatus; count: number }>([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Media.aggregate<{ _id: null; total: number; bytes: number }>([
      { $group: { _id: null, total: { $sum: 1 }, bytes: { $sum: '$bytes' } } },
    ]),
    Inquiry.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('service', 'title slug')
      .lean(),
    Project.find().sort({ updatedAt: -1 }).limit(5).select('title status updatedAt').lean(),
  ]);

  const byStatus = Object.fromEntries(
    inquiryStatuses.map((status) => [status, 0]),
  ) as Record<InquiryStatus, number>;
  for (const row of inquiryByStatus) {
    if (row._id in byStatus) byStatus[row._id] = row.count;
  }

  return {
    projects: {
      total: projectTotal,
      published: projectPublished,
      draft: projectTotal - projectPublished,
    },
    services: { total: serviceTotal, active: serviceActive },
    categories: { total: categoryTotal, active: categoryActive },
    inquiries: { total: inquiryTotal, new: inquiryNew, byStatus },
    media: {
      total: mediaTotals[0]?.total ?? 0,
      totalBytes: mediaTotals[0]?.bytes ?? 0,
    },
    recentInquiries: recentInquiries.map((inquiry) => {
      const service = inquiry.service as unknown as
        | { title?: { ar?: string; en?: string } }
        | null;
      return {
        id: String(inquiry._id),
        fullName: inquiry.fullName,
        service: service?.title?.ar || service?.title?.en || null,
        status: inquiry.status,
        createdAt: inquiry.createdAt.toISOString(),
      };
    }),
    recentProjects: recentProjects.map((project) => ({
      id: String(project._id),
      title: project.title?.ar || project.title?.en || project.slug,
      status: project.status,
      updatedAt: project.updatedAt.toISOString(),
    })),
  };
}
