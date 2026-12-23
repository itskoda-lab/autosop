import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { buildOfflineHtml } from '../src/core/exporters/html';
import { buildMarkdownContent, exportMarkdownZip } from '../src/core/exporters/markdown';
import { buildPrintableHtml } from '../src/core/exporters/pdf';
import { exportWordDocx } from '../src/core/exporters/docx';
import type { SessionRecord, StepRecord } from '../src/types';

const sampleSession: SessionRecord = {
  id: 'ses_1',
  title: '客户审核流程 <script>alert(1)</script>',
  description: '包含敏感信息脱敏演示',
  createdAt: 1766400000000,
  updatedAt: 1766400060000,
  stepCount: 1,
  startUrl: 'https://example.com/admin?token=REDACTED',
};

const sampleSteps: StepRecord[] = [
  {
    id: 'stp_1',
    sessionId: 'ses_1',
    order: 0,
    title: '点击「提交审核」按钮',
    description: '核对 <b>脱敏区域</b> 后再提交',
    pageUrl: 'https://example.com/admin?token=REDACTED',
    pageTitle: '管理后台',
    timestamp: 1766400010000,
    clickX: null,
    clickY: null,
    showClickMarker: false,
    redactionCount: 3,
    screenshotBlob: new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' }),
    mimeType: 'image/png',
    width: 100,
    height: 100,
  },
];

const FORBIDDEN_FONTS = ['Microsoft YaHei', '微软雅黑', 'SimHei', 'SimSun', 'KaiTi', 'FangSong'];

