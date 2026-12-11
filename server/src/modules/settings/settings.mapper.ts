import type { MediaSummary } from '../media/media.types';
import { pickLocalized, type Locale } from '../../common/utils/localization';
import type { WebsiteSettingsDocument } from './settings.model';
import type { AdminSettings, PublicSettings } from './settings.types';

/** The click-to-chat link is built in one place so the format cannot drift. */
export function buildWhatsappUrl(number: string | null, message?: string): string | null {
  if (!number) return null;
  const digits = number.replace(/\D/g, '');
  if (!digits) return null;
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${query}`;
}

export function toPublicSettings(
  settings: WebsiteSettingsDocument,
  locale: Locale,
  images: Map<string, MediaSummary>,
): PublicSettings {
  const image = (id: unknown): MediaSummary | null =>
    id ? images.get(String(id)) ?? null : null;

  return {
    companyName: pickLocalized(settings.companyName, locale),
    logo: image(settings.logo),
    logoDark: image(settings.logoDark),
    favicon: image(settings.favicon),
    phones: [...settings.phones]
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary))
      .map((phone) => ({
        label: pickLocalized(phone.label, locale),
        number: phone.number,
        isPrimary: phone.isPrimary,
      })),
    whatsappNumber: settings.whatsappNumber,
    whatsappUrl: buildWhatsappUrl(settings.whatsappNumber),
    email: settings.email,
    address: pickLocalized(settings.address ?? null, locale),
    workingHours: pickLocalized(settings.workingHours ?? null, locale),
    mapsUrl: settings.mapsUrl,
    // Hidden links are an admin concern; the site only gets the visible ones.
    socialLinks: [...settings.socialLinks]
      .filter((link) => link.isVisible)
      .sort((a, b) => a.order - b.order)
      .map((link) => ({
        platform: link.platform,
        ...(link.label ? { label: link.label } : {}),
        url: link.url,
        order: link.order,
      })),
    seoDefaults: {
      title: pickLocalized(settings.seoDefaults?.title ?? null, locale),
      description: pickLocalized(settings.seoDefaults?.description ?? null, locale),
      ogImage: image(settings.seoDefaults?.ogImage),
    },
  };
}

export function toAdminSettings(settings: WebsiteSettingsDocument | null): AdminSettings {
  if (!settings) {
    return {
      companyName: { ar: '', en: '' },
      logoId: null,
      logoDarkId: null,
      faviconId: null,
      phones: [],
      whatsappNumber: null,
      email: null,
      address: null,
      workingHours: null,
      mapsUrl: null,
      socialLinks: [],
      seoDefaults: { title: null, description: null, ogImageId: null },
      updatedAt: null,
    };
  }

  return {
    companyName: { ar: settings.companyName.ar, en: settings.companyName.en },
    logoId: settings.logo ? settings.logo.toString() : null,
    logoDarkId: settings.logoDark ? settings.logoDark.toString() : null,
    faviconId: settings.favicon ? settings.favicon.toString() : null,
    phones: settings.phones.map((phone) => ({
      label: { ar: phone.label.ar, en: phone.label.en },
      number: phone.number,
      isPrimary: phone.isPrimary,
    })),
    whatsappNumber: settings.whatsappNumber,
    email: settings.email,
    address: settings.address
      ? { ar: settings.address.ar ?? '', en: settings.address.en ?? '' }
      : null,
    workingHours: settings.workingHours
      ? { ar: settings.workingHours.ar ?? '', en: settings.workingHours.en ?? '' }
      : null,
    mapsUrl: settings.mapsUrl,
    socialLinks: settings.socialLinks.map((link) => ({
      platform: link.platform,
      ...(link.label ? { label: link.label } : {}),
      url: link.url,
      isVisible: link.isVisible,
      order: link.order,
    })),
    seoDefaults: {
      title: settings.seoDefaults?.title
        ? { ar: settings.seoDefaults.title.ar ?? '', en: settings.seoDefaults.title.en ?? '' }
        : null,
      description: settings.seoDefaults?.description
        ? {
            ar: settings.seoDefaults.description.ar ?? '',
            en: settings.seoDefaults.description.en ?? '',
          }
        : null,
      ogImageId: settings.seoDefaults?.ogImage ? settings.seoDefaults.ogImage.toString() : null,
    },
    updatedAt: settings.updatedAt.toISOString(),
  };
}
