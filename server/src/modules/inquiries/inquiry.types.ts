import type { InquirySource, InquiryStatus } from './inquiry.model';

export interface InquiryAdminListItem {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  service: { id: string; slug: string; title: string } | null;
  message: string;
  status: InquiryStatus;
  source: InquirySource;
  locale: 'ar' | 'en';
  noteCount: number;
  createdAt: string;
}

export interface InquiryAdminDetail extends InquiryAdminListItem {
  attachment: { id: string; url: string } | null;
  notes: Array<{ id: string; body: string; authorId: string; createdAt: string }>;
  updatedAt: string;
}

export interface InquirySubmissionResult {
  inquiryId: string;
  whatsappUrl: string | null;
}
