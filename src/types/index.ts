export type Locale = 'zh-CN' | 'en';

export const DEFAULT_LOCALE: Locale = 'zh-CN';

export type RedactionCategory =
  | 'email'
  | 'phone'
  | 'idCard'
  | 'bankCard'
  | 'secret'
  | 'internalIp'
  | 'password';

export const REDACTION_CATEGORY_LABELS: Record<RedactionCategory, string> = {
  email: '邮箱地址',
  phone: '手机号/电话',
  idCard: '身份证号',
  bankCard: '银行卡号',
  secret: 'API 密钥/Token',
  internalIp: '内网 IP',
  password: '密码框',
};

export const REDACTION_CATEGORY_ORDER: RedactionCategory[] = [
  'email',
  'phone',
  'idCard',
  'bankCard',
  'secret',
  'internalIp',
  'password',
];

export type BlurStyle = 'blur' | 'solid';

export interface RedactionSettings {
  enabled: boolean;
  blurStyle: BlurStyle;
  categories: Record<RedactionCategory, boolean>;
}

export interface DisplayOptions {
  showPageUrl: boolean;
  showRedactionBadge: boolean;
}

export const DEFAULT_DISPLAY_OPTIONS: DisplayOptions = {
  showPageUrl: true,
  showRedactionBadge: true,
};

/** 站点打码记忆：key 为 hostname（或 local-file），value 为 CSS 选择器列表 */
export type SiteBlurMemory = Record<string, string[]>;

export function getSiteHostKey(rawUrl?: string): string {
  if (!rawUrl) return '';
  try {
    const url = new URL(rawUrl);
    if (url.protocol === 'file:') return 'local-file';
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return url.hostname;
    }
    return '';
  } catch {
    return '';
  }
}

export type AnnotationTool = 'blackout' | 'mosaic' | 'highlight' | 'arrow';

export interface RectAnnotation {
  id: string;
  type: 'blackout' | 'mosaic' | 'highlight';
  /** 归一化坐标 0..1 */
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
}

export interface ArrowAnnotation {
  id: string;
  type: 'arrow';
  /** 归一化坐标 0..1 */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
}

export type StepAnnotation = RectAnnotation | ArrowAnnotation;

export interface CropRegion {
  /** 归一化裁剪区域 0..1 */
  x: number;
  y: number;
  width: number;
  height: number;
}

export const DEFAULT_REDACTION_SETTINGS: RedactionSettings = {
  enabled: true,
  blurStyle: 'blur',
  categories: {
    email: true,
    phone: true,
    idCard: true,
    bankCard: true,
    secret: true,
    internalIp: true,
    password: true,
  },
};

export interface ElementMeta {
  tagName: string;
  text: string;
  ariaLabel?: string;
  placeholder?: string;
  role?: string;
  testId?: string;
  cssSelector?: string;
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface SessionRecord {
  id: string;
  title: string;
  description: string;
  createdAt: number;
  updatedAt: number;
  stepCount: number;
  startUrl: string;
}

export interface StepRecord {
  id: string;
  sessionId: string;
  order: number;
  title: string;
  description: string;
  pageUrl: string;
  pageTitle: string;
  timestamp: number;
  /** 归一化点击坐标 0..1（手动截图时为 null） */
  clickX: number | null;
  clickY: number | null;
  showClickMarker: boolean;
  redactionCount: number;
  screenshotBlob: Blob;
  mimeType: string;
  width: number;
  height: number;
  /** 预留给后续 Playwright .spec.ts 导出 */
  elementMeta?: ElementMeta;
  /** 非破坏性二次标注（涂黑/马赛克/高亮框/箭头） */
  annotations?: StepAnnotation[];
  /** 非破坏性裁剪区域（自由裁剪或 Smart Zoom 聚焦） */
  crop?: CropRegion | null;
}

export type RecordingStatus = 'idle' | 'recording' | 'paused';

export interface RecordingState {
  status: RecordingStatus;
  sessionId: string | null;
  tabId: number | null;
  windowId: number | null;
  stepCount: number;
  redactionEnabled: boolean;
  startedAt: number | null;
}

export const DEFAULT_RECORDING_STATE: RecordingState = {
  status: 'idle',
  sessionId: null,
  tabId: null,
  windowId: null,
  stepCount: 0,
  redactionEnabled: true,
  startedAt: null,
};

export interface CaptureStepPayload {
  title: string;
  pageUrl: string;
  pageTitle: string;
  clickX: number | null;
  clickY: number | null;
  redactionCount: number;
  elementMeta?: ElementMeta;
}

export type ExtensionMessage =
  | { type: 'START_RECORDING' }
  | { type: 'PAUSE_RECORDING' }
  | { type: 'RESUME_RECORDING' }
  | { type: 'STOP_RECORDING' }
  | { type: 'TOGGLE_REDACTION'; enabled?: boolean }
  | { type: 'UPDATE_SETTINGS'; settings: RedactionSettings }
  | { type: 'UPDATE_LOCALE'; locale: Locale }
  | { type: 'CAPTURE_STEP'; payload: CaptureStepPayload }
  | { type: 'GET_RECORDING_STATE' }
  | { type: 'GET_SITE_SELECTORS'; host: string }
  | { type: 'ADD_SITE_SELECTOR'; host: string; selector: string }
  | { type: 'REMOVE_SITE_SELECTOR'; host: string; selector: string }
  | { type: 'CLEAR_SITE_SELECTORS'; host: string }
  | { type: 'OPEN_STUDIO'; sessionId?: string }
  | { type: 'PING' }
  | {
      type: 'RECORDING_STATE_UPDATED';
      state: RecordingState;
      settings: RedactionSettings;
      siteSelectors?: string[];
      locale?: Locale;
    };

export interface ExtensionResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}
