import type { MediaSummary } from '../media/media.types';
import { pickLocalized, type Locale } from '../../common/utils/localization';
import type { HomepageSection, PageContentDocument, SectionKey } from './page.model';
import type { PublishStatus } from '../projects/project.model';

export interface PublicSection {
  key: SectionKey;
  order: number;
  title: string | null;
  subtitle: string | null;
  body: string | null;
  backgroundImage: MediaSummary | null;
  images: MediaSummary[];
  videoUrl: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  items: Array<{
    title: string | null;
    description: string | null;
    icon: MediaSummary | null;
    order: number;
  }>;
  statistics: Array<{ label: string | null; value: string; order: number }>;
}

export function toPublicSection(
  section: HomepageSection,
  locale: Locale,
  images: Map<string, MediaSummary>,
): PublicSection {
  const image = (id: unknown): MediaSummary | null =>
    id ? images.get(String(id)) ?? null : null;

  return {
    key: section.key,
    order: section.order,
    title: pickLocalized(section.title ?? null, locale),
    subtitle: pickLocalized(section.subtitle ?? null, locale),
    body: pickLocalized(section.body ?? null, locale),
    backgroundImage: image(section.backgroundImage),
    images: section.images
      .map((id) => images.get(id.toString()))
      .filter((item): item is MediaSummary => Boolean(item)),
    videoUrl: section.videoUrl,
    ctaLabel: pickLocalized(section.ctaLabel ?? null, locale),
    ctaUrl: section.ctaUrl,
    items: [...section.items]
      .sort((a, b) => a.order - b.order)
      .map((item) => ({
        title: pickLocalized(item.title, locale),
        description: pickLocalized(item.description, locale),
        icon: image(item.icon),
        order: item.order,
      })),
    // Statistics keep their own visibility so one number can be hidden alone.
    statistics: [...section.statistics]
      .filter((statistic) => statistic.isVisible)
      .sort((a, b) => a.order - b.order)
      .map((statistic) => ({
        label: pickLocalized(statistic.label, locale),
        value: statistic.value,
        order: statistic.order,
      })),
  };
}

export interface AdminSection {
  key: SectionKey;
  isVisible: boolean;
  order: number;
  title: { ar: string; en: string } | null;
  subtitle: { ar: string; en: string } | null;
  body: { ar: string; en: string } | null;
  backgroundImageId: string | null;
  imageIds: string[];
  videoUrl: string | null;
  ctaLabel: { ar: string; en: string } | null;
  ctaUrl: string | null;
  items: Array<{
    title: { ar: string; en: string };
    description: { ar: string; en: string };
    iconId: string | null;
    order: number;
  }>;
  statistics: Array<{
    label: { ar: string; en: string };
    value: string;
    order: number;
    isVisible: boolean;
  }>;
}

export interface AdminPage {
  key: 'home' | 'about';
  status: PublishStatus;
  sections: AdminSection[];
  introduction: { ar: string; en: string } | null;
  story: { ar: string; en: string } | null;
  mission: { ar: string; en: string } | null;
  vision: { ar: string; en: string } | null;
  values: Array<{ title: { ar: string; en: string }; description: { ar: string; en: string }; order: number }>;
  strengths: Array<{ title: { ar: string; en: string }; description: { ar: string; en: string }; order: number }>;
  teamMembers: Array<{
    name: { ar: string; en: string };
    role: { ar: string; en: string };
    photoId: string | null;
    order: number;
    isVisible: boolean;
  }>;
  seo: {
    title: { ar: string; en: string } | null;
    description: { ar: string; en: string } | null;
    ogImageId: string | null;
  } | null;
  updatedAt: string | null;
}

const pair = (value?: { ar?: string; en?: string } | null) =>
  value ? { ar: value.ar ?? '', en: value.en ?? '' } : null;

export function toAdminPage(page: PageContentDocument): AdminPage {
  return {
    key: page.key,
    status: page.status,
    sections: [...page.sections]
      .sort((a, b) => a.order - b.order)
      .map((section) => ({
        key: section.key,
        isVisible: section.isVisible,
        order: section.order,
        title: pair(section.title),
        subtitle: pair(section.subtitle),
        body: pair(section.body),
        backgroundImageId: section.backgroundImage ? section.backgroundImage.toString() : null,
        imageIds: section.images.map((id) => id.toString()),
        videoUrl: section.videoUrl,
        ctaLabel: pair(section.ctaLabel),
        ctaUrl: section.ctaUrl,
        items: section.items.map((item) => ({
          title: { ar: item.title.ar, en: item.title.en },
          description: { ar: item.description.ar, en: item.description.en },
          iconId: item.icon ? item.icon.toString() : null,
          order: item.order,
        })),
        statistics: section.statistics.map((statistic) => ({
          label: { ar: statistic.label.ar, en: statistic.label.en },
          value: statistic.value,
          order: statistic.order,
          isVisible: statistic.isVisible,
        })),
      })),
    introduction: pair(page.introduction),
    story: pair(page.story),
    mission: pair(page.mission),
    vision: pair(page.vision),
    values: page.values.map((item) => ({
      title: { ar: item.title.ar, en: item.title.en },
      description: { ar: item.description.ar, en: item.description.en },
      order: item.order,
    })),
    strengths: page.strengths.map((item) => ({
      title: { ar: item.title.ar, en: item.title.en },
      description: { ar: item.description.ar, en: item.description.en },
      order: item.order,
    })),
    teamMembers: page.teamMembers.map((member) => ({
      name: { ar: member.name.ar, en: member.name.en },
      role: { ar: member.role.ar, en: member.role.en },
      photoId: member.photo ? member.photo.toString() : null,
      order: member.order,
      isVisible: member.isVisible,
    })),
    seo: page.seo
      ? {
          title: pair(page.seo.title),
          description: pair(page.seo.description),
          ogImageId: page.seo.ogImage ? page.seo.ogImage.toString() : null,
        }
      : null,
    updatedAt: page.updatedAt ? page.updatedAt.toISOString() : null,
  };
}
