import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  HeadingLevel,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
} from 'docx';
import {
  DEFAULT_DISPLAY_OPTIONS,
  DEFAULT_LOCALE,
  type DisplayOptions,
  type Locale,
  type SessionRecord,
  type StepRecord,
} from '../../types';
import { localizeAutoStepTitle, t } from '../i18n';
import { renderStepImage } from '../capture/imageUtils';

const DOCX_FONT_NAME = 'Noto Sans SC';
const DOCX_FONT = {
  ascii: DOCX_FONT_NAME,
  eastAsia: DOCX_FONT_NAME,
  hAnsi: DOCX_FONT_NAME,
  cs: DOCX_FONT_NAME,
};

// A4 尺寸（单位：twip，1 inch = 1440 twips ≈ 2.54cm）
const A4_WIDTH_TWIP = 11906;
const A4_HEIGHT_TWIP = 16838;
const MARGIN_TOP_TWIP = 1440; // ~2.54cm
const MARGIN_BOTTOM_TWIP = 1440; // ~2.54cm
const MARGIN_SIDE_TWIP = 1680; // ~2.96cm（留足左右呼吸空间）
const CONTENT_WIDTH_TWIP = A4_WIDTH_TWIP - MARGIN_SIDE_TWIP * 2; // 8546 twips

function isHttpUrl(raw: string): boolean {
  return /^https?:\/\//i.test(raw.trim());
}

function buildUrlRun(url: string): TextRun | ExternalHyperlink {
  const trimmed = url.trim();
  if (isHttpUrl(trimmed)) {
    return new ExternalHyperlink({
      link: trimmed,
      children: [
        new TextRun({
          text: trimmed,
          size: 17, // 8.5pt
          color: '4F46E5',
          underline: { type: UnderlineType.SINGLE },
          font: DOCX_FONT,
        }),
      ],
    });
  }
  return new TextRun({
    text: trimmed,
    size: 17,
    color: '64748B',
    font: DOCX_FONT,
  });
}

function formatDateTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function readPngDimensions(bytes: Uint8Array): { width: number; height: number } {
  if (
    bytes.length >= 24 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const width = view.getUint32(16, false);
    const height = view.getUint32(20, false);
    if (width > 0 && height > 0) {
      return { width, height };
    }
  }
  return { width: 1280, height: 720 };
}

async function ensurePngWithDimensions(
  blob: Blob,
  locale: Locale = DEFAULT_LOCALE,
): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  if (blob.type === 'image/png') {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const { width, height } = readPngDimensions(bytes);
    return { bytes, width, height };
  }

  if (typeof document !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error(t(locale, 'err.decodeImage')));
        el.src = url;
      });
      const width = img.naturalWidth || 1280;
      const height = img.naturalHeight || 720;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        const pngBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error(t(locale, 'err.convertPng')))),
            'image/png',
          );
        });
        const bytes = new Uint8Array(await pngBlob.arrayBuffer());
        return { bytes, width, height };
      }
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  const bytes = new Uint8Array(await blob.arrayBuffer());
  const { width, height } = readPngDimensions(bytes);
  return { bytes, width, height };
}

function fitDimensions(
  width: number,
  height: number,
  maxWidth = 495,
  maxHeight = 335,
): { width: number; height: number } {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const ratio = Math.min(maxWidth / safeW, maxHeight / safeH, 1);
  return {
    width: Math.max(1, Math.round(safeW * ratio)),
    height: Math.max(1, Math.round(safeH * ratio)),
  };
}

