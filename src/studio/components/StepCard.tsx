import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  ImagePlus,
  PencilRuler,
  ShieldCheck,
  Target,
  Trash2,
} from 'lucide-react';
import type { DisplayOptions, Locale, StepRecord } from '../../types';
import { localizeAutoStepTitle, t } from '../../core/i18n';
import { isValidCrop, renderStepImage } from '../../core/capture/imageUtils';

interface StepCardProps {
  step: StepRecord;
  index: number;
  total: number;
  displayOptions: DisplayOptions;
  locale: Locale;
  isDragOver: boolean;
  onUpdate: (
    stepId: string,
    patch: Partial<
      Pick<
        StepRecord,
        'title' | 'description' | 'showClickMarker' | 'clickX' | 'clickY' | 'annotations' | 'crop'
      >
    >,
  ) => void;
  onOpenAnnotator: (stepId: string, initialTool?: 'blackout' | 'marker') => void;
  onMarkerPlaced?: (stepNumber: number) => void;
  onInsertBelow: (afterIndex: number) => void;
  onDelete: (stepId: string) => void;
  onMove: (fromIndex: number, toIndex: number) => void;
  onDragStart: (index: number) => void;
  onDragOver: (index: number) => void;
  onDrop: (index: number) => void;
  onDragEnd: () => void;
}

