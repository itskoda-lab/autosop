import JSZip from 'jszip';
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

function formatDateTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function buildMarkdownContent(
  session: SessionRecord,
  steps: StepRecord[],
  imageRefs: string[],
  displayOptions: DisplayOptions = DEFAULT_DISPLAY_OPTIONS,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const lines: string[] = [];
  lines.push(`# ${session.title}`);
  lines.push('');

  if (session.description.trim()) {
    lines.push(session.description.trim());
    lines.push('');
  }

  lines.push(
    `> ${t(locale, 'doc.summaryMd', {
      count: steps.length,
      time: formatDateTime(session.updatedAt),
    })}`,
  );
  if (displayOptions.showPageUrl && session.startUrl) {
    lines.push(`> ${t(locale, 'doc.startUrlLabel')}\`${session.startUrl}\``);
  }
  lines.push('');
  lines.push('---');
  lines.push('');

  steps.forEach((step, idx) => {
    const num = idx + 1;
    const stepTitle = localizeAutoStepTitle(step.title, locale);
    lines.push(`## ${num}. ${stepTitle}`);
    lines.push('');
    if (step.description.trim()) {
      lines.push(step.description.trim());
      lines.push('');
    }
    const metaParts: string[] = [];
    if (displayOptions.showPageUrl && step.pageUrl) {
      metaParts.push(`${t(locale, 'doc.pageUrlLabel')}\`${step.pageUrl}\``);
    }
    if (displayOptions.showRedactionBadge && step.redactionCount > 0) {
      metaParts.push(t(locale, 'doc.redactedCount', { count: step.redactionCount }));
    }
    if (metaParts.length > 0) {
      lines.push(`*${metaParts.join(' · ')}*`);
      lines.push('');
    }

    const ref = imageRefs[idx];
    if (ref) {
      const alt = t(locale, 'card.imgAlt', { num, title: stepTitle });
      lines.push(`![${alt}](${ref})`);
      lines.push('');
    }
  });

  return lines.join('\n');
}

export async function exportMarkdownZip(
  session: SessionRecord,
  steps: StepRecord[],
  displayOptions: DisplayOptions = DEFAULT_DISPLAY_OPTIONS,
  locale: Locale = DEFAULT_LOCALE,
): Promise<Blob> {
  const zip = new JSZip();
  const imgFolder = zip.folder('images');
  const imageRefs: string[] = [];

  for (let i = 0; i < steps.length; i++) {
    const rendered = await renderStepImage(steps[i], i + 1);
    const filename = `step-${String(i + 1).padStart(2, '0')}.${rendered.ext}`;
    imgFolder?.file(filename, rendered.blob);
    imageRefs.push(`images/${filename}`);
  }

  const md = buildMarkdownContent(session, steps, imageRefs, displayOptions, locale);
  zip.file('guide.md', md);
  return zip.generateAsync({ type: 'blob' });
}

export async function exportMarkdownSingleFile(
  session: SessionRecord,
  steps: StepRecord[],
  displayOptions: DisplayOptions = DEFAULT_DISPLAY_OPTIONS,
  locale: Locale = DEFAULT_LOCALE,
): Promise<string> {
  const imageRefs: string[] = [];
  for (let i = 0; i < steps.length; i++) {
    const rendered = await renderStepImage(steps[i], i + 1);
    const dataUrl = await blobToDataUrl(rendered.blob);
    imageRefs.push(dataUrl);
  }
  return buildMarkdownContent(session, steps, imageRefs, displayOptions, locale);
}