describe('exporters', () => {
  it('builds valid Markdown content', () => {
    const md = buildMarkdownContent(sampleSession, sampleSteps, ['images/step-01.png']);
    expect(md).toContain('# 客户审核流程');
    expect(md).toContain('## 1. 点击「提交审核」按钮');
    expect(md).toContain('已自动打码 3 处');
    expect(md).toContain('![步骤 1: 点击「提交审核」按钮](images/step-01.png)');
  });

  it('packages Markdown and images into a ZIP archive', async () => {
    const blob = await exportMarkdownZip(sampleSession, sampleSteps);
    const zip = await JSZip.loadAsync(await blob.arrayBuffer());
    const files = Object.keys(zip.files);
    expect(files).toContain('guide.md');
    expect(files).toContain('images/step-01.png');
    const guideText = await zip.file('guide.md')!.async('string');
    expect(guideText).toContain('images/step-01.png');
  });

  it('builds XSS-safe self-contained Offline HTML and Printable PDF HTML using free fonts only', () => {
    const html = buildOfflineHtml(sampleSession, sampleSteps, ['data:image/png;base64,AAAA']);
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;b&gt;脱敏区域&lt;/b&gt;');
    expect(html).toContain(
      '<a class="url-link" href="https://example.com/admin?token=REDACTED"',
    );
    expect(html).toContain('Noto Sans SC');
    for (const font of FORBIDDEN_FONTS) {
      expect(html).not.toContain(font);
    }

    const printable = buildPrintableHtml(sampleSession, sampleSteps, ['data:image/png;base64,AAAA']);
    expect(printable).not.toContain('<script>');
    expect(printable).not.toContain('loading="lazy"');
    expect(printable).toContain('decoding="sync"');
    expect(printable).toContain('@media print');
    expect(printable).toContain('print-color-adjust: exact');
    expect(html).not.toContain('loading="lazy"');
  });

  it('respects global displayOptions for page URLs and redaction badges', () => {
    // Both hidden
    const mdNone = buildMarkdownContent(sampleSession, sampleSteps, ['images/step-01.png'], {
      showPageUrl: false,
      showRedactionBadge: false,
    });
    expect(mdNone).not.toContain('起始页面');
    expect(mdNone).not.toContain('https://example.com/admin');
    expect(mdNone).not.toContain('已自动打码');

    const htmlNone = buildOfflineHtml(sampleSession, sampleSteps, ['data:image/png;base64,AAAA'], {
      displayOptions: { showPageUrl: false, showRedactionBadge: false },
    });
    expect(htmlNone).not.toContain('起始页面');
    expect(htmlNone).not.toContain('https://example.com/admin');
    expect(htmlNone).not.toContain('已自动打码');
    expect(htmlNone).not.toContain('class="step-meta"');

    // Only URL enabled
    const mdUrlOnly = buildMarkdownContent(sampleSession, sampleSteps, ['images/step-01.png'], {
      showPageUrl: true,
      showRedactionBadge: false,
    });
    expect(mdUrlOnly).toContain('起始页面');
    expect(mdUrlOnly).toContain('https://example.com/admin');
    expect(mdUrlOnly).not.toContain('已自动打码');

    // Only redaction badge enabled
    const htmlBadgeOnly = buildOfflineHtml(
      sampleSession,
      sampleSteps,
      ['data:image/png;base64,AAAA'],
      { displayOptions: { showPageUrl: false, showRedactionBadge: true } },
    );
    expect(htmlBadgeOnly).not.toContain('起始页面');
    expect(htmlBadgeOnly).not.toContain('https://example.com/admin');
    expect(htmlBadgeOnly).toContain('已自动打码 3 处');
  });

  it('exports valid Word (.docx) archive with embedded image, displayOptions, and free fonts only', async () => {
    const tinyPng = new Uint8Array([
      137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6,
      0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84, 120, 156, 99, 248, 207, 192, 240, 31,
      0, 5, 0, 1, 255, 137, 153, 61, 29, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
    ]);
    const stepsWithPng: StepRecord[] = [
      {
        ...sampleSteps[0],
        screenshotBlob: new Blob([tinyPng], { type: 'image/png' }),
      },
    ];

    const docxWithUrlBlob = await exportWordDocx(sampleSession, stepsWithPng, {
      showPageUrl: true,
      showRedactionBadge: true,
    });
    const urlZip = await JSZip.loadAsync(await docxWithUrlBlob.arrayBuffer());
    const urlDocXml = await urlZip.file('word/document.xml')!.async('string');
    const relsXml = await urlZip.file('word/_rels/document.xml.rels')!.async('string');
    expect(relsXml).toContain('Target="https://example.com/admin?token=REDACTED"');
    expect(relsXml).toContain('TargetMode="External"');
    expect(urlDocXml).toContain('w:hyperlink');
    expect(urlDocXml).toContain('w:cantSplit');
    expect(urlDocXml).toContain('w:keepLines');
    expect(urlDocXml).toContain('w:sz w:val="26"');
    expect(urlDocXml).not.toContain('w:sz w:val="22"');

    const docxBlob = await exportWordDocx(sampleSession, stepsWithPng, {
      showPageUrl: false,
      showRedactionBadge: false,
    });
    const zip = await JSZip.loadAsync(await docxBlob.arrayBuffer());
    const files = Object.keys(zip.files);
    expect(files).toContain('word/document.xml');
    expect(files.some((f) => f.startsWith('word/media/') && f.endsWith('.png'))).toBe(true);

    const docXml = await zip.file('word/document.xml')!.async('string');
    expect(docXml).toContain('点击「提交审核」按钮');
    expect(docXml).toContain('Noto Sans SC');
    expect(docXml).not.toContain('起始页面');
    expect(docXml).not.toContain('https://example.com/admin');
    expect(docXml).not.toContain('已自动打码');
    for (const font of FORBIDDEN_FONTS) {
      expect(docXml).not.toContain(font);
    }
  });

  it('supports English locale across Markdown, HTML, and Word (.docx) exports', async () => {
    const tinyPng = new Uint8Array([
      137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6,
      0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84, 120, 156, 99, 248, 207, 192, 240, 31,
      0, 5, 0, 1, 255, 137, 153, 61, 29, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
    ]);
    const stepsWithPng: StepRecord[] = [
      {
        ...sampleSteps[0],
        screenshotBlob: new Blob([tinyPng], { type: 'image/png' }),
      },
    ];
    const opts = { showPageUrl: true, showRedactionBadge: true };

    const md = buildMarkdownContent(sampleSession, stepsWithPng, ['images/step-01.png'], opts, 'en');
    expect(md).toContain('Start URL: `https://example.com/admin?token=REDACTED`');
    expect(md).toContain('3 auto-redacted');
    expect(md).toContain('Generated 100% locally by AutoSOP');

    const html = buildOfflineHtml(sampleSession, stepsWithPng, ['data:image/png;base64,AAAA'], {
      displayOptions: opts,
      locale: 'en',
    });
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('Start URL:');
    expect(html).toContain('3 auto-redacted');
    expect(html).toContain('Generated 100% locally by AutoSOP');

    const docxBlob = await exportWordDocx(sampleSession, stepsWithPng, opts, 'en');
    const zip = await JSZip.loadAsync(await docxBlob.arrayBuffer());
    const docXml = await zip.file('word/document.xml')!.async('string');
    const footerXml = await zip.file('word/footer1.xml')!.async('string');
    expect(docXml).toContain('Step 01');
    expect(docXml).toContain('3 auto-redacted');
    expect(docXml).toContain('Start URL:');
    expect(footerXml).toContain('Generated 100% locally by AutoSOP');
    expect(footerXml).toContain('Page ');
  });
});
