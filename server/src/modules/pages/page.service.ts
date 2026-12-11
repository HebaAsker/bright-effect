import { Types } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import { sanitizeRichText } from '../../common/utils/richText';
import { isLocalizedComplete, type Locale } from '../../common/utils/localization';
import { listMediaSummaries } from '../media/media.service';
import type { MediaSummary } from '../media/media.types';
import type { PublishStatus } from '../projects/project.model';
import {
  PageContent,
  defaultSections,
  sectionKeys,
  type HomepageSection,
  type PageContentDocument,
  type PageKey,
  type SectionKey,
} from './page.model';
import { toAdminPage, toPublicSection, type AdminPage, type PublicSection } from './page.mapper';
import type { UpdatePageBody } from './page.validation';

/** A page that has never been edited still has its full section structure. */
async function loadPage(key: PageKey): Promise<PageContentDocument> {
  const existing = await PageContent.findOne({ key });
  if (existing) return existing;

  return new PageContent({
    key,
    status: 'draft',
    sections: defaultSections(),
    values: [],
    strengths: [],
    teamMembers: [],
  });
}

export async function getAdminPage(key: PageKey): Promise<AdminPage> {
  return toAdminPage(await loadPage(key));
}

export async function getPublicPage(
  key: PageKey,
  locale: Locale,
): Promise<{ key: PageKey; sections: PublicSection[]; seo: unknown }> {
  const page = await PageContent.findOne({ key, status: 'published' });
  // A draft page answers like a missing one, so staged copy stays private.
  if (!page) throw AppError.notFound('This page is not available');

  const visible = [...page.sections]
    .filter((section) => section.isVisible)
    .sort((a, b) => a.order - b.order);

  const ids = visible.flatMap((section) => [
    ...(section.backgroundImage ? [section.backgroundImage.toString()] : []),
    ...section.images.map((id) => id.toString()),
    ...section.items.map((item) => (item.icon ? item.icon.toString() : '')).filter(Boolean),
    ...(page.seo?.ogImage ? [page.seo.ogImage.toString()] : []),
  ]);

  const images = await listMediaSummaries(ids);

  return {
    key: page.key,
    sections: visible.map((section) => toPublicSection(section, locale, images)),
    seo: page.seo
      ? {
          title: page.seo.title ? page.seo.title[locale] ?? null : null,
          description: page.seo.description ? page.seo.description[locale] ?? null : null,
          ogImage: page.seo.ogImage ? images.get(page.seo.ogImage.toString()) ?? null : null,
        }
      : null,
  };
}

async function requireMedia(ids: string[]): Promise<void> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return;
  const found = await listMediaSummaries(unique);
  const missing = unique.filter((id) => !found.has(id));
  if (missing.length > 0) {
    throw AppError.validation('One or more images do not exist', {
      fieldErrors: { images: ['Choose images that were uploaded to the media library'] },
    });
  }
}

/** Publishing needs both languages in every visible section and page field. */
function assertPagePublishable(page: PageContentDocument): void {
  if (page.status !== 'published') return;

  const missing: string[] = [];
  for (const section of page.sections) {
    if (!section.isVisible) continue;
    for (const [field, value] of [
      ['title', section.title],
      ['subtitle', section.subtitle],
      ['body', section.body],
      ['ctaLabel', section.ctaLabel],
    ] as const) {
      if (value && !isLocalizedComplete(value)) missing.push(`sections.${section.key}.${field}`);
    }
  }
  for (const [field, value] of [
    ['introduction', page.introduction],
    ['story', page.story],
    ['mission', page.mission],
    ['vision', page.vision],
    ['seo.title', page.seo?.title],
    ['seo.description', page.seo?.description],
  ] as const) {
    if (value && !isLocalizedComplete(value)) missing.push(field);
  }

  if (missing.length > 0) {
    throw new AppError('VALIDATION_ERROR', 'Published content needs both Arabic and English', {
      missingTranslations: missing,
    });
  }
}