export async function exportWordDocx(
  session: SessionRecord,
  steps: StepRecord[],
  displayOptions: DisplayOptions = DEFAULT_DISPLAY_OPTIONS,
  locale: Locale = DEFAULT_LOCALE,
): Promise<Blob> {
  const children: Array<Paragraph | Table> = [];

  // 1. 顶部标题信息卡片（靛蓝左侧强调条 + 柔和浅灰底 + 舒适内边距）
  const headerParagraphs: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: { after: session.description.trim() ? 100 : 120 },
      children: [
        new TextRun({
          text: session.title,
          bold: true,
          size: 36, // 18pt
          color: '0F172A',
          font: DOCX_FONT,
        }),
      ],
    }),
  ];

  if (session.description.trim()) {
    headerParagraphs.push(
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({
            text: session.description.trim(),
            size: 20, // 10pt
            color: '334155',
            font: DOCX_FONT,
          }),
        ],
      }),
    );
  }

  const summaryChildren: Array<TextRun | ExternalHyperlink> = [
    new TextRun({
      text: `${t(locale, 'doc.summarySteps', { count: steps.length })}  ·  ${t(locale, 'doc.summaryUpdated', { time: formatDateTime(session.updatedAt) })}`,
      size: 17, // 8.5pt
      color: '64748B',
      font: DOCX_FONT,
    }),
  ];
  if (displayOptions.showPageUrl && session.startUrl) {
    summaryChildren.push(
      new TextRun({
        text: `  ·  ${t(locale, 'doc.startUrlLabel')}`,
        size: 17,
        color: '64748B',
        font: DOCX_FONT,
      }),
      buildUrlRun(session.startUrl),
    );
  }
  headerParagraphs.push(
    new Paragraph({
      spacing: { after: 0 },
      children: summaryChildren,
    }),
  );

  children.push(
    new Table({
      width: { size: CONTENT_WIDTH_TWIP, type: WidthType.DXA },
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: CONTENT_WIDTH_TWIP, type: WidthType.DXA },
              shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
              margins: { top: 220, bottom: 220, left: 260, right: 260 },
              borders: {
                top: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                right: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                left: { style: BorderStyle.SINGLE, size: 24, color: '4F46E5' },
              },
              children: headerParagraphs,
            }),
          ],
        }),
      ],
    }),
  );

  // 头部下方留白
  children.push(new Paragraph({ spacing: { before: 120, after: 80 }, children: [] }));

  // 2. 各步骤内容：将「标题 + 元信息/链接 + 说明 + 截图」整体放入单个 cantSplit 表格行内，
  // 防止 Word / WPS 在长网址或标题与截图之间跨页拆分
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const num = i + 1;
    const badgeLabel = t(locale, 'doc.stepBadge', { num: String(num).padStart(2, '0') });
    const cardChildren: Paragraph[] = [];

    cardChildren.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        keepNext: true,
        keepLines: true,
        spacing: { before: 0, after: 80 },
        children: [
          new TextRun({
            text: `${badgeLabel}  `,
            bold: true,
            size: 26, // 与标题同号 13pt
            color: '4F46E5',
            font: DOCX_FONT,
          }),
          new TextRun({
            text: localizeAutoStepTitle(step.title, locale),
            bold: true,
            size: 26, // 13pt
            color: '0F172A',
            font: DOCX_FONT,
          }),
        ],
      }),
    );

    const stepMetaChildren: Array<TextRun | ExternalHyperlink> = [];
    if (displayOptions.showRedactionBadge && step.redactionCount > 0) {
      stepMetaChildren.push(
        new TextRun({
          text: t(locale, 'doc.redactedCount', { count: step.redactionCount }),
          size: 17,
          color: '64748B',
          font: DOCX_FONT,
        }),
      );
    }
    if (displayOptions.showPageUrl && step.pageUrl) {
      if (stepMetaChildren.length > 0) {
        stepMetaChildren.push(
          new TextRun({
            text: '  ·  ',
            size: 17,
            color: '64748B',
            font: DOCX_FONT,
          }),
        );
      }
      stepMetaChildren.push(
        new TextRun({
          text: t(locale, 'doc.pageUrlLabel'),
          size: 17,
          color: '64748B',
          font: DOCX_FONT,
        }),
        buildUrlRun(step.pageUrl),
      );
    }
    if (stepMetaChildren.length > 0) {
      cardChildren.push(
        new Paragraph({
          keepNext: true,
          keepLines: true,
          spacing: { before: 0, after: 80 },
          children: stepMetaChildren,
        }),
      );
    }

    if (step.description.trim()) {
      cardChildren.push(
        new Paragraph({
          keepNext: true,
          keepLines: true,
          spacing: { before: 40, after: 100 },
          shading: {
            type: ShadingType.CLEAR,
            fill: 'F8FAFC',
          },
          border: {
            left: {
              color: '6366F1',
              size: 18,
              style: BorderStyle.SINGLE,
              space: 8,
            },
          },
          indent: { left: 140, right: 60 },
          children: [
            new TextRun({
              text: step.description.trim(),
              size: 19, // 9.5pt
              color: '334155',
              font: DOCX_FONT,
            }),
          ],
        }),
      );
    }

    const rendered = await renderStepImage(step, num);
    const { bytes, width, height } = await ensurePngWithDimensions(rendered.blob, locale);
    const scaled = fitDimensions(width, height, 480, 315);

    cardChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        keepLines: true,
        spacing: { before: 80, after: 0 },
        shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
        border: {
          top: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0', space: 4 },
          right: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0', space: 4 },
          bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0', space: 4 },
          left: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0', space: 4 },
        },
        children: [
          new ImageRun({
            data: bytes,
            type: 'png',
            transformation: {
              width: scaled.width,
              height: scaled.height,
            },
          }),
        ],
      }),
    );

    children.push(
      new Table({
        width: { size: CONTENT_WIDTH_TWIP, type: WidthType.DXA },
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: CONTENT_WIDTH_TWIP, type: WidthType.DXA },
                shading: { type: ShadingType.CLEAR, fill: 'FFFFFF' },
                margins: { top: 180, bottom: 180, left: 200, right: 200 },
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                  right: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                  bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                  left: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
                },
                children: cardChildren,
              }),
            ],
          }),
        ],
      }),
    );

    // 步骤卡片之间的间隔段落（防止 Word/WPS 自动合并相邻表格）
    if (i < steps.length - 1) {
      children.push(
        new Paragraph({
          spacing: { before: 0, after: 180 },
          children: [new TextRun({ text: '', size: 8, font: DOCX_FONT })],
        }),
      );
    }
  }

  const doc = new Document({
    creator: 'AutoSOP',
    title: session.title,
    description: session.description || t(locale, 'doc.pageTitleSuffix'),
    styles: {
      default: {
        document: {
          run: {
            font: DOCX_FONT,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: A4_WIDTH_TWIP,
              height: A4_HEIGHT_TWIP,
            },
            margin: {
              top: MARGIN_TOP_TWIP,
              right: MARGIN_SIDE_TWIP,
              bottom: MARGIN_BOTTOM_TWIP,
              left: MARGIN_SIDE_TWIP,
              footer: 720,
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                border: {
                  top: {
                    style: BorderStyle.SINGLE,
                    size: 4,
                    color: 'E2E8F0',
                    space: 6,
                  },
                },
                children: [
                  new TextRun({
                    text: t(locale, 'doc.docxFooterPrefix'),
                    size: 16,
                    color: '94A3B8',
                    font: DOCX_FONT,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 16,
                    color: '64748B',
                    font: DOCX_FONT,
                  }),
                  new TextRun({
                    text: t(locale, 'doc.docxFooterMid'),
                    size: 16,
                    color: '94A3B8',
                    font: DOCX_FONT,
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    size: 16,
                    color: '64748B',
                    font: DOCX_FONT,
                  }),
                  ...(t(locale, 'doc.docxFooterSuffix')
                    ? [
                        new TextRun({
                          text: t(locale, 'doc.docxFooterSuffix'),
                          size: 16,
                          color: '94A3B8',
                          font: DOCX_FONT,
                        }),
                      ]
                    : []),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toArrayBuffer(doc);
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}
