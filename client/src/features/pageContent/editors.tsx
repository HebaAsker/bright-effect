import { useState } from 'react';
import { useFieldArray, type FieldErrors, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Field } from '../../components/ui/field';
import { LocalizedField } from '../../components/shared/localized-field';
import { ImageField, GalleryField } from '../../components/shared/image-field';
import type { PageFormValues } from './schemas';
import type { SectionKey } from './api';
import { cn } from '../../lib/cn';

function sectionError(errors: FieldErrors<PageFormValues>, index: number) {
  return errors.sections?.[index];
}

/** One homepage section: its copy, media, list items and statistics. */
export function SectionEditor({
  form,
  errors,
  index,
  sectionKey,
  order,
  isVisible,
  canMoveUp,
  canMoveDown,
  onMove,
  onToggleVisibility,
}: {
  form: UseFormReturn<PageFormValues>;
  errors: FieldErrors<PageFormValues>;
  index: number;
  sectionKey: SectionKey;
  order: number;
  isVisible: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMove: (direction: -1 | 1) => void;
  onToggleVisibility: (visible: boolean) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const control = form.control;

  const items = useFieldArray({ control, name: `sections.${index}.items` });
  const statistics = useFieldArray({ control, name: `sections.${index}.statistics` });

  return (
    <div className="rounded-md border border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="flex items-center gap-2 text-sm font-medium text-slate-900"
          aria-expanded={open}
        >
          {open ? (
            <ChevronUp aria-hidden className="size-4 text-slate-400" />
          ) : (
            <ChevronDown aria-hidden className="size-4 text-slate-400" />
          )}
          {t(`content.sections.${sectionKey}`)}
          <span className="text-[11px] font-normal text-slate-400" dir="ltr">
            {sectionKey}
          </span>
        </button>

        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            disabled={!canMoveUp}
            onClick={() => onMove(-1)}
            title={t('common.moveUp')}
          >
            <ChevronUp aria-hidden className="size-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={!canMoveDown}
            onClick={() => onMove(1)}
            title={t('common.moveDown')}
          >
            <ChevronDown aria-hidden className="size-3.5" />
          </Button>
          <label
            className={cn(
              'flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-xs',
              isVisible ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500',
            )}
          >
            <input
              type="checkbox"
              className="size-3.5 accent-emerald-600"
              checked={isVisible}
              onChange={(event) => onToggleVisibility(event.target.checked)}
            />
            {isVisible ? t('content.visible') : t('content.hidden')}
          </label>
          <span className="ms-1 text-[11px] text-slate-400">#{order}</span>
        </div>
      </div>

      {open ? (
        <div className="space-y-4 border-t border-slate-200 p-3">
          <div className="grid gap-4 sm:grid-cols-2">
            <LocalizedField
              control={control}
              name={`sections.${index}.title`}
              label={t('content.fields.title')}
              maxLength={200}
            />
            <LocalizedField
              control={control}
              name={`sections.${index}.subtitle`}
              label={t('content.fields.subtitle')}
              maxLength={4000}
            />
            <LocalizedField
              control={control}
              name={`sections.${index}.body`}
              label={t('content.fields.body')}
              multiline
              rows={4}
              maxLength={4000}
            />
            <LocalizedField
              control={control}
              name={`sections.${index}.ctaLabel`}
              label={t('content.fields.ctaLabel')}
              maxLength={200}
            />
            <Field
              label={t('content.fields.ctaUrl')}
              htmlFor={`ctaUrl-${index}`}
              error={sectionError(errors, index)?.ctaUrl?.message}
              hint={t('content.fields.ctaUrlHint')}
            >
              <Input id={`ctaUrl-${index}`} dir="ltr" placeholder="/contact" {...control.register(`sections.${index}.ctaUrl`)} />
            </Field>
            <Field
              label={t('content.fields.videoUrl')}
              htmlFor={`videoUrl-${index}`}
              error={sectionError(errors, index)?.videoUrl?.message}
            >
              <Input id={`videoUrl-${index}`} dir="ltr" placeholder="https://" {...control.register(`sections.${index}.videoUrl`)} />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <ImageField
              label={t('content.fields.backgroundImage')}
              value={form.watch(`sections.${index}.backgroundImageId`)}
              onChange={(value) =>
                form.setValue(`sections.${index}.backgroundImageId`, value, { shouldDirty: true })
              }
            />
            <GalleryField
              label={t('content.fields.images')}
              value={form.watch(`sections.${index}.imageIds`)}
              onChange={(ids) =>
                form.setValue(`sections.${index}.imageIds`, ids, { shouldDirty: true })
              }
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-medium text-slate-800">{t('content.fields.items')}</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => items.append({ title: { ar: '', en: '' }, description: { ar: '', en: '' }, iconId: null, order: items.fields.length })}
              >
                <Plus aria-hidden className="size-3.5" />
                {t('common.add')}
              </Button>
            </div>

            {items.fields.length === 0 ? (
              <p className="text-xs text-slate-500">{t('content.noItems')}</p>
            ) : (
              <ul className="space-y-2">
                {items.fields.map((field, itemIndex) => (
                  <li key={field.id} className="rounded-md border border-slate-200 p-2.5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <LocalizedField
                        control={control}
                        name={`sections.${index}.items.${itemIndex}.title`}
                        label={t('content.fields.itemTitle')}
                        required
                        maxLength={200}
                      />
                      <LocalizedField
                        control={control}
                        name={`sections.${index}.items.${itemIndex}.description`}
                        label={t('content.fields.itemDescription')}
                        required
                        multiline
                        rows={2}
                        maxLength={4000}
                      />
                    </div>
                    <div className="mt-2 flex items-end justify-between gap-2">
                      <div className="flex items-end gap-2">
                        <ImageField
                          label={t('content.fields.itemIcon')}
                          value={form.watch(`sections.${index}.items.${itemIndex}.iconId`)}
                          onChange={(value) =>
                            form.setValue(`sections.${index}.items.${itemIndex}.iconId`, value, {
                              shouldDirty: true,
                            })
                          }
                        />
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => items.remove(itemIndex)}>
                        <Trash2 aria-hidden className="size-3.5 text-red-600" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-medium text-slate-800">{t('content.fields.statistics')}</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  statistics.append({
                    label: { ar: '', en: '' },
                    value: '',
                    order: statistics.fields.length,
                    isVisible: true,
                  })
                }
              >
                <Plus aria-hidden className="size-3.5" />
                {t('common.add')}
              </Button>
            </div>

            {statistics.fields.length === 0 ? (
              <p className="text-xs text-slate-500">{t('content.noStatistics')}</p>
            ) : (
              <ul className="space-y-2">
                {statistics.fields.map((field, statisticIndex) => (
                  <li
                    key={field.id}
                    className="grid gap-3 rounded-md border border-slate-200 p-2.5 sm:grid-cols-[1fr_8rem_auto]"
                  >
                    <LocalizedField
                      control={control}
                      name={`sections.${index}.statistics.${statisticIndex}.label`}
                      label={t('content.fields.statisticLabel')}
                      required
                      maxLength={200}
                    />
                    <Field
                      label={t('content.fields.statisticValue')}
                      htmlFor={`stat-${index}-${statisticIndex}`}
                      required
                    >
                      <Input
                        id={`stat-${index}-${statisticIndex}`}
                        dir="ltr"
                        {...control.register(`sections.${index}.statistics.${statisticIndex}.value`)}
                      />
                    </Field>
                    <div className="flex items-end gap-1 pb-1">
                      <label className="flex items-center gap-1.5 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          className="size-4 accent-slate-900"
                          {...control.register(`sections.${index}.statistics.${statisticIndex}.isVisible`)}
                        />
                        {t('content.visible')}
                      </label>
                      <Button size="sm" variant="ghost" onClick={() => statistics.remove(statisticIndex)}>
                        <Trash2 aria-hidden className="size-3.5 text-red-600" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** The about page's values and strengths share one shape. */
export function ValueListEditor({
  form,
  name,
  label,
}: {
  form: UseFormReturn<PageFormValues>;
  name: 'values' | 'strengths';
  label: string;
}) {
  const { t } = useTranslation();
  const control = form.control;
  const list = useFieldArray({ control, name });

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-medium text-slate-800">{label}</p>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            list.append({
              title: { ar: '', en: '' },
              description: { ar: '', en: '' },
              order: list.fields.length,
            })
          }
        >
          <Plus aria-hidden className="size-3.5" />
          {t('common.add')}
        </Button>
      </div>

      {list.fields.length === 0 ? (
        <p className="text-xs text-slate-500">{t('content.emptyList')}</p>
      ) : (
        <ul className="space-y-2">
          {list.fields.map((field, index) => (
            <li key={field.id} className="rounded-md border border-slate-200 p-2.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <LocalizedField
                  control={control}
                  name={`${name}.${index}.title`}
                  label={t('content.fields.title')}
                  required
                  maxLength={200}
                />
                <LocalizedField
                  control={control}
                  name={`${name}.${index}.description`}
                  label={t('content.fields.description')}
                  required
                  multiline
                  rows={2}
                  maxLength={4000}
                />
              </div>
              <div className="mt-2 flex justify-end">
                <Button size="sm" variant="ghost" onClick={() => list.remove(index)}>
                  <Trash2 aria-hidden className="size-3.5 text-red-600" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function TeamEditor({ form }: { form: UseFormReturn<PageFormValues> }) {
  const { t } = useTranslation();
  const control = form.control;
  const list = useFieldArray({ control, name: 'teamMembers' });

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-medium text-slate-800">{t('content.team')}</p>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            list.append({
              name: { ar: '', en: '' },
              role: { ar: '', en: '' },
              photoId: null,
              order: list.fields.length,
              isVisible: true,
            })
          }
        >
          <Plus aria-hidden className="size-3.5" />
          {t('common.add')}
        </Button>
      </div>

      {list.fields.length === 0 ? (
        <p className="text-xs text-slate-500">{t('content.emptyList')}</p>
      ) : (
        <ul className="space-y-2">
          {list.fields.map((field, index) => (
            <li
              key={field.id}
              className="grid gap-3 rounded-md border border-slate-200 p-2.5 sm:grid-cols-[1fr_1fr_auto]"
            >
              <LocalizedField
                control={control}
                name={`teamMembers.${index}.name`}
                label={t('content.fields.memberName')}
                required
                maxLength={200}
              />
              <LocalizedField
                control={control}
                name={`teamMembers.${index}.role`}
                label={t('content.fields.memberRole')}
                required
                maxLength={200}
              />
              <div className="flex items-end gap-1 pb-1">
                <label className="flex items-center gap-1.5 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    className="size-4 accent-slate-900"
                    {...control.register(`teamMembers.${index}.isVisible`)}
                  />
                  {t('content.visible')}
                </label>
                <Button size="sm" variant="ghost" onClick={() => list.remove(index)}>
                  <Trash2 aria-hidden className="size-3.5 text-red-600" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
