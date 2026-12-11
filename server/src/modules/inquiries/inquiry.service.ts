import { createHash } from 'node:crypto';
import { Types } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import { env } from '../../config/env';
import { buildPaginationMeta, toSkip } from '../../common/utils/pagination';
import { Service } from '../services/service.model';
import { listMediaSummaries } from '../media/media.service';
import { WebsiteSettings } from '../settings/settings.model';
import { buildWhatsappUrl } from '../settings/settings.mapper';
import { Inquiry, type InquiryDocument, type InquiryStatus } from './inquiry.model';
import { toAdminInquiryDetail, toAdminInquiryListItem, type ServiceRef } from './inquiry.mapper';
import type { InquiryAdminDetail, InquiryAdminListItem, InquirySubmissionResult } from './inquiry.types';
import type { SubmitInquiryBody } from './inquiry.validation';

/** A salted hash identifies a sender for the rate limit without storing the address. */
export function hashIp(ip: string | undefined): string | null {
  if (!ip) return null;
  return createHash('sha256').update(`${env.IP_HASH_SALT}:${ip}`).digest('hex');
}

async function serviceRefs(ids: string[]): Promise<Map<string, ServiceRef>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return new Map();
  const documents = await Service.find({ _id: { $in: unique } }).select('title slug').lean();
  const map = new Map<string, ServiceRef>();
  for (const document of documents) {
    map.set(String(document._id), {
      id: String(document._id),
      slug: document.slug,
      title: document.title?.ar || document.title?.en || document.slug,
    });
  }
  return map;
}

/** The prefilled text the visitor can send, never a message the system sends. */
function buildInquiryMessage(inquiry: { fullName: string; message: string }): string {
  return `${inquiry.fullName}: ${inquiry.message}`.slice(0, 900);
}

export async function submitInquiry(
  input: SubmitInquiryBody,
  context: { ip?: string; userAgent?: string },
): Promise<InquirySubmissionResult> {
  // The hidden field is only filled by bots; the submission is rejected without
  // revealing which field caused it.
  if (input.website && input.website.trim() !== '') {
    throw AppError.validation('This submission was rejected', {
      fieldErrors: { message: ['Try sending the form again'] },
    });
  }

  let serviceId: Types.ObjectId | null = null;
  if (input.serviceSlug) {
    const service = await Service.findOne({ slug: input.serviceSlug, isActive: true })
      .select('_id')
      .lean();
    if (!service) {
      throw AppError.validation('The selected service is not available', {
        fieldErrors: { serviceSlug: ['Choose one of the services we offer'] },
      });
    }
    serviceId = service._id;
  }

  const inquiry = await Inquiry.create({
    fullName: input.fullName,
    phone: input.phone,
    email: input.email ?? null,
    service: serviceId,
    message: input.message,
    status: 'new',
    source: input.source,
    locale: input.locale,
    ipHash: hashIp(context.ip),
    userAgent: context.userAgent ? context.userAgent.slice(0, 300) : null,
  });

  const settings = await WebsiteSettings.findOne({ key: 'site' }).select('whatsappNumber').lean();

  return {
    inquiryId: inquiry._id.toString(),
    whatsappUrl: buildWhatsappUrl(
      settings?.whatsappNumber ?? null,
      buildInquiryMessage({ fullName: input.fullName, message: input.message }),
    ),
  };
}

export async function listInquiries(filters: {
  page: number;
  limit: number;
  status?: InquiryStatus;
  service?: string;
  search?: string;
  from?: string;
  to?: string;
  sort: '-createdAt' | 'createdAt';
}) {
  const query: Record<string, unknown> = {};
  if (filters.status) query.status = filters.status;
  if (filters.service) query.service = filters.service;
  if (filters.search) {
    query.$or = [
      { fullName: { $regex: filters.search, $options: 'i' } },
      { phone: { $regex: filters.search, $options: 'i' } },
      { email: { $regex: filters.search, $options: 'i' } },
      { message: { $regex: filters.search, $options: 'i' } },
    ];
  }
  if (filters.from || filters.to) {
    const range: Record<string, Date> = {};
    if (filters.from) range.$gte = new Date(`${filters.from}T00:00:00.000Z`);
    if (filters.to) range.$lte = new Date(`${filters.to}T23:59:59.999Z`);
    query.createdAt = range;
  }

  const [total, inquiries] = await Promise.all([
    Inquiry.countDocuments(query),
    Inquiry.find(query)
      .sort({ createdAt: filters.sort === 'createdAt' ? 1 : -1 })
      .skip(toSkip(filters))
      .limit(filters.limit),
  ]);

  const services = await serviceRefs(
    inquiries.map((inquiry) => inquiry.service?.toString()).filter((id): id is string => Boolean(id)),
  );

  return {
    items: inquiries.map((inquiry) =>
      toAdminInquiryListItem(
        inquiry,
        inquiry.service ? services.get(inquiry.service.toString()) ?? null : null,
      ),
    ),
    meta: buildPaginationMeta(filters, total),
  };
}

export async function getInquiry(id: string): Promise<InquiryAdminDetail> {
  const inquiry = await Inquiry.findById(id);
  if (!inquiry) throw AppError.notFound('This inquiry no longer exists');

  const services = inquiry.service ? await serviceRefs([inquiry.service.toString()]) : new Map();
  const attachment = inquiry.attachment
    ? (await listMediaSummaries([inquiry.attachment.toString()])).get(
        inquiry.attachment.toString(),
      ) ?? null
    : null;

  return toAdminInquiryDetail(
    inquiry,
    inquiry.service ? services.get(inquiry.service.toString()) ?? null : null,
    attachment ? { id: attachment.id, url: attachment.url } : null,
  );
}

async function requireInquiry(id: string): Promise<InquiryDocument> {
  const inquiry = await Inquiry.findById(id);
  if (!inquiry) throw AppError.notFound('This inquiry no longer exists');
  return inquiry;
}

export async function setInquiryStatus(
  id: string,
  status: InquiryStatus,
): Promise<InquiryAdminDetail> {
  const inquiry = await requireInquiry(id);
  inquiry.status = status;
  await inquiry.save();
  return getInquiry(id);
}

export async function addInquiryNote(
  id: string,
  body: string,
  authorId: string,
): Promise<InquiryAdminDetail> {
  const inquiry = await requireInquiry(id);
  inquiry.notes.push({ body, author: new Types.ObjectId(authorId), createdAt: new Date() });
  await inquiry.save();
  return getInquiry(id);
}

export async function deleteInquiry(id: string): Promise<void> {
  const inquiry = await requireInquiry(id);
  await inquiry.deleteOne();
}

export type { InquiryAdminListItem };
