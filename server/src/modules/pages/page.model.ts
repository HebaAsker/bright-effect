import { Schema, model, type Document, type Types } from 'mongoose';
import {
  localizedStringSchema,
  localizedTextSchema,
  optionalLocalizedStringSchema,
  optionalLocalizedTextSchema,
  seoSchema,
  type LocalizedValue,
} from '../../common/db/localizedSchemas';
import type { PublishStatus } from '../projects/project.model';

export const sectionKeys = [
  'hero',
  'aboutPreview',
  'servicesOverview',
  'featuredProjects',
  'whyChooseUs',
  'statistics',
  'workProcess',
  'testimonials',
  'clients',
  'contactCta',
] as const;

export type SectionKey = (typeof sectionKeys)[number];
export type PageKey = 'home' | 'about';

export interface Statistic {
  label: { ar: string; en: string };
  value: string;
  order: number;
  isVisible: boolean;
}

export interface WorkProcessStep {
  title: { ar: string; en: string };
  description: { ar: string; en: string };
  icon: Types.ObjectId | null;
  order: number;
}

export interface HomepageSection {
  key: SectionKey;
  isVisible: boolean;
  order: number;
  title?: LocalizedValue;
  subtitle?: LocalizedValue;
  body?: LocalizedValue;
  backgroundImage: Types.ObjectId | null;
  images: Types.ObjectId[];
  videoUrl: string | null;
  ctaLabel?: LocalizedValue;
  ctaUrl: string | null;
  items: WorkProcessStep[];
  statistics: Statistic[];
}

export interface ValueItem {
  title: { ar: string; en: string };
  description: { ar: string; en: string };
  order: number;
}

export interface TeamMember {
  name: { ar: string; en: string };
  role: { ar: string; en: string };
  photo: Types.ObjectId | null;
  order: number;
  isVisible: boolean;
}

export interface PageContentDocument extends Document<Types.ObjectId> {
  key: PageKey;
  status: PublishStatus;
  sections: HomepageSection[];
  introduction?: LocalizedValue;
  story?: LocalizedValue;
  mission?: LocalizedValue;
  vision?: LocalizedValue;
  values: ValueItem[];
  strengths: ValueItem[];
  teamMembers: TeamMember[];
  seo?: {
    title?: LocalizedValue;
    description?: LocalizedValue;
    ogImage?: Types.ObjectId | null;
  };
  createdAt: Date;
  updatedAt: Date;
}

const statisticSchema = new Schema<Statistic>(
  {
    label: { type: localizedStringSchema, required: true },
    // A string, not a number: "12+" and "2019" are both valid values.
    value: { type: String, required: true, trim: true, maxlength: 20 },
    order: { type: Number, default: 0 },
    isVisible: { type: Boolean, default: true },
  },
  { _id: true },
);

const workProcessStepSchema = new Schema<WorkProcessStep>(
  {
    title: { type: localizedStringSchema, required: true },
    description: { type: localizedTextSchema, required: true },
    icon: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
    order: { type: Number, default: 0 },
  },
  { _id: true },
);

const sectionSchema = new Schema<HomepageSection>(
  {
    key: { type: String, enum: sectionKeys, required: true },
    isVisible: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    title: { type: optionalLocalizedStringSchema, default: undefined },
    subtitle: { type: optionalLocalizedTextSchema, default: undefined },
    body: { type: optionalLocalizedTextSchema, default: undefined },
    backgroundImage: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
    images: [{ type: Schema.Types.ObjectId, ref: 'Media' }],
    videoUrl: { type: String, default: null, trim: true },
    ctaLabel: { type: optionalLocalizedStringSchema, default: undefined },
    ctaUrl: { type: String, default: null, trim: true },
    items: { type: [workProcessStepSchema], default: [] },
    statistics: { type: [statisticSchema], default: [] },
  },
  { _id: true },
);

const valueItemSchema = new Schema<ValueItem>(
  {
    title: { type: localizedStringSchema, required: true },
    description: { type: localizedTextSchema, required: true },
    order: { type: Number, default: 0 },
  },
  { _id: true },
);

const teamMemberSchema = new Schema<TeamMember>(
  {
    name: { type: localizedStringSchema, required: true },
    role: { type: localizedStringSchema, required: true },
    photo: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
    order: { type: Number, default: 0 },
    isVisible: { type: Boolean, default: true },
  },
  { _id: true },
);

const pageContentSchema = new Schema<PageContentDocument>(
  {
    key: { type: String, enum: ['home', 'about'], required: true },
    status: { type: String, enum: ['draft', 'published'], default: 'draft', required: true },
    sections: { type: [sectionSchema], default: [] },
    introduction: { type: optionalLocalizedTextSchema, default: undefined },
    story: { type: optionalLocalizedTextSchema, default: undefined },
    mission: { type: optionalLocalizedTextSchema, default: undefined },
    vision: { type: optionalLocalizedTextSchema, default: undefined },
    values: { type: [valueItemSchema], default: [] },
    strengths: { type: [valueItemSchema], default: [] },
    teamMembers: { type: [teamMemberSchema], default: [] },
    seo: { type: seoSchema, default: undefined },
  },
  { timestamps: true, collection: 'page_content' },
);

pageContentSchema.index({ key: 1 }, { unique: true });

export const PageContent = model<PageContentDocument>('PageContent', pageContentSchema);

/**
 * The section list every page starts with. Only the structure is created here;
 * every text field starts empty and every section starts hidden, so nothing is
 * published that the business did not write.
 */
export function defaultSections(): Array<Partial<HomepageSection> & { key: SectionKey }> {
  return sectionKeys.map((key, index) => ({
    key,
    isVisible: false,
    order: index,
    backgroundImage: null,
    images: [],
    videoUrl: null,
    ctaUrl: null,
    items: [],
    statistics: [],
  }));
}
