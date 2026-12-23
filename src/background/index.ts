import {
  DEFAULT_RECORDING_STATE,
  getSiteHostKey,
  type CaptureStepPayload,
  type ExtensionMessage,
  type ExtensionResponse,
  type RecordingState,
  type RedactionSettings,
} from '../types';
import { addStep, createSession } from '../core/storage/db';
import {
  addSiteSelector,
  clearSiteSelectors,
  getLocale,
  getRecordingState,
  getRedactionSettings,
  getSiteSelectors,
  removeSiteSelector,
  resetRecordingState,
  saveLocale,
  saveRecordingState,
  saveRedactionSettings,
} from '../core/storage/settings';
import { t } from '../core/i18n';
import { sanitizeText, sanitizeUrl } from '../core/redaction/textSanitizer';

const MIN_CAPTURE_INTERVAL_MS = 550;
let lastCaptureTimestamp = 0;
let captureQueue: Promise<unknown> = Promise.resolve();

function isRestrictedUrl(url?: string): boolean {
  if (!url) return true;
  return (
    url.startsWith('chrome://') ||
    url.startsWith('edge://') ||
    url.startsWith('about:') ||
    url.startsWith('chrome-extension://') ||
    url.startsWith('extension://') ||
    url.startsWith('https://chrome.google.com/webstore') ||
    url.startsWith('https://chromewebstore.google.com') ||
    url.startsWith('https://microsoftedge.microsoft.com/addons')
  );
}

async function updateBadge(state: RecordingState): Promise<void> {
  try {
    if (state.status === 'recording') {
      const label = state.stepCount > 0 ? String(state.stepCount) : 'REC';
      await chrome.action.setBadgeText({ text: label });
      await chrome.action.setBadgeBackgroundColor({ color: '#ef4444' });
    } else if (state.status === 'paused') {
      await chrome.action.setBadgeText({ text: 'II' });
      await chrome.action.setBadgeBackgroundColor({ color: '#f59e0b' });
    } else {
      await chrome.action.setBadgeText({ text: '' });
    }
  } catch {
    // ignore badge errors in edge cases
  }
}

async function sendToTab(tabId: number, message: ExtensionMessage): Promise<boolean> {
  try {
    await chrome.tabs.sendMessage(tabId, message);
    return true;
  } catch {
    return false;
  }
}

async function ensureContentScript(tabId: number): Promise<boolean> {
  const alive = await sendToTab(tabId, { type: 'PING' });
  if (alive) return true;
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js'],
    });
    return true;
  } catch {
    return false;
  }
}

async function broadcastStateToTab(
  state: RecordingState,
  settings: RedactionSettings,
  explicitSelectors?: string[],
): Promise<void> {
  if (state.tabId === null) return;
  let siteSelectors = explicitSelectors;
  if (!siteSelectors) {
    try {
      const tab = await chrome.tabs.get(state.tabId);
      const host = getSiteHostKey(tab.url);
      if (host) {
        siteSelectors = await getSiteSelectors(host);
      }
    } catch {
      siteSelectors = undefined;
    }
  }
  const locale = await getLocale();
  await sendToTab(state.tabId, {
    type: 'RECORDING_STATE_UPDATED',
    state,
    settings,
    siteSelectors,
    locale,
  });
}

async function notifyHostIfRecording(host: string, selectors: string[]): Promise<void> {
  const state = await getRecordingState();
  if (state.status === 'idle' || state.tabId === null) return;
  try {
    const tab = await chrome.tabs.get(state.tabId);
    if (getSiteHostKey(tab.url) === host) {
      const settings = await getRedactionSettings();
      await broadcastStateToTab(state, settings, selectors);
    }
  } catch {
    // ignore closed tab
  }
}

async function attachRecordingToTab(tabId: number, tabUrl?: string): Promise<void> {
  const state = await getRecordingState();
  if (state.status === 'idle') return;
  if (isRestrictedUrl(tabUrl)) return;

  const settings = await getRedactionSettings();
  if (state.tabId !== null && state.tabId !== tabId) {
    await sendToTab(state.tabId, {
      type: 'RECORDING_STATE_UPDATED',
      state: { ...DEFAULT_RECORDING_STATE },
      settings,
      siteSelectors: [],
    });
  }

  const nextState: RecordingState =
    state.tabId === tabId ? state : { ...state, tabId };
  if (state.tabId !== tabId) {
    await saveRecordingState(nextState);
  }

  const injected = await ensureContentScript(tabId);
  if (injected) {
    await broadcastStateToTab(nextState, settings);
  }
}

