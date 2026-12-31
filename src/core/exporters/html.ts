import {
  DEFAULT_DISPLAY_OPTIONS,
  DEFAULT_LOCALE,
  type DisplayOptions,
  type Locale,
  type SessionRecord,
  type StepRecord,
} from '../../types';
import { localizeAutoStepTitle, t } from '../i18n';
import { blobToDataUrl, renderStepImage } from '../capture/imageUtils';

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isHttpUrl(raw: string): boolean {
  return /^https?:\/\//i.test(raw.trim());
}

function renderUrlHtml(raw: string): string {
  const trimmed = raw.trim();
  const escaped = escapeHtml(trimmed);
  if (isHttpUrl(trimmed)) {
    return `<a class="url-link" href="${escaped}" target="_blank" rel="noopener noreferrer">${escaped}</a>`;
  }
  return escaped;
}

function formatDateTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function buildOfflineHtml(
  session: SessionRecord,
  steps: StepRecord[],
  imageDataUrls: string[],
  options?: { displayOptions?: DisplayOptions; locale?: Locale },
): string {
  const displayOptions = options?.displayOptions ?? DEFAULT_DISPLAY_OPTIONS;
  const locale = options?.locale ?? DEFAULT_LOCALE;
  const title = escapeHtml(session.title);
  const desc = session.description.trim()
    ? `<p class="desc">${escapeHtml(session.description.trim()).replace(/\n/g, '<br />')}</p>`
    : '';
  const startUrl =
    displayOptions.showPageUrl && session.startUrl
      ? `<span class="meta-chip">${escapeHtml(t(locale, 'doc.startUrlLabel'))}${renderUrlHtml(session.startUrl)}</span>`
      : '';

  const stepsHtml = steps
    .map((step, idx) => {
      const num = idx + 1;
      const localizedTitle = localizeAutoStepTitle(step.title, locale);
      const stepTitle = escapeHtml(localizedTitle);
      const stepDesc = step.description.trim()
        ? `<p class="step-desc">${escapeHtml(step.description.trim()).replace(/\n/g, '<br />')}</p>`
        : '';
      const urlLine =
        displayOptions.showPageUrl && step.pageUrl
          ? `<span class="step-url">${renderUrlHtml(step.pageUrl)}</span>`
          : '';
      const redactChip =
        displayOptions.showRedactionBadge && step.redactionCount > 0
          ? `<span class="redact-chip">${escapeHtml(t(locale, 'doc.redactedCount', { count: step.redactionCount }))}</span>`
          : '';
      const metaBlock =
        redactChip || urlLine
          ? `<div class="step-meta">${redactChip}${urlLine}</div>`
          : '';
      const imgSrc = imageDataUrls[idx];
      const imgAlt = escapeHtml(t(locale, 'card.imgAlt', { num, title: localizedTitle }));
      const imgHtml = imgSrc
        ? `<div class="shot-wrap"><img src="${escapeHtml(imgSrc)}" alt="${imgAlt}" decoding="sync" /></div>`
        : '';

      return `
      <section class="step-card">
        <div class="step-head">
          <div class="step-num">${num}</div>
          <div class="step-head-body">
            <h2>${stepTitle}</h2>
            ${metaBlock}
          </div>
        </div>
        ${stepDesc}
        ${imgHtml}
      </section>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="${locale}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} - ${escapeHtml(t(locale, 'doc.pageTitleSuffix'))}</title>
  <style>
    :root {
      color-scheme: light;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px 16px 64px;
      background: #f8fafc;
      color: #0f172a;
      font-family: 'Noto Sans SC', 'Source Han Sans SC', 'Inter', ui-sans-serif, system-ui, sans-serif;
      line-height: 1.6;
    }
    .container {
      max-width: 920px;
      margin: 0 auto;
    }
    header.guide-header {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-left: 4px solid #4f46e5;
      border-radius: 14px;
      padding: 22px 26px;
      margin-bottom: 22px;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
    }
    h1 {
      margin: 0 0 8px;
      font-size: 22px;
      line-height: 1.35;
      color: #0f172a;
      letter-spacing: -0.01em;
    }
    .desc {
      margin: 0 0 12px;
      color: #334155;
      font-size: 14px;
    }
    .meta-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 12px;
      color: #475569;
    }
    .meta-chip {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 9999px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      word-break: break-all;
    }
    .step-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 18px 20px;
      margin-bottom: 18px;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .step-head {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 12px;
      break-after: avoid;
      page-break-after: avoid;
    }
    .step-num {
      width: 26px;
      height: 26px;
      border-radius: 9999px;
      background: #4f46e5;
      color: #ffffff;
      font-weight: 700;
      font-size: 13px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .step-head-body {
      min-width: 0;
      flex: 1;
    }
    h2 {
      margin: 0 0 4px;
      font-size: 16px;
      line-height: 1.45;
      color: #0f172a;
      word-break: break-word;
    }
    .step-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      font-size: 11px;
    }
    .redact-chip {
      padding: 2px 8px;
      border-radius: 9999px;
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #a7f3d0;
      font-weight: 500;
    }
    .step-url {
      color: #64748b;
      word-break: break-all;
    }
    .url-link {
      color: #4f46e5;
      text-decoration: underline;
      text-underline-offset: 2px;
      word-break: break-all;
    }
    .url-link:hover {
      color: #3730a3;
    }
    .step-desc {
      margin: 6px 0 12px;
      padding: 10px 14px;
      border-left: 3px solid #6366f1;
      background: #f8fafc;
      color: #334155;
      border-radius: 0 8px 8px 0;
      font-size: 13.5px;
    }
    .shot-wrap {
      padding: 8px;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      background: #f8fafc;
    }
    .shot-wrap img {
      display: block;
      width: 100%;
      height: auto;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
    }
    footer.guide-footer {
      text-align: center;
      font-size: 12px;
      color: #94a3b8;
      margin-top: 28px;
    }
    @page {
      size: A4;
      margin: 18mm 16mm;
    }
    @media print {
      body {
        background: #ffffff;
        padding: 0;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      header.guide-header,
      .step-num,
      .redact-chip,
      .shot-wrap {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      header.guide-header,
      .step-card {
        box-shadow: none;
        border-color: #cbd5e1;
      }
      header.guide-header {
        border-left-color: #4f46e5;
      }
      .step-card,
      .step-meta,
      .shot-wrap {
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .step-card {
        margin-bottom: 14px;
        padding: 14px 16px;
      }
      .shot-wrap img {
        max-height: 175mm;
        object-fit: contain;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="guide-header">
      <h1>${title}</h1>
      ${desc}
      <div class="meta-row">
        <span class="meta-chip">${escapeHtml(t(locale, 'doc.summarySteps', { count: steps.length }))}</span>
        <span class="meta-chip">${escapeHtml(t(locale, 'doc.summaryUpdated', { time: formatDateTime(session.updatedAt) }))}</span>
        ${startUrl}
      </div>
    </header>
    <main>
      ${stepsHtml}
    </main>
    <footer class="guide-footer">
      ${escapeHtml(t(locale, 'doc.footer'))}
    </footer>
  </div>
</body>
</html>`;
}

export async function exportOfflineHtml(
  session: SessionRecord,
  steps: StepRecord[],
  displayOptions: DisplayOptions = DEFAULT_DISPLAY_OPTIONS,
  locale: Locale = DEFAULT_LOCALE,
): Promise<Blob> {
  const imageDataUrls: string[] = [];
  for (let i = 0; i < steps.length; i++) {
    const rendered = await renderStepImage(steps[i], i + 1);
    imageDataUrls.push(await blobToDataUrl(rendered.blob));
  }
  const html = buildOfflineHtml(session, steps, imageDataUrls, {
    displayOptions,
    locale,
  });
  return new Blob([html], { type: 'text/html;charset=utf-8' });
}
