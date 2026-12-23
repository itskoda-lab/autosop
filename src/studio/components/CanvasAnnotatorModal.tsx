import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Crop,
  Grid2x2,
  Maximize2,
  RotateCcw,
  Square,
  Target,
  Trash2,
  Undo2,
  X,
  ZoomIn,
} from 'lucide-react';
import type {
  AnnotationTool,
  CropRegion,
  Locale,
  StepAnnotation,
  StepRecord,
} from '../../types';
import { getShortcutPrefix, t } from '../../core/i18n';
import {
  clampCropRegion,
  computeSmartZoomCrop,
  drawAnnotationsOnContext,
  drawClickMarkerOnContext,
  isValidCrop,
} from '../../core/capture/imageUtils';

type EditorTool = AnnotationTool | 'crop' | 'marker';

const COLORS = ['#ef4444', '#f59e0b', '#4f46e5', '#10b981'];

interface CanvasAnnotatorModalProps {
  step: StepRecord;
  stepNumber: number;
  locale: Locale;
  initialTool?: EditorTool;
  onSave: (patch: {
    annotations: StepAnnotation[];
    crop: CropRegion | null;
    clickX: number | null;
    clickY: number | null;
    showClickMarker: boolean;
  }) => void;
  onClose: () => void;
}

function genId(): string {
  return `ann_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function CanvasAnnotatorModal({
  step,
  stepNumber,
  locale,
  initialTool = 'blackout',
  onSave,
  onClose,
}: CanvasAnnotatorModalProps) {
  const [tool, setTool] = useState<EditorTool>(initialTool);
  const [color, setColor] = useState<string>('#ef4444');
  const [annotations, setAnnotations] = useState<StepAnnotation[]>(() =>
    step.annotations ? [...step.annotations] : [],
  );
  const [crop, setCrop] = useState<CropRegion | null>(() =>
    isValidCrop(step.crop) ? { ...step.crop } : null,
  );
  const [clickX, setClickX] = useState<number | null>(step.clickX);
  const [clickY, setClickY] = useState<number | null>(step.clickY);
  const [showClickMarker, setShowClickMarker] = useState<boolean>(step.showClickMarker);
  const [draftAnn, setDraftAnn] = useState<StepAnnotation | null>(null);
  const [draftCrop, setDraftCrop] = useState<CropRegion | null>(null);
  const [imgSize, setImgSize] = useState<{ width: number; height: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  // 加载原始截图至离屏画布
  useEffect(() => {
    const objectUrl = URL.createObjectURL(step.screenshotBlob);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || step.width || 1280;
      const h = img.naturalHeight || step.height || 720;
      const src = document.createElement('canvas');
      src.width = w;
      src.height = h;
      const sctx = src.getContext('2d');
      sctx?.drawImage(img, 0, 0, w, h);
      sourceCanvasRef.current = src;
      setImgSize({ width: w, height: h });
    };
    img.src = objectUrl;
    return () => {
      URL.revokeObjectURL(objectUrl);
      sourceCanvasRef.current = null;
    };
  }, [step.screenshotBlob, step.width, step.height]);

  // 重绘预览画布
  useEffect(() => {
    const canvas = canvasRef.current;
    const src = sourceCanvasRef.current;
    if (!canvas || !src || !imgSize) return;
    canvas.width = imgSize.width;
    canvas.height = imgSize.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, imgSize.width, imgSize.height);
    ctx.drawImage(src, 0, 0);

    const list = draftAnn ? [...annotations, draftAnn] : annotations;
    drawAnnotationsOnContext(ctx, src, imgSize.width, imgSize.height, list);

    if (showClickMarker && clickX !== null && clickY !== null) {
      drawClickMarkerOnContext(
        ctx,
        clickX,
        clickY,
        imgSize.width,
        imgSize.height,
        stepNumber,
      );
    }

    const activeCrop = draftCrop ?? crop;
    if (isValidCrop(activeCrop)) {
      const c = clampCropRegion(activeCrop);
      const x = c.x * imgSize.width;
      const y = c.y * imgSize.height;
      const w = c.width * imgSize.width;
      const h = c.height * imgSize.height;

      // 遮暗裁剪区域外部
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
      ctx.fillRect(0, 0, imgSize.width, y);
      ctx.fillRect(0, y + h, imgSize.width, imgSize.height - (y + h));
      ctx.fillRect(0, y, x, h);
      ctx.fillRect(x + w, y, imgSize.width - (x + w), h);

      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = Math.max(2, imgSize.width / 420);
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
    }
  }, [annotations, crop, draftAnn, draftCrop, imgSize, clickX, clickY, showClickMarker, stepNumber]);

  const handleUndo = useCallback(() => {
    setAnnotations((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, onClose]);

  function getNormalizedPoint(e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    return { x, y };
  }

  function buildDraft(
    start: { x: number; y: number },
    end: { x: number; y: number },
  ): void {
    if (tool === 'marker') return;
    if (tool === 'crop') {
      setDraftCrop({
        x: Math.min(start.x, end.x),
        y: Math.min(start.y, end.y),
        width: Math.abs(end.x - start.x),
        height: Math.abs(end.y - start.y),
      });
      return;
    }
    if (tool === 'arrow') {
      setDraftAnn({
        id: genId(),
        type: 'arrow',
        x1: start.x,
        y1: start.y,
        x2: end.x,
        y2: end.y,
        color,
      });
      return;
    }
    setDraftAnn({
      id: genId(),
      type: tool,
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      width: Math.abs(end.x - start.x),
      height: Math.abs(end.y - start.y),
      color: tool === 'highlight' ? color : undefined,
    });
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (e.button !== 0) return;
    const pt = getNormalizedPoint(e);
    if (tool === 'marker') {
      setClickX(pt.x);
      setClickY(pt.y);
      setShowClickMarker(true);
      dragStartRef.current = pt;
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    dragStartRef.current = pt;
    e.currentTarget.setPointerCapture(e.pointerId);
    buildDraft(pt, pt);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!dragStartRef.current) return;
    const pt = getNormalizedPoint(e);
    if (tool === 'marker') {
      setClickX(pt.x);
      setClickY(pt.y);
      setShowClickMarker(true);
      return;
    }
    buildDraft(dragStartRef.current, pt);
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!dragStartRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragStartRef.current = null;

    if (tool === 'marker') {
      return;
    }

    if (tool === 'crop') {
      if (draftCrop && draftCrop.width > 0.05 && draftCrop.height > 0.05) {
        setCrop(clampCropRegion(draftCrop));
      }
      setDraftCrop(null);
      return;
    }

    if (draftAnn) {
      const largeEnough =
        draftAnn.type === 'arrow'
          ? Math.hypot(draftAnn.x2 - draftAnn.x1, draftAnn.y2 - draftAnn.y1) > 0.015
          : draftAnn.width > 0.01 && draftAnn.height > 0.01;
      if (largeEnough) {
        setAnnotations((prev) => [...prev, draftAnn]);
      }
      setDraftAnn(null);
    }
  }

  const hasClickPos = clickX !== null && clickY !== null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[94vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部工具栏 */}
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-800 mr-1.5">
              {t(locale, 'annotator.title', { num: stepNumber })}
            </span>

            <div className="inline-flex items-center rounded-lg bg-white border border-slate-200 p-0.5 gap-0.5">
              {(
                [
                  { id: 'blackout', label: t(locale, 'annotator.blackout'), Icon: Square },
                  { id: 'mosaic', label: t(locale, 'annotator.mosaic'), Icon: Grid2x2 },
                  { id: 'highlight', label: t(locale, 'annotator.highlight'), Icon: Maximize2 },
                  { id: 'arrow', label: t(locale, 'annotator.arrow'), Icon: ArrowUpRight },
                  { id: 'marker', label: t(locale, 'annotator.marker'), Icon: Target },
                  { id: 'crop', label: t(locale, 'annotator.crop'), Icon: Crop },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTool(id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition ${
                    tool === id
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {(tool === 'highlight' || tool === 'arrow') && (
              <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    title={t(locale, 'annotator.colorTitle', { color: c })}
                    className={`w-4.5 h-4.5 rounded-full cursor-pointer transition ${
                      color === c ? 'ring-2 ring-offset-1 ring-slate-700 scale-110' : 'opacity-80'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            )}

            {hasClickPos && (
              <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => setCrop(computeSmartZoomCrop(clickX!, clickY!, 1.5))}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5 text-indigo-600" />
                  {t(locale, 'annotator.zoom15')}
                </button>
                <button
                  type="button"
                  onClick={() => setCrop(computeSmartZoomCrop(clickX!, clickY!, 2))}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5 text-indigo-600" />
                  {t(locale, 'annotator.zoom20')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClickX(null);
                    setClickY(null);
                    setShowClickMarker(false);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  {t(locale, 'annotator.clearMarker')}
                </button>
              </div>
            )}

            {crop && (
              <button
                type="button"
                onClick={() => setCrop(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs text-slate-600 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t(locale, 'annotator.resetCrop')}
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={annotations.length === 0}
              onClick={handleUndo}
              title={t(locale, 'annotator.undoTitle', { mod: getShortcutPrefix() })}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs text-slate-700 cursor-pointer disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" />
              {t(locale, 'annotator.undo')}
            </button>
            <button
              type="button"
              disabled={annotations.length === 0}
              onClick={() => setAnnotations([])}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 text-xs text-slate-600 cursor-pointer disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t(locale, 'annotator.clearAll')}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 画布编辑区 */}
        <div className="flex-1 overflow-auto bg-slate-200/70 p-4 flex items-center justify-center min-h-[320px]">
          {imgSize ? (
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="max-w-full max-h-[68vh] w-auto h-auto rounded-lg shadow-lg border border-slate-300 bg-white cursor-crosshair touch-none select-none"
            />
          ) : (
            <div className="text-xs text-slate-500">{t(locale, 'annotator.loading')}</div>
          )}
        </div>

        {/* 底部说明与保存 */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-slate-500">
            {t(locale, 'annotator.hint', { count: annotations.length })}
            {crop ? t(locale, 'annotator.hintCropped') : ''}
            {t(locale, 'annotator.hintEnd')}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              {t(locale, 'common.cancel')}
            </button>
            <button
              type="button"
              onClick={() =>
                onSave({ annotations, crop, clickX, clickY, showClickMarker })
              }
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white shadow-xs cursor-pointer"
            >
              {t(locale, 'common.save')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