function enqueueCapture<T>(task: () => Promise<T>): Promise<T> {
  const run = captureQueue.then(async () => {
    const elapsed = Date.now() - lastCaptureTimestamp;
    if (elapsed < MIN_CAPTURE_INTERVAL_MS) {
      await new Promise((r) => setTimeout(r, MIN_CAPTURE_INTERVAL_MS - elapsed));
    }
    const result = await task();
    lastCaptureTimestamp = Date.now();
    return result;
  });
  captureQueue = run.catch(() => undefined);
  return run;
}

async function dataUrlToCompressedBlob(
  dataUrl: string,
): Promise<{ blob: Blob; mimeType: string; width: number; height: number }> {
  const res = await fetch(dataUrl);
  const pngBlob = await res.blob();

  try {
    if (typeof createImageBitmap === 'function' && typeof OffscreenCanvas !== 'undefined') {
      const bitmap = await createImageBitmap(pngBlob);
      const width = bitmap.width;
      const height = bitmap.height;
      const canvas = new OffscreenCanvas(width, height);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        const webpBlob = await canvas.convertToBlob({
          type: 'image/webp',
          quality: 0.88,
        });
        if (webpBlob.size > 0 && webpBlob.size < pngBlob.size) {
          return { blob: webpBlob, mimeType: 'image/webp', width, height };
        }
      } else {
        bitmap.close();
      }
      return { blob: pngBlob, mimeType: 'image/png', width, height };
    }
  } catch {
    // 降级为原始 PNG Blob
  }

  return { blob: pngBlob, mimeType: 'image/png', width: 0, height: 0 };
}

async function openStudioTab(sessionId?: string): Promise<void> {
  const targetUrl = chrome.runtime.getURL(
    sessionId ? `studio.html?session=${encodeURIComponent(sessionId)}` : 'studio.html',
  );
  const baseUrl = chrome.runtime.getURL('studio.html');
  const existingTabs = await chrome.tabs.query({ url: `${baseUrl}*` });
  if (existingTabs.length > 0 && existingTabs[0].id !== undefined) {
    const tab = existingTabs[0];
    await chrome.tabs.update(tab.id!, { url: targetUrl, active: true });
    if (tab.windowId !== undefined) {
      await chrome.windows.update(tab.windowId, { focused: true });
    }
    return;
  }
  await chrome.tabs.create({ url: targetUrl });
}

async function handleStartRecording(): Promise<ExtensionResponse<{ state: RecordingState }>> {
  const locale = await getLocale();
  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!activeTab || activeTab.id === undefined || activeTab.windowId === undefined) {
    return { ok: false, error: t(locale, 'bg.noActiveTab') };
  }

  if (isRestrictedUrl(activeTab.url)) {
    return {
      ok: false,
      error: t(locale, 'bg.restrictedUrl'),
    };
  }

  if (activeTab.url?.startsWith('file://')) {
    const injected = await ensureContentScript(activeTab.id);
    if (!injected) {
      return {
        ok: false,
        error: t(locale, 'bg.filePermissionError'),
      };
    }
  } else {
    const injected = await ensureContentScript(activeTab.id);
    if (!injected) {
      return {
        ok: false,
        error: t(locale, 'bg.injectFailed'),
      };
    }
  }

  const settings = await getRedactionSettings();
  const safeTitle = sanitizeText(
    activeTab.title || t(locale, 'bg.newGuide'),
    settings.categories,
    locale,
  );
  const safeUrl = sanitizeUrl(activeTab.url || '', settings.categories, locale);
  const session = await createSession({
    title: safeTitle,
    startUrl: safeUrl,
    locale,
  });

  const state: RecordingState = {
    status: 'recording',
    sessionId: session.id,
    tabId: activeTab.id,
    windowId: activeTab.windowId,
    stepCount: 0,
    redactionEnabled: settings.enabled,
    startedAt: Date.now(),
  };

  await saveRecordingState(state);
  await updateBadge(state);
  await broadcastStateToTab(state, settings);
  return { ok: true, data: { state } };
}

