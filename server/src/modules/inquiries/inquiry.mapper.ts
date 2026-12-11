import type { InquiryDocument } from './inquiry.model';
import type { InquiryAdminDetail, InquiryAdminListItem } from './inquiry.types';

export interface ServiceRef {
  id: string;
  slug: string;
  title: string;
}

export function toAdminInquiryListItem(
  inquiry: InquiryDocument,
  service: ServiceRef | null,
): InquiryAdminListItem {
  return {
    id: inquiry._id.toString(),
    fullName: inquiry.fullName,
    phone: inquiry.phone,
    email: inquiry.email,
    service,
    message: inquiry.message,
    status: inquiry.status,
    source: inquiry.source,
    locale: inquiry.locale,
    noteCount: inquiry.notes.length,
    createdAt: inquiry.createdAt.toISOString(),
  };
}

export function toAdminInquiryDetail(
  inquiry: InquiryDocument,
  service: ServiceRef | null,
  attachment: { id: string; url: string } | null,
): InquiryAdminDetail {
  return {
    ...toAdminInquiryListItem(inquiry, service),
    attachment,
    notes: inquiry.notes.map((note) => ({
      id: note._id ? String(note._id) : '',
      body: note.body,
      authorId: note.author.toString(),
      createdAt: note.createdAt.toISOString(),
    })),
    updatedAt: inquiry.updatedAt.toISOString(),
  };
}
