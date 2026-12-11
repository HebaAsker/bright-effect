import { Types } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import { listMediaSummaries } from '../media/media.service';
import type { Locale } from '../../common/utils/localization';
import { WebsiteSettings, type WebsiteSettingsDocument } from './settings.model';
import { toAdminSettings, toPublicSettings } from './settings.mapper';
import type { AdminSettings, PublicSettings } from './settings.types';
import type { UpdateSettingsBody } from './settings.validation';

export async function findSettings(): Promise<WebsiteSettingsDocument | null> {
  return WebsiteSettings.findOne({ key: 'site' });
}

/**
 * Settings are one document. Until the administrator saves them for the first
 * time nothing is stored, and the public endpoint answers with empty fields
 * instead of inventing a company name or a phone number.
 */
export async function getPublicSettings(locale: Locale): Promise<PublicSettings> {
  const settings = await findSettings();
  if (!settings) {
    return {
      companyName: null,
      logo: null,
      logoDark: null,
      favicon: null,
      phones: [],
      whatsappNumber: null,
      whatsappUrl: null,
      email: null,
      address: null,
      workingHours: null,
      mapsUrl: null,
      socialLinks: [],
      seoDefaults: { title: null, description: null, ogImage: null },
    };
  }

  const ids = [
    settings.logo?.toString(),
    settings.logoDark?.toString(),
    settings.favicon?.toString(),
    settings.seoDefaults?.ogImage?.toString(),
  ].filter((id): id is string => Boolean(id));

  return toPublicSettings(settings, locale, await listMediaSummaries(ids));
}

export async function getAdminSettings(): Promise<AdminSettings> {
  return toAdminSettings(await findSettings());
}

export async function updateSettings(input: UpdateSettingsBody): Promise<AdminSettings> {
  const existing = await findSettings();

  if (!existing && !input.companyName) {
    throw AppError.validation('The company name is required the first time settings are saved', {
      fieldErrors: { companyName: ['Enter the company name in both languages'] },
    });
  }

  const mediaFields = [
    input.logoId,
    input.logoDarkId,
    input.faviconId,
    input.seoDefaults?.ogImageId,
  ].filter((id): id is string => Boolean(id));

  if (mediaFields.length > 0) {
    const found = await listMediaSummaries(mediaFields);
    const missing = mediaFields.filter((id) => !found.has(id));
    if (missing.length > 0) {
      throw AppError.validation('One or more images do not exist', {
        fieldErrors: { logoId: ['Choose images that were uploaded to the media library'] },
      });
    }
  }

  const document = existing ?? new WebsiteSettings({ key: 'site' });

  if (input.companyName) document.companyName = input.companyName;
  if (input.logoId !== undefined) document.logo = input.logoId ? new Types.ObjectId(input.logoId) : null;
  if (input.logoDarkId !== undefined) {
    document.logoDark = input.logoDarkId ? new Types.ObjectId(input.logoDarkId) : null;
  }
  if (input.faviconId !== undefined) {
    document.favicon = input.faviconId ? new Types.ObjectId(input.faviconId) : null;
  }
  if (input.phones) document.phones = input.phones;
  if (input.whatsappNumber !== undefined) document.whatsappNumber = input.whatsappNumber;
  if (input.email !== undefined) document.email = input.email;
  if (input.address !== undefined) document.address = input.address;
  if (input.workingHours !== undefined) document.workingHours = input.workingHours;
  if (input.mapsUrl !== undefined) document.mapsUrl = input.mapsUrl;
  if (input.socialLinks) document.socialLinks = input.socialLinks;
  if (input.seoDefaults) {
    document.seoDefaults = {
      title: input.seoDefaults.title ?? document.seoDefaults?.title,
      description: input.seoDefaults.description ?? document.seoDefaults?.description,
      ogImage:
        input.seoDefaults.ogImageId === undefined
          ? document.seoDefaults?.ogImage ?? null
          : input.seoDefaults.ogImageId
            ? new Types.ObjectId(input.seoDefaults.ogImageId)
            : null,
    };
  }

  await document.save();
  return toAdminSettings(document);
}