async function handleCaptureStep(
  payload: CaptureStepPayload,
  senderTab?: chrome.tabs.Tab,
): Promise<ExtensionResponse<{ stepNumber: number; state: RecordingState }>> {
  const locale = await getLocale();
  const state = await getRecordingState();
  if (state.status !== 'recording' || !state.sessionId) {
    return { ok: false, error: t(locale, 'bg.notRecording') };
  }
  const windowId = senderTab?.windowId ?? state.windowId;
  if (windowId === null) {
    return { ok: false, error: t(locale, 'bg.noWindow') };
  }

  const image = await enqueueCapture(async () => {
    const dataUrl = await chrome.tabs.captureVisibleTab(windowId, { format: 'png' });
    return dataUrlToCompressedBlob(dataUrl);
  });

  const step = await addStep({
    sessionId: state.sessionId,
    title: payload.title,
    description: '',
    pageUrl: payload.pageUrl,
    pageTitle: payload.pageTitle,
    timestamp: Date.now(),
    clickX: payload.clickX,
    clickY: payload.clickY,
    showClickMarker: payload.clickX !== null && payload.clickY !== null,
    redactionCount: payload.redactionCount,
    screenshotBlob: image.blob,
    mimeType: image.mimeType,
    width: image.width,
    height: image.height,
    elementMeta: payload.elementMeta,
  });

  const updatedState: RecordingState = {
    ...state,
    stepCount: step.order + 1,
  };
  await saveRecordingState(updatedState);
  await updateBadge(updatedState);

  return {
    ok: true,
    data: {
      stepNumber: step.order + 1,
      state: updatedState,
    },
  };
}

async function handleStopRecording(): Promise<ExtensionResponse<{ sessionId: string | null }>> {
  const prevState = await getRecordingState();
  const settings = await getRedactionSettings();
  const idleState = await resetRecordingState();
  await updateBadge(idleState);

  if (prevState.tabId !== null) {
    await sendToTab(prevState.tabId, {
      type: 'RECORDING_STATE_UPDATED',
      state: idleState,
      settings,
    });
  }

  await openStudioTab(prevState.sessionId ?? undefined);
  return { ok: true, data: { sessionId: prevState.sessionId } };
}

chrome.runtime.onInstalled.addListener(() => {
  void getRecordingState().then((state) => updateBadge(state));
});

chrome.tabs.onRemoved.addListener((tabId) => {
  void getRecordingState().then(async (state) => {
    if (state.tabId === tabId && state.status !== 'idle') {
      const idle = await resetRecordingState();
      await updateBadge(idle);
    }
  });
});

// 同标签页跳转或刷新完成后，确保内容脚本存在并重新挂载悬浮控制条与站点打码记忆
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete') return;
  void getRecordingState().then(async (state) => {
    if (state.status === 'idle' || state.tabId !== tabId) return;
    if (isRestrictedUrl(tab.url)) return;
    await attachRecordingToTab(tabId, tab.url);
  });
});

// 新标签页跳转（如 target="_blank"）或同窗口切换标签页时，自动将录制条跟随到新标签页
chrome.tabs.onActivated.addListener(({ tabId, windowId }) => {
  void getRecordingState().then(async (state) => {
    if (state.status === 'idle' || state.windowId !== windowId) return;
    try {
      const tab = await chrome.tabs.get(tabId);
      if (isRestrictedUrl(tab.url)) return;
      await attachRecordingToTab(tabId, tab.url);
    } catch {
      // ignore inaccessible tab
    }
  });
});

