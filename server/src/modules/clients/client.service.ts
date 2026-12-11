import { Types } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import { findReferences } from '../../common/db/referenceRegistry';
import { buildPaginationMeta, toSkip } from '../../common/utils/pagination';
import { pickLocalized, type Locale } from '../../common/utils/localization';
import { listMediaSummaries } from '../media/media.service';
import type { MediaSummary } from '../media/media.types';
import { Client, type ClientDocument } from './client.model';
import type { CreateClientBody, UpdateClientBody } from './client.validation';

export interface ClientPublicDto {
  id: string;
  name: string | null;
  logo: MediaSummary | null;
  websiteUrl: string | null;
}

export interface ClientAdminDto {
  id: string;
  name: { ar: string; en: string };
  logoId: string;
  websiteUrl: string | null;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export function toPublicClient(
  client: ClientDocument,
  locale: Locale,
  logo: MediaSummary | null,
): ClientPublicDto {
  return {
    id: client._id.toString(),
    name: pickLocalized(client.name, locale),
    logo,
    websiteUrl: client.websiteUrl,
  };
}

export function toAdminClient(client: ClientDocument): ClientAdminDto {
  return {
    id: client._id.toString(),
    name: { ar: client.name.ar, en: client.name.en },
    logoId: client.logo.toString(),
    websiteUrl: client.websiteUrl,
    order: client.order,
    isActive: client.isActive,
    createdAt: client.createdAt.toISOString(),
    updatedAt: client.updatedAt.toISOString(),
  };
}

async function requireLogo(logoId: string): Promise<void> {
  const found = await listMediaSummaries([logoId]);
  if (found.size === 0) {
    throw AppError.validation('The selected logo does not exist', {
      fieldErrors: { logoId: ['Choose an image that was uploaded to the media library'] },
    });
  }
}

export async function listPublicClients(locale: Locale, page: number, limit: number) {
  const query = { isActive: true };
  const [total, clients] = await Promise.all([
    Client.countDocuments(query),
    Client.find(query)
      .sort({ order: 1, createdAt: 1 })
      .skip(toSkip({ page, limit }))
      .limit(limit),
  ]);

  const logos = await listMediaSummaries(clients.map((client) => client.logo.toString()));

  return {
    items: clients.map((client) =>
      toPublicClient(client, locale, logos.get(client.logo.toString()) ?? null),
    ),
    meta: buildPaginationMeta({ page, limit }, total),
  };
}

export async function listAdminClients(filters: {
  page: number;
  limit: number;
  isActive?: boolean;
}) {
  const query: Record<string, unknown> = {};
  if (filters.isActive !== undefined) query.isActive = filters.isActive;

  const [total, clients] = await Promise.all([
    Client.countDocuments(query),
    Client.find(query)
      .sort({ order: 1, createdAt: -1 })
      .skip(toSkip(filters))
      .limit(filters.limit),
  ]);

  return { items: clients.map(toAdminClient), meta: buildPaginationMeta(filters, total) };
}

export async function getClient(id: string): Promise<ClientDocument> {
  const client = await Client.findById(id);
  if (!client) throw AppError.notFound('This client no longer exists');
  return client;
}

export async function createClient(input: CreateClientBody): Promise<ClientDocument> {
  await requireLogo(input.logoId);
  return Client.create({
    name: input.name,
    logo: new Types.ObjectId(input.logoId),
    websiteUrl: input.websiteUrl ?? null,
    order: input.order,
    isActive: input.isActive,
  });
}

export async function updateClient(
  id: string,
  input: UpdateClientBody,
): Promise<ClientDocument> {
  const client = await getClient(id);
  if (input.logoId) await requireLogo(input.logoId);

  if (input.name) client.name = input.name;
  if (input.logoId) client.logo = new Types.ObjectId(input.logoId);
  if (input.websiteUrl !== undefined) client.websiteUrl = input.websiteUrl;
  if (input.order !== undefined) client.order = input.order;
  if (input.isActive !== undefined) client.isActive = input.isActive;

  await client.save();
  return client;
}

export async function setClientActive(id: string, isActive: boolean): Promise<ClientDocument> {
  const client = await getClient(id);
  client.isActive = isActive;
  await client.save();
  return client;
}

export async function reorderClients(items: Array<{ id: string; order: number }>): Promise<void> {
  const ids = items.map((item) => item.id);
  const found = await Client.countDocuments({ _id: { $in: ids } });
  if (found !== ids.length) {
    throw AppError.validation('One or more clients in the list no longer exist');
  }
  await Client.bulkWrite(
    items.map((item) => ({
      updateOne: { filter: { _id: item.id }, update: { $set: { order: item.order } } },
    })),
  );
}

export async function deleteClient(id: string): Promise<void> {
  const client = await getClient(id);
  const references = await findReferences('Client', id);
  if (references.length > 0) {
    throw new AppError(
      'CONFLICT',
      `This client is still used in ${references.length} place(s)`,
      { references },
    );
  }
  await client.deleteOne();
}
