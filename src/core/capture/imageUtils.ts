import {
  DEFAULT_LOCALE,
  type CropRegion,
  type Locale,
  type StepAnnotation,
  type StepRecord,
} from '../../types';
import { t } from '../i18n';

const FONT_STACK =
  "'Noto Sans SC', 'Source Han Sans SC', 'Inter', ui-sans-serif, system-ui, sans-serif";

export function blobToDataUrl(blob: Blob, locale: Locale = DEFAULT_LOCALE): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error(t(locale, 'err.readImage')));
    reader.readAsDataURL(blob);
  });
}

export function sanitizeFilename(name: string): string {
  const cleaned = name
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '_')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return cleaned || 'autosop-guide';
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function loadImage(url: string, locale: Locale = DEFAULT_LOCALE): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(t(locale, 'err.decodeImage')));
    img.src = url;
  });
}

export async function readImageDimensionsFromBlob(
  blob: Blob,
): Promise<{ width: number; height: number }> {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return { width: 0, height: 0 };
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImage(url);
    return { width: img.naturalWidth || 0, height: img.naturalHeight || 0 };
  } catch {
    return { width: 0, height: 0 };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function isValidCrop(crop?: CropRegion | null): crop is CropRegion {
  if (!crop) return false;
  return (
    Number.isFinite(crop.x) &&
    Number.isFinite(crop.y) &&
    Number.isFinite(crop.width) &&
    Number.isFinite(crop.height) &&
    crop.width > 0.05 &&
    crop.height > 0.05
  );
}

export function clampCropRegion(crop: CropRegion): CropRegion {
  const width = Math.max(0.05, Math.min(1, crop.width));
  const height = Math.max(0.05, Math.min(1, crop.height));
  const x = Math.max(0, Math.min(1 - width, crop.x));
  const y = Math.max(0, Math.min(1 - height, crop.y));
  return { x, y, width, height };
}

/**
 * 基于点击坐标计算 Smart Zoom 聚焦裁剪区域（1.5x 或 2x）。
 */
export function computeSmartZoomCrop(
  clickX: number,
  clickY: number,
  zoomFactor: 1.5 | 2,
): CropRegion {
  const w = 1 / zoomFactor;
  const h = 1 / zoomFactor;
  const cx = Math.max(0, Math.min(1, clickX));
  const cy = Math.max(0, Math.min(1, clickY));
  return clampCropRegion({
    x: cx - w / 2,
    y: cy - h / 2,
    width: w,
    height: h,
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(239, 68, 68, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return `rgba(239, 68, 68, ${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function drawClickMarkerOnContext(
  ctx: CanvasRenderingContext2D,
  clickX: number,
  clickY: number,
  width: number,
  height: number,
  stepNumber: number,
): void {
  const cx = clickX * width;
  const cy = clickY * height;
  const scale = Math.max(0.75, Math.min(1.6, width / 1400));
  const ringR = 13 * scale;
  const dotR = 2.5 * scale;
  const label = String(stepNumber);
  const badgeR = (label.length >= 2 ? 9.5 : 8.5) * scale;

  ctx.save();
  // 1. 轻透空心定位环（避免遮挡点击处的文字或图标）
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
  ctx.fill();
  ctx.lineWidth = 2 * scale;
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
  ctx.stroke();

  // 中心微小准星点
  ctx.beginPath();
  ctx.arc(cx, cy, dotR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(239, 68, 68, 0.7)';
  ctx.fill();

  // 2. 偏移到右上角的小号半透明编号角标（靠近边缘时自动翻转）
  let bx = cx + 13 * scale;
  let by = cy - 13 * scale;
  if (bx + badgeR > width - 4) {
    bx = cx - 13 * scale;
  }
  if (by - badgeR < 4) {
    by = cy + 13 * scale;
  }

  ctx.beginPath();
  ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(239, 68, 68, 0.88)';
  ctx.fill();
  ctx.lineWidth = 1.5 * scale;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.round(10 * scale)}px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx, by + 0.5 * scale);
  ctx.restore();
}

export function drawAnnotationsOnContext(
  ctx: CanvasRenderingContext2D,
  sourceCanvas: CanvasImageSource,
  width: number,
  height: number,
  annotations: StepAnnotation[],
): void {
  if (!annotations || annotations.length === 0) return;
  const scale = Math.max(0.8, Math.min(2, width / 1280));
  const blockSize = Math.max(10, Math.round(Math.min(width, height) / 68));

  for (const ann of annotations) {
    ctx.save();
    if (ann.type === 'blackout') {
      const x = ann.x * width;
      const y = ann.y * height;
      const w = ann.width * width;
      const h = ann.height * height;
      if (w >= 2 && h >= 2) {
        drawRoundedRectPath(ctx, x, y, w, h, 4 * scale);
        ctx.fillStyle = ann.color || '#0f172a';
        ctx.fill();
      }
    } else if (ann.type === 'mosaic') {
      const sx = Math.max(0, Math.floor(ann.x * width));
      const sy = Math.max(0, Math.floor(ann.y * height));
      const sw = Math.min(width - sx, Math.ceil(ann.width * width));
      const sh = Math.min(height - sy, Math.ceil(ann.height * height));
      if (sw >= 4 && sh >= 4) {
        const tinyW = Math.max(2, Math.round(sw / blockSize));
        const tinyH = Math.max(2, Math.round(sh / blockSize));
        const tmp = document.createElement('canvas');
        tmp.width = tinyW;
        tmp.height = tinyH;
        const tctx = tmp.getContext('2d');
        if (tctx) {
          tctx.imageSmoothingEnabled = true;
          tctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, tinyW, tinyH);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(tmp, 0, 0, tinyW, tinyH, sx, sy, sw, sh);
          ctx.imageSmoothingEnabled = true;
        }
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
        ctx.lineWidth = Math.max(1, scale);
        ctx.strokeRect(sx, sy, sw, sh);
      }
    } else if (ann.type === 'highlight') {
      const x = ann.x * width;
      const y = ann.y * height;
      const w = ann.width * width;
      const h = ann.height * height;
      const color = ann.color || '#ef4444';
      if (w >= 2 && h >= 2) {
        drawRoundedRectPath(ctx, x, y, w, h, 6 * scale);
        ctx.fillStyle = hexToRgba(color, 0.08);
        ctx.fill();
        ctx.lineWidth = 3 * scale;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
    } else if (ann.type === 'arrow') {
      const x1 = ann.x1 * width;
      const y1 = ann.y1 * height;
      const x2 = ann.x2 * width;
      const y2 = ann.y2 * height;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len >= 6) {
        const color = ann.color || '#ef4444';
        const angle = Math.atan2(dy, dx);
        const headLen = Math.min(20 * scale, len * 0.45);
        const shaftEndX = x2 - Math.cos(angle) * headLen * 0.7;
        const shaftEndY = y2 - Math.sin(angle) * headLen * 0.7;

        // 白色外描边提高在深色/复杂背景上的对比度
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(shaftEndX, shaftEndY);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 6 * scale;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(shaftEndX, shaftEndY);
        ctx.strokeStyle = color;
        ctx.lineWidth = 3.2 * scale;
        ctx.stroke();

        // 箭头三角形
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 - headLen * Math.cos(angle - Math.PI / 6),
          y2 - headLen * Math.sin(angle - Math.PI / 6),
        );
        ctx.lineTo(
          x2 - headLen * Math.cos(angle + Math.PI / 6),
          y2 - headLen * Math.sin(angle + Math.PI / 6),
        );
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 1.5 * scale;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

/**
 * 渲染预览/导出用步骤图片：非破坏性地合成二次标注、点击标记与裁剪区域。
 */
export async function renderStepImage(
  step: StepRecord,
  stepNumber: number,
): Promise<{ blob: Blob; ext: 'png' | 'webp' }> {
  const needsMarker =
    step.showClickMarker && step.clickX !== null && step.clickY !== null;
  const hasAnnotations = Boolean(step.annotations && step.annotations.length > 0);
  const hasCrop = isValidCrop(step.crop);

  if (!needsMarker && !hasAnnotations && !hasCrop) {
    return {
      blob: step.screenshotBlob,
      ext: step.mimeType.includes('webp') ? 'webp' : 'png',
    };
  }

  const objectUrl = URL.createObjectURL(step.screenshotBlob);
  try {
    const img = await loadImage(objectUrl);
    const width = img.naturalWidth || step.width || 1280;
    const height = img.naturalHeight || step.height || 720;

    // 底图离屏画布（供马赛克像素采样使用）
    const sourceCanvas = document.createElement('canvas');
    sourceCanvas.width = width;
    sourceCanvas.height = height;
    const sctx = sourceCanvas.getContext('2d');
    if (!sctx) {
      return {
        blob: step.screenshotBlob,
        ext: step.mimeType.includes('webp') ? 'webp' : 'png',
      };
    }
    sctx.drawImage(img, 0, 0, width, height);

    // 合成画布
    const fullCanvas = document.createElement('canvas');
    fullCanvas.width = width;
    fullCanvas.height = height;
    const fctx = fullCanvas.getContext('2d');
    if (!fctx) {
      return {
        blob: step.screenshotBlob,
        ext: step.mimeType.includes('webp') ? 'webp' : 'png',
      };
    }
    fctx.drawImage(sourceCanvas, 0, 0, width, height);

    if (hasAnnotations && step.annotations) {
      drawAnnotationsOnContext(fctx, sourceCanvas, width, height, step.annotations);
    }

    if (needsMarker) {
      drawClickMarkerOnContext(fctx, step.clickX!, step.clickY!, width, height, stepNumber);
    }

    let outputCanvas = fullCanvas;
    if (hasCrop && step.crop) {
      const c = clampCropRegion(step.crop);
      const sx = Math.round(c.x * width);
      const sy = Math.round(c.y * height);
      const sw = Math.max(16, Math.round(c.width * width));
      const sh = Math.max(16, Math.round(c.height * height));
      const cropped = document.createElement('canvas');
      cropped.width = sw;
      cropped.height = sh;
      const cctx = cropped.getContext('2d');
      if (cctx) {
        cctx.drawImage(fullCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
        outputCanvas = cropped;
      }
    }

    const outBlob = await new Promise<Blob>((resolve, reject) => {
      outputCanvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error(t(DEFAULT_LOCALE, 'err.exportCanvas')))),
        'image/png',
      );
    });
    return { blob: outBlob, ext: 'png' };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
