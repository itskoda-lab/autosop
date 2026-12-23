import {
  DEFAULT_LOCALE,
  DEFAULT_RECORDING_STATE,
  DEFAULT_REDACTION_SETTINGS,
  getSiteHostKey,
  type CaptureStepPayload,
  type ExtensionMessage,
  type ExtensionResponse,
  type Locale,
  type RecordingState,
  type RedactionSettings,
} from '../types';
import { t } from '../core/i18n';
import { describeElement } from '../core/capture/elementDescribe';
import {
  DomRedactor,
  PICKER_HOST_ID,
  REDACTION_HOST_ID,
  TOOLBAR_HOST_ID,
} from '../core/redaction/domRedactor';
import { sanitizeText, sanitizeUrl } from '../core/redaction/textSanitizer';
import { ElementPicker } from './ElementPicker';
import { FloatingToolbar } from './FloatingToolbar';

declare global {
  interface Window {
    __MASKSTEP_CONTENT_LOADED__?: boolean;
  }
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

function isFromOwnHost(event: Event): boolean {
  const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
  for (const node of path) {
    if (node instanceof Element) {
      if (
        node.id === TOOLBAR_HOST_ID ||
        node.id === REDACTION_HOST_ID ||
        node.id === PICKER_HOST_ID
      ) {
        return true;
      }
    }
  }
  return false;
}

function sendMsg<T = unknown>(
  msg: ExtensionMessage,
  timeoutMs?: number,
  locale: Locale = DEFAULT_LOCALE,
): Promise<ExtensionResponse<T>> {
  return new Promise((resolve) => {
    let settled = false;
    let timer: number | null = null;
    const finish = (res: ExtensionResponse<T>) => {
      if (settled) return;
      settled = true;
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
      resolve(res);
    };

    if (timeoutMs && timeoutMs > 0) {
      timer = window.setTimeout(() => {
        finish({ ok: false, error: t(locale, 'err.timeout') });
      }, timeoutMs);
    }

    try {
      chrome.runtime.sendMessage(msg, (response: ExtensionResponse<T>) => {
        if (chrome.runtime.lastError) {
          finish({ ok: false, error: chrome.runtime.lastError.message });
          return;
        }
        finish(response ?? { ok: false, error: t(locale, 'err.noResponse') });
      });
    } catch (err) {
      finish({ ok: false, error: String(err) });
    }
  });
}

if (!window.__MASKSTEP_CONTENT_LOADED__) {
  window.__MASKSTEP_CONTENT_LOADED__ = true;

  let currentState: RecordingState = { ...DEFAULT_RECORDING_STATE };
  let currentLocale: Locale = DEFAULT_LOCALE;
  let currentSettings: RedactionSettings = {
    ...DEFAULT_REDACTION_SETTINGS,
    categories: { ...DEFAULT_REDACTION_SETTINGS.categories },
  };
  let siteSelectors: string[] = [];
  let redactor: DomRedactor | null = null;
  let toolbar: FloatingToolbar | null = null;
  let picker: ElementPicker | null = null;
  let captureInFlight = false;
  let lastCaptureAt = 0;

  function effectiveRedactionSettings(): RedactionSettings {
    return {
      ...currentSettings,
      enabled: currentSettings.enabled && currentState.redactionEnabled,
      categories: { ...currentSettings.categories },
    };
  }

  function removeManualSelector(selector: string, toastText: string): void {
    const host = getSiteHostKey(window.location.href);
    siteSelectors = siteSelectors.filter((s) => s !== selector);
    redactor?.setManualSelectors(siteSelectors);
    toolbar?.updateSiteSelectorCount(siteSelectors.length);
    toolbar?.showToast(toastText);

    if (host) {
      void sendMsg<{ selectors: string[] }>({
        type: 'REMOVE_SITE_SELECTOR',
        host,
        selector,
      }).then((res) => {
        if (res.ok && res.data?.selectors) {
          siteSelectors = res.data.selectors;
          redactor?.setManualSelectors(siteSelectors);
          toolbar?.updateSiteSelectorCount(siteSelectors.length);
        }
      });
    }
  }

  function ensurePicker(): ElementPicker {
    if (!picker) {
      picker = new ElementPicker({
        getManualSelectors: () => siteSelectors,
        getLocale: () => currentLocale,
        onPick: (selector) => {
          const host = getSiteHostKey(window.location.href);
          if (!siteSelectors.includes(selector)) {
            siteSelectors = [...siteSelectors, selector];
          }
          redactor?.setManualSelectors(siteSelectors);
          toolbar?.updateSiteSelectorCount(siteSelectors.length);
          toolbar?.showToast(t(currentLocale, 'toolbar.toastPicked'));

          if (host) {
            void sendMsg<{ selectors: string[] }>({
              type: 'ADD_SITE_SELECTOR',
              host,
              selector,
            }).then((res) => {
              if (res.ok && res.data?.selectors) {
                siteSelectors = res.data.selectors;
                redactor?.setManualSelectors(siteSelectors);
                toolbar?.updateSiteSelectorCount(siteSelectors.length);
              }
            });
          }
        },
        onUnpick: (selector) => {
          removeManualSelector(selector, t(currentLocale, 'toolbar.toastUnpicked'));
        },
        onExit: () => {
          toolbar?.setPickerActive(false);
        },
      });
    }
    return picker;
  }

  function togglePicker(): void {
    const p = ensurePicker();
    if (p.isActive()) {
      p.stop(false);
      toolbar?.setPickerActive(false);
    } else {
      p.start();
      toolbar?.setPickerActive(true);
    }
  }

  function applyState(
    state: RecordingState,
    settings?: RedactionSettings,
    nextSelectors?: string[],
    nextLocale?: Locale,
  ): void {
    currentState = state;
    if (nextLocale) {
      currentLocale = nextLocale;
    }
    if (settings) {
      currentSettings = {
        ...settings,
        categories: { ...settings.categories },
      };
    }
    if (Array.isArray(nextSelectors)) {
      siteSelectors = nextSelectors;
    }

    if (state.status === 'idle') {
      teardown();
      return;
    }

    if (!redactor) {
      redactor = new DomRedactor(effectiveRedactionSettings(), (count) => {
        if (currentState.status !== 'idle' && toolbar) {
          if (!document.getElementById(TOOLBAR_HOST_ID)) {
            toolbar.ensureMounted();
          }
          toolbar.updateRedactionCount(count);
        }
      });
      redactor.setManualSelectors(siteSelectors);
      redactor.start();
    } else {
      redactor.setManualSelectors(siteSelectors);
      redactor.updateSettings(effectiveRedactionSettings());
    }

    if (!toolbar) {
      toolbar = new FloatingToolbar(
        state,
        {
          onTogglePause: () => {
            const type = currentState.status === 'paused' ? 'RESUME_RECORDING' : 'PAUSE_RECORDING';
            void sendMsg({ type });
          },
          onToggleRedaction: () => {
            void sendMsg({ type: 'TOGGLE_REDACTION' });
          },
          onTogglePicker: () => {
            togglePicker();
          },
          onManualCapture: () => {
            void captureCurrentStep({
              title: t(currentLocale, 'step.manualCapture'),
              clickX: null,
              clickY: null,
            });
          },
          onStop: () => {
            void sendMsg({ type: 'STOP_RECORDING' });
          },
        },
        currentLocale,
      );
      toolbar.mount();
      toolbar.updateRedactionCount(redactor.getLastCount());
      toolbar.updateSiteSelectorCount(siteSelectors.length);
      toolbar.setPickerActive(picker?.isActive() ?? false);
    } else {
      toolbar.ensureMounted();
      toolbar.setLocale(currentLocale);
      toolbar.updateState(state);
      toolbar.updateRedactionCount(redactor.getLastCount());
      toolbar.updateSiteSelectorCount(siteSelectors.length);
    }
    picker?.refreshLocale();
  }

  function teardown(): void {
    picker?.stop(false);
    toolbar?.destroy();
    toolbar = null;
    redactor?.destroy();
    redactor = null;
  }

  async function captureCurrentStep(options: {
    title: string;
    clickX: number | null;
    clickY: number | null;
    elementMeta?: CaptureStepPayload['elementMeta'];
  }): Promise<void> {
    if (captureInFlight || currentState.status !== 'recording') return;
    captureInFlight = true;
    lastCaptureAt = Date.now();

    try {
      const activeSettings = effectiveRedactionSettings();
      let redactionCount = 0;
      if (redactor) {
        redactor.updateSettings(activeSettings);
        redactionCount = redactor.scanNow();
      }

      toolbar?.setHiddenForCapture(true);
      await nextFrame();

      const payload: CaptureStepPayload = {
        title: options.title,
        pageUrl: sanitizeUrl(window.location.href, currentSettings.categories, currentLocale),
        pageTitle: sanitizeText(
          document.title || t(currentLocale, 'step.untitledPage'),
          currentSettings.categories,
          currentLocale,
        ),
        clickX: options.clickX,
        clickY: options.clickY,
        redactionCount,
        elementMeta: options.elementMeta,
      };

      const res = await sendMsg<{ stepNumber: number; state: RecordingState }>(
        {
          type: 'CAPTURE_STEP',
          payload,
        },
        3500,
        currentLocale,
      );

      if (res.ok && res.data) {
        currentState = res.data.state;
        toolbar?.updateState(currentState);
        toolbar?.showCapturePulse(res.data.stepNumber);
      }
    } finally {
      toolbar?.setHiddenForCapture(false);
      captureInFlight = false;
    }
  }

  window.addEventListener(
    'pointerdown',
    (e: PointerEvent) => {
      if (currentState.status !== 'recording') return;
      if (picker?.isActive()) return;
      if (e.button !== 0) return;
      if (isFromOwnHost(e)) return;

      const now = Date.now();
      if (captureInFlight || now - lastCaptureAt < 400) return;

      const vw = Math.max(1, window.innerWidth || document.documentElement.clientWidth);
      const vh = Math.max(1, window.innerHeight || document.documentElement.clientHeight);
      const clickX = Math.max(0, Math.min(1, e.clientX / vw));
      const clickY = Math.max(0, Math.min(1, e.clientY / vh));

      const { title, elementMeta } = describeElement(
        e.target,
        currentSettings.categories,
        currentLocale,
      );
      void captureCurrentStep({ title, clickX, clickY, elementMeta });
    },
    { capture: true },
  );

  chrome.runtime.onMessage.addListener((message: ExtensionMessage, _sender, sendResponse) => {
    if (message.type === 'PING') {
      sendResponse({ ok: true, data: { alive: true } });
      return true;
    }
    if (message.type === 'RECORDING_STATE_UPDATED') {
      applyState(message.state, message.settings, message.siteSelectors, message.locale);
      sendResponse({ ok: true });
      return true;
    }
    if (message.type === 'UPDATE_LOCALE') {
      currentLocale = message.locale;
      toolbar?.setLocale(currentLocale);
      picker?.refreshLocale();
      sendResponse({ ok: true });
      return true;
    }
    if (message.type === 'UPDATE_SETTINGS') {
      currentSettings = {
        ...message.settings,
        categories: { ...message.settings.categories },
      };
      if (currentState.status !== 'idle' && redactor) {
        redactor.updateSettings(effectiveRedactionSettings());
      }
      sendResponse({ ok: true });
      return true;
    }
    return false;
  });

  // 同步当前标签页录制状态（兼容跨页跳转、target="_blank" 新标签页、SPA 路由与 bfcache 恢复）
  function syncWithBackground(): void {
    void sendMsg<{
      state: RecordingState;
      settings: RedactionSettings;
      isCurrentTab: boolean;
      siteSelectors?: string[];
      locale?: Locale;
    }>({
      type: 'GET_RECORDING_STATE',
    }).then((res) => {
      if (!res.ok || !res.data) return;
      if (res.data.locale) {
        currentLocale = res.data.locale;
      }
      if (res.data.isCurrentTab && res.data.state.status !== 'idle') {
        applyState(
          res.data.state,
          res.data.settings,
          res.data.siteSelectors,
          res.data.locale,
        );
      } else if (res.data.state.status === 'idle' || !res.data.isCurrentTab) {
        teardown();
      }
    });
  }

  window.addEventListener('pageshow', () => {
    captureInFlight = false;
    toolbar?.setHiddenForCapture(false);
    syncWithBackground();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      captureInFlight = false;
      syncWithBackground();
    }
  });

  syncWithBackground();
}