export function StepCard({
  step,
  index,
  total,
  displayOptions,
  locale,
  isDragOver,
  onUpdate,
  onOpenAnnotator,
  onMarkerPlaced,
  onInsertBelow,
  onDelete,
  onMove,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: StepCardProps) {
  const displayTitle = localizeAutoStepTitle(step.title, locale);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [localTitle, setLocalTitle] = useState(displayTitle);
  const [localDesc, setLocalDesc] = useState(step.description);
  const [pickingMarker, setPickingMarker] = useState(false);

  useEffect(() => {
    if (!pickingMarker) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPickingMarker(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pickingMarker]);

  useEffect(() => {
    setLocalTitle(localizeAutoStepTitle(step.title, locale));
  }, [step.title, locale]);

  useEffect(() => {
    setLocalDesc(step.description);
  }, [step.description]);

  const annotationCount = step.annotations?.length ?? 0;
  const hasCrop = isValidCrop(step.crop);
  const useFlattenedPreview = annotationCount > 0 || hasCrop;

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    if (!useFlattenedPreview) {
      objectUrl = URL.createObjectURL(step.screenshotBlob);
      setImageUrl(objectUrl);
      return () => {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      };
    }

    void renderStepImage(step, index + 1)
      .then((rendered) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(rendered.blob);
        setImageUrl(objectUrl);
      })
      .catch(() => {
        if (!active) return;
        objectUrl = URL.createObjectURL(step.screenshotBlob);
        setImageUrl(objectUrl);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [step, index, useFlattenedPreview]);

  const hasClickPos = step.clickX !== null && step.clickY !== null;

  return (
    <article
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver(index);
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop(index);
      }}
      onDragEnd={onDragEnd}
      className={`bg-white rounded-2xl border transition shadow-xs ${
        isDragOver
          ? 'border-indigo-500 ring-2 ring-indigo-500/20'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* 头部编辑栏 */}
      <div className="p-4 pb-3 flex items-start gap-3">
        <div
          className="flex flex-col items-center gap-1 pt-0.5 cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-600 shrink-0"
          title={t(locale, 'card.dragTitle')}
        >
          <GripVertical className="w-4 h-4" />
        </div>

        <div className="w-8 h-8 rounded-full bg-indigo-600 text-white text-sm font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
          {index + 1}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <input
            type="text"
            value={localTitle}
            onChange={(e) => setLocalTitle(e.target.value)}
            onBlur={() => {
              const trimmed =
                localTitle.trim() || t(locale, 'step.defaultStepTitle', { num: index + 1 });
              setLocalTitle(trimmed);
              if (trimmed !== displayTitle) {
                onUpdate(step.id, { title: trimmed });
              }
            }}
            placeholder={t(locale, 'card.titlePlaceholder')}
            className="w-full text-base font-semibold text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-indigo-500 focus:bg-white rounded-lg px-2 py-1 -mx-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />

          <textarea
            value={localDesc}
            rows={localDesc ? 2 : 1}
            onChange={(e) => setLocalDesc(e.target.value)}
            onBlur={() => {
              if (localDesc !== step.description) {
                onUpdate(step.id, { description: localDesc });
              }
            }}
            placeholder={t(locale, 'card.descPlaceholder')}
            className="w-full text-xs text-slate-600 placeholder:text-slate-400 bg-slate-50/70 border border-slate-200/80 focus:border-indigo-500 focus:bg-white rounded-lg px-2.5 py-1.5 resize-y focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />

          {(displayOptions.showRedactionBadge && step.redactionCount > 0) ||
          (displayOptions.showPageUrl && step.pageUrl) ||
          annotationCount > 0 ||
          hasCrop ? (
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
              {displayOptions.showRedactionBadge && step.redactionCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                  <ShieldCheck className="w-3 h-3" />
                  {t(locale, 'card.redactedBadge', { count: step.redactionCount })}
                </span>
              )}
              {annotationCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-medium">
                  {t(locale, 'card.annotatedBadge', { count: annotationCount })}
                </span>
              )}
              {hasCrop && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                  {t(locale, 'card.croppedBadge')}
                </span>
              )}
              {displayOptions.showPageUrl && step.pageUrl && (
                <span
                  className="truncate max-w-md px-2 py-0.5 rounded-full bg-slate-100 text-slate-500"
                  title={step.pageUrl}
                >
                  {step.pageUrl}
                </span>
              )}
            </div>
          ) : null}
        </div>

        {/* 右侧操作按钮 */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onOpenAnnotator(step.id)}
            title={t(locale, 'card.annotateTitle')}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium border cursor-pointer transition ${
              useFlattenedPreview
                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <PencilRuler className="w-3.5 h-3.5" />
            {t(locale, 'card.annotateBtn')}
          </button>
          {hasClickPos ? (
            <button
              type="button"
              onClick={() => onUpdate(step.id, { showClickMarker: !step.showClickMarker })}
              title={
                step.showClickMarker
                  ? t(locale, 'card.hideMarkerTitle')
                  : t(locale, 'card.showMarkerTitle')
              }
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium border cursor-pointer transition ${
                step.showClickMarker
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              {t(locale, 'card.clickMarker')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (hasCrop) {
                  onOpenAnnotator(step.id, 'marker');
                } else {
                  setPickingMarker((v) => !v);
                }
              }}
              title={t(locale, 'card.addMarkerTitle')}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium border cursor-pointer transition ${
                pickingMarker
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              {pickingMarker ? t(locale, 'card.cancelPickMarker') : t(locale, 'card.addMarkerBtn')}
            </button>
          )}
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(index, index - 1)}
            title={t(locale, 'card.moveUp')}
            className="p-1.5 rounded-lg border border-transparent hover:border-slate-200 hover:bg-slate-50 text-slate-500 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMove(index, index + 1)}
            title={t(locale, 'card.moveDown')}
            className="p-1.5 rounded-lg border border-transparent hover:border-slate-200 hover:bg-slate-50 text-slate-500 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t(locale, 'card.deleteStepConfirm', { num: index + 1 }))) {
                onDelete(step.id);
              }
            }}
            title={t(locale, 'card.deleteStep')}
            className="p-1.5 rounded-lg border border-transparent hover:border-rose-200 hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 截图预览区 */}
      <div className="px-4 pb-3 space-y-2">
        {pickingMarker && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-800">
            <span>{t(locale, 'card.pickMarkerBanner')}</span>
            <button
              type="button"
              onClick={() => setPickingMarker(false)}
              className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer shrink-0"
            >
              {t(locale, 'card.cancelPickMarker')}
            </button>
          </div>
        )}
        <div
          className={`relative rounded-xl overflow-hidden border bg-slate-100 transition ${
            pickingMarker
              ? 'border-indigo-500 ring-2 ring-indigo-500/25 cursor-crosshair'
              : 'border-slate-200'
          }`}
        >
          {imageUrl ? (
            <>
              <img
                src={imageUrl}
                alt={t(locale, 'card.imgAlt', { num: index + 1, title: displayTitle })}
                className="block w-full h-auto select-none"
                draggable={false}
                onClick={(e) => {
                  if (!pickingMarker) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const clickX = Math.max(
                    0,
                    Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)),
                  );
                  const clickY = Math.max(
                    0,
                    Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)),
                  );
                  onUpdate(step.id, { clickX, clickY, showClickMarker: true });
                  setPickingMarker(false);
                  onMarkerPlaced?.(index + 1);
                }}
              />
              {!useFlattenedPreview && hasClickPos && step.showClickMarker && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${step.clickX! * 100}%`,
                    top: `${step.clickY! * 100}%`,
                  }}
                >
                  <div className="relative w-7 h-7 rounded-full bg-rose-500/12 border-2 border-rose-500/80 flex items-center justify-center shadow-2xs">
                    <div className="w-1.5 h-1.5 rounded-full bg-rose-500/70" />
                    <div
                      className={`absolute min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500/88 border border-white text-white text-[10px] font-bold leading-none flex items-center justify-center tabular-nums shadow-xs ${
                        step.clickY! < 0.06 ? '-bottom-2' : '-top-2'
                      } ${step.clickX! > 0.94 ? '-left-2' : '-right-2'}`}
                    >
                      {index + 1}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="h-48 flex items-center justify-center text-xs text-slate-400">
              {t(locale, 'card.loadingShot')}
            </div>
          )}
        </div>
      </div>

      {/* 卡片底部快捷插入栏 */}
      <div className="px-4 pb-3 flex justify-end">
        <button
          type="button"
          onClick={() => onInsertBelow(index)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 border border-transparent hover:border-indigo-200 cursor-pointer transition"
        >
          <ImagePlus className="w-3.5 h-3.5" />
          {t(locale, 'studio.insertBelowBtn')}
        </button>
      </div>
    </article>
  );
}