chrome.runtime.onMessage.addListener(
  (message: ExtensionMessage, sender, sendResponse: (res: ExtensionResponse) => void) => {
    const handle = async (): Promise<ExtensionResponse> => {
      switch (message.type) {
        case 'START_RECORDING':
          return handleStartRecording();

        case 'PAUSE_RECORDING': {
          const state = await getRecordingState();
          if (state.status !== 'recording') return { ok: true, data: { state } };
          const next: RecordingState = { ...state, status: 'paused' };
          await saveRecordingState(next);
          await updateBadge(next);
          const settings = await getRedactionSettings();
          await broadcastStateToTab(next, settings);
          return { ok: true, data: { state: next } };
        }

        case 'RESUME_RECORDING': {
          const state = await getRecordingState();
          if (state.status !== 'paused') return { ok: true, data: { state } };
          const next: RecordingState = { ...state, status: 'recording' };
          await saveRecordingState(next);
          await updateBadge(next);
          const settings = await getRedactionSettings();
          await broadcastStateToTab(next, settings);
          return { ok: true, data: { state: next } };
        }

        case 'TOGGLE_REDACTION': {
          const state = await getRecordingState();
          const settings = await getRedactionSettings();
          const nextEnabled =
            typeof message.enabled === 'boolean' ? message.enabled : !state.redactionEnabled;
          const next: RecordingState = { ...state, redactionEnabled: nextEnabled };
          await saveRecordingState(next);
          await broadcastStateToTab(next, settings);
          return { ok: true, data: { state: next } };
        }

        case 'UPDATE_SETTINGS': {
          await saveRedactionSettings(message.settings);
          const state = await getRecordingState();
          const next: RecordingState = {
            ...state,
            redactionEnabled:
              state.status === 'idle' ? message.settings.enabled : state.redactionEnabled,
          };
          await saveRecordingState(next);
          if (next.tabId !== null && next.status !== 'idle') {
            await broadcastStateToTab(next, message.settings);
          }
          return { ok: true, data: { settings: message.settings, state: next } };
        }

        case 'UPDATE_LOCALE': {
          await saveLocale(message.locale);
          const state = await getRecordingState();
          if (state.tabId !== null && state.status !== 'idle') {
            await sendToTab(state.tabId, {
              type: 'UPDATE_LOCALE',
              locale: message.locale,
            });
          }
          return { ok: true, data: { locale: message.locale } };
        }

        case 'CAPTURE_STEP':
          return handleCaptureStep(message.payload, sender.tab);

        case 'STOP_RECORDING':
          return handleStopRecording();

        case 'GET_RECORDING_STATE': {
          const locale = await getLocale();
          let state = await getRecordingState();
          const settings = await getRedactionSettings();
          let isCurrentTab =
            sender.tab?.id !== undefined && state.tabId === sender.tab.id;

          // 处理新标签页 content.js 先于 onActivated 执行的竞态：自动将录制会话跟随到当前活动标签页
          if (
            !isCurrentTab &&
            state.status !== 'idle' &&
            sender.tab?.id !== undefined &&
            sender.tab.windowId === state.windowId &&
            sender.tab.active &&
            !isRestrictedUrl(sender.tab.url)
          ) {
            if (state.tabId !== null && state.tabId !== sender.tab.id) {
              await sendToTab(state.tabId, {
                type: 'RECORDING_STATE_UPDATED',
                state: { ...DEFAULT_RECORDING_STATE },
                settings,
                siteSelectors: [],
                locale,
              });
            }
            state = { ...state, tabId: sender.tab.id };
            await saveRecordingState(state);
            isCurrentTab = true;
          }

          const host = getSiteHostKey(sender.tab?.url);
          const siteSelectors = host ? await getSiteSelectors(host) : [];
          return { ok: true, data: { state, settings, isCurrentTab, siteSelectors, locale } };
        }

        case 'GET_SITE_SELECTORS': {
          const selectors = await getSiteSelectors(message.host);
          return { ok: true, data: { selectors } };
        }

        case 'ADD_SITE_SELECTOR': {
          const selectors = await addSiteSelector(message.host, message.selector);
          await notifyHostIfRecording(message.host, selectors);
          return { ok: true, data: { selectors } };
        }

        case 'REMOVE_SITE_SELECTOR': {
          const selectors = await removeSiteSelector(message.host, message.selector);
          await notifyHostIfRecording(message.host, selectors);
          return { ok: true, data: { selectors } };
        }

        case 'CLEAR_SITE_SELECTORS': {
          await clearSiteSelectors(message.host);
          await notifyHostIfRecording(message.host, []);
          return { ok: true, data: { selectors: [] } };
        }

        case 'OPEN_STUDIO':
          await openStudioTab(message.sessionId);
          return { ok: true };

        case 'PING':
          return { ok: true, data: { alive: true } };

        default:
          return { ok: false, error: t(await getLocale(), 'bg.unknownMessage') };
      }
    };

    void handle()
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) }));
    return true;
  },
);
