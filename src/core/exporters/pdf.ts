import {
  DEFAULT_DISPLAY_OPTIONS,
  DEFAULT_LOCALE,
  type DisplayOptions,
  type Locale,
  type SessionRecord,
  type StepRecord,
} from '../../types';
import { t } from '../i18n';
import { blobToDataUrl, renderStepImage, sanitizeFilename } from '../capture/imageUtils';
import { buildOfflineHtml } from './html';

export function buildPrintableHtml(
  session: SessionRecord,
  steps: StepRecord[],
  imageDataUrls: string[],
  displayOptions: DisplayOptions = DEFAULT_DISPLAY_OPTIONS,
  locale: Locale = DEFAULT_LOCALE,
): string {
  return buildOfflineHtml(session, steps, imageDataUrls, { displayOptions, locale });
}

async function waitForImages(doc: Document, timeoutMs = 8000): Promise<void> {
  const imgs = Array.from(doc.images);
  if (imgs.length === 0) return;

  const waitAll = Promise.all(
    imgs.map((img) => {
      const loaded =
        img.complete && img.naturalWidth > 0
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
            });
      return loaded.then(() =>
        typeof img.decode === 'function' ? img.decode().catch(() => undefined) : undefined,
      );
    }),
  );

  await Promise.race([
    waitAll,
    new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
  ]);
}

function nextTwoFrames(win: Window): Promise<void> {
  return new Promise((resolve) => {
    win.requestAnimationFrame(() => win.requestAnimationFrame(() => resolve()));
  });
}

/**
 * 通过隐藏同源 iframe 调起浏览器原生打印窗口（兼容 Chrome/Edge MV3 严格 CSP，无内联脚本、无多余 blob 标签页）。
 */
export async function exportPrintPdf(
  session: SessionRecord,
  steps: StepRecord[],
  displayOptions: DisplayOptions = DEFAULT_DISPLAY_OPTIONS,
  locale: Locale = DEFAULT_LOCALE,
): Promise<void> {
  const imageDataUrls: string[] = [];
  for (let i = 0; i < steps.length; i++) {
    const rendered = await renderStepImage(steps[i], i + 1);
    imageDataUrls.push(await blobToDataUrl(rendered.blob));
  }

  const html = buildPrintableHtml(session, steps, imageDataUrls, displayOptions, locale);

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText =
    'position:fixed;inset:0;width:100vw;height:100vh;opacity:0;pointer-events:none;border:0;z-index:-1;';
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument;
  const iframeWin = iframe.contentWindow;
  if (!iframeDoc || !iframeWin) {
    iframe.remove();
    throw new Error(t(locale, 'export.toastError', { error: 'iframe unavailable' }));
  }

  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();

  await waitForImages(iframeDoc, 8000);
  await nextTwoFrames(iframeWin);

  const originalTitle = document.title;
  const printTitle = sanitizeFilename(session.title);
  let cleaned = false;
  let fallbackTimer: number | null = null;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    document.title = originalTitle;
    iframeWin.removeEventListener('afterprint', cleanup);
    window.removeEventListener('afterprint', cleanup);
    iframe.remove();
  };

  iframeWin.addEventListener('afterprint', cleanup, { once: true });
  window.addEventListener('afterprint', cleanup, { once: true });
  fallbackTimer = window.setTimeout(cleanup, 60_000);

  document.title = printTitle;
  iframeWin.focus();
  iframeWin.print();
}