export async function updatePage(key: PageKey, input: UpdatePageBody): Promise<AdminPage> {
  const page = await loadPage(key);

  const mediaIds: string[] = [];
  for (const section of input.sections ?? []) {
    if (section.backgroundImageId) mediaIds.push(section.backgroundImageId);
    mediaIds.push(...(section.imageIds ?? []));
    mediaIds.push(...(section.items ?? []).map((item) => item.iconId ?? '').filter(Boolean));
  }
  mediaIds.push(...(input.teamMembers ?? []).map((member) => member.photoId ?? '').filter(Boolean));
  if (input.seo?.ogImageId) mediaIds.push(input.seo.ogImageId);
  await requireMedia(mediaIds);

  for (const incoming of input.sections ?? []) {
    let index = page.sections.findIndex((section) => section.key === incoming.key);
    if (index === -1) {
      page.sections.push({
        key: incoming.key,
        isVisible: false,
        order: page.sections.length,
        backgroundImage: null,
        images: [],
        videoUrl: null,
        ctaUrl: null,
        items: [],
        statistics: [],
      } as HomepageSection);
      index = page.sections.length - 1;
    }
    const target = page.sections[index] as HomepageSection;

    if (incoming.isVisible !== undefined) target.isVisible = incoming.isVisible;
    if (incoming.order !== undefined) target.order = incoming.order;
    if (incoming.title !== undefined) target.title = incoming.title;
    if (incoming.subtitle !== undefined) target.subtitle = incoming.subtitle;
    if (incoming.body !== undefined) {
      target.body = {
        ar: incoming.body.ar ? sanitizeRichText(incoming.body.ar) : incoming.body.ar,
        en: incoming.body.en ? sanitizeRichText(incoming.body.en) : incoming.body.en,
      };
    }
    if (incoming.backgroundImageId !== undefined) {
      target.backgroundImage = incoming.backgroundImageId
        ? new Types.ObjectId(incoming.backgroundImageId)
        : null;
    }
    if (incoming.imageIds !== undefined) {
      target.images = incoming.imageIds.map((id) => new Types.ObjectId(id));
    }
    if (incoming.videoUrl !== undefined) target.videoUrl = incoming.videoUrl;
    if (incoming.ctaLabel !== undefined) target.ctaLabel = incoming.ctaLabel;
    if (incoming.ctaUrl !== undefined) target.ctaUrl = incoming.ctaUrl;
    if (incoming.items !== undefined) {
      target.items = incoming.items.map((item) => ({
        title: item.title,
        description: item.description,
        icon: item.iconId ? new Types.ObjectId(item.iconId) : null,
        order: item.order,
      }));
    }
    if (incoming.statistics !== undefined) target.statistics = incoming.statistics;
  }

  if (input.introduction !== undefined) page.introduction = input.introduction;
  if (input.story !== undefined) page.story = input.story;
  if (input.mission !== undefined) page.mission = input.mission;
  if (input.vision !== undefined) page.vision = input.vision;
  if (input.values) page.values = input.values;
  if (input.strengths) page.strengths = input.strengths;
  if (input.teamMembers) {
    page.teamMembers = input.teamMembers.map((member) => ({
      name: member.name,
      role: member.role,
      photo: member.photoId ? new Types.ObjectId(member.photoId) : null,
      order: member.order,
      isVisible: member.isVisible,
    }));
  }
  if (input.seo) {
    page.seo = {
      title: input.seo.title ?? page.seo?.title,
      description: input.seo.description ?? page.seo?.description,
      ogImage:
        input.seo.ogImageId === undefined
          ? page.seo?.ogImage ?? null
          : input.seo.ogImageId
            ? new Types.ObjectId(input.seo.ogImageId)
            : null,
    };
  }

  assertPagePublishable(page);
  await page.save();
  return toAdminPage(page);
}

export async function setSectionsOrder(key: PageKey, keys: SectionKey[]): Promise<AdminPage> {
  const page = await loadPage(key);
  const unique = new Set(keys);

  if (unique.size !== keys.length || keys.length !== sectionKeys.length) {
    throw new AppError('CONFLICT', 'Send every section key exactly once', {
      expected: sectionKeys,
      received: keys,
    });
  }

  const reordered = sectionKeys.map((sectionKey) => {
    const existing = page.sections.find((section) => section.key === sectionKey);
    if (existing) {
      existing.order = keys.indexOf(sectionKey);
      return existing;
    }
    return {
      key: sectionKey,
      isVisible: false,
      order: keys.indexOf(sectionKey),
      backgroundImage: null,
      images: [],
      videoUrl: null,
      ctaUrl: null,
      items: [],
      statistics: [],
    };
  });

  page.sections = reordered as never;

  await page.save();
  return toAdminPage(page);
}

export async function setSectionVisibility(
  key: PageKey,
  sectionKey: SectionKey,
  isVisible: boolean,
): Promise<AdminPage> {
  const page = await loadPage(key);
  const section = page.sections.find((item) => item.key === sectionKey);

  if (!section) {
    throw AppError.notFound('This section does not exist on this page');
  }

  section.isVisible = isVisible;
  assertPagePublishable(page);
  await page.save();
  return toAdminPage(page);
}

export async function setPageStatus(key: PageKey, status: PublishStatus): Promise<AdminPage> {
  const page = await loadPage(key);
  page.status = status;
  assertPagePublishable(page);
  await page.save();
  return toAdminPage(page);
}

export type { MediaSummary };
