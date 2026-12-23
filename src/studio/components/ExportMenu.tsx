import { useState } from 'react';
import { FileArchive, FileCode2, FileSpreadsheet, FileText, Loader2, Printer } from 'lucide-react';
import type { DisplayOptions, Locale, SessionRecord, StepRecord } from '../../types';
import { t } from '../../core/i18n';
import { sanitizeFilename, triggerDownload } from '../../core/capture/imageUtils';
import {
  exportMarkdownSingleFile,
  exportMarkdownZip,
} from '../../core/exporters/markdown';
import { exportOfflineHtml } from '../../core/exporters/html';
import { exportPrintPdf } from '../../core/exporters/pdf';
import { exportWordDocx } from '../../core/exporters/docx';

interface ExportMenuProps {
  session: SessionRecord;
  steps: StepRecord[];
  displayOptions: DisplayOptions;
  locale: Locale;
  onNotify: (message: string) => void;
}

type ExportKind = 'md-zip' | 'md-single' | 'html' | 'docx' | 'pdf';

export function ExportMenu({
  session,
  steps,
  displayOptions,
  locale,
  onNotify,
}: ExportMenuProps) {
  const [busyKind, setBusyKind] = useState<ExportKind | null>(null);
  const disabled = steps.length === 0 || busyKind !== null;
  const baseName = sanitizeFilename(session.title);

  async function runExport(kind: ExportKind) {
    if (steps.length === 0) return;
    setBusyKind(kind);
    try {
      if (kind === 'md-zip') {
        const blob = await exportMarkdownZip(session, steps, displayOptions, locale);
        triggerDownload(blob, `${baseName}-markdown.zip`);
        onNotify(t(locale, 'export.toastMdZip'));
      } else if (kind === 'md-single') {
        const md = await exportMarkdownSingleFile(session, steps, displayOptions, locale);
        const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
        triggerDownload(blob, `${baseName}.md`);
        onNotify(t(locale, 'export.toastMdSingle'));
      } else if (kind === 'html') {
        const blob = await exportOfflineHtml(session, steps, displayOptions, locale);
        triggerDownload(blob, `${baseName}.html`);
        onNotify(t(locale, 'export.toastHtml'));
      } else if (kind === 'docx') {
        const blob = await exportWordDocx(session, steps, displayOptions, locale);
        triggerDownload(blob, `${baseName}.docx`);
        onNotify(t(locale, 'export.toastDocx'));
      } else if (kind === 'pdf') {
        await exportPrintPdf(session, steps, displayOptions, locale);
        onNotify(t(locale, 'export.toastPdf'));
      }
    } catch (err) {
      onNotify(
        t(locale, 'export.toastError', {
          error: err instanceof Error ? err.message : String(err),
        }),
      );
    } finally {
      setBusyKind(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => void runExport('md-zip')}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer disabled:opacity-50"
      >
        {busyKind === 'md-zip' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <FileArchive className="w-3.5 h-3.5 text-indigo-600" />
        )}
        {t(locale, 'export.mdZip')}
      </button>

      <button
        type="button"
        disabled={disabled}
        onClick={() => void runExport('md-single')}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer disabled:opacity-50"
      >
        {busyKind === 'md-single' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <FileText className="w-3.5 h-3.5 text-sky-600" />
        )}
        {t(locale, 'export.mdSingle')}
      </button>

      <button
        type="button"
        disabled={disabled}
        onClick={() => void runExport('html')}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer disabled:opacity-50"
      >
        {busyKind === 'html' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
        )}
        {t(locale, 'export.html')}
      </button>

      <button
        type="button"
        disabled={disabled}
        onClick={() => void runExport('docx')}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer disabled:opacity-50"
      >
        {busyKind === 'docx' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
        )}
        {t(locale, 'export.docx')}
      </button>

      <button
        type="button"
        disabled={disabled}
        onClick={() => void runExport('pdf')}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer disabled:opacity-50"
      >
        {busyKind === 'pdf' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Printer className="w-3.5 h-3.5 text-rose-600" />
        )}
        {t(locale, 'export.pdf')}
      </button>
    </div>
  );
}
