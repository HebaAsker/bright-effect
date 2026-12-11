import type { MediaDocument } from './media.model';
import type { Locale } from '../../common/utils/localization';
import { pickLocalized } from '../../common/utils/localization';
import type { MediaAdminDto, MediaSummary } from './media.types';

export function toMediaSummary(media: MediaDocument, locale: Locale): MediaSummary {
  return {
    id: media._id.toString(),
    url: media.secureUrl,
    alt: pickLocalized(media.alt ?? null, locale),
    width: media.width,
    height: media.height,
  };
}

export function toAdminMedia(media: MediaDocument): MediaAdminDto {
  return {
    id: media._id.toString(),
    provider: media.provider,
    publicId: media.publicId,
    url: media.secureUrl,
    format: media.format,
    bytes: media.bytes,
    width: media.width,
    height: media.height,
    folder: media.folder,
    originalFilename: media.originalFilename,
    alt: media.alt ? { ar: media.alt.ar ?? '', en: media.alt.en ?? '' } : null,
    caption: media.caption ? { ar: media.caption.ar ?? '', en: media.caption.en ?? '' } : null,
    tags: media.tags,
    createdAt: media.createdAt.toISOString(),
  };
}
