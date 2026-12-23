import { DEFAULT_LOCALE, type Locale, type RecordingState } from '../types';
import { t } from '../core/i18n';
import { TOOLBAR_HOST_ID } from '../core/redaction/domRedactor';

export interface FloatingToolbarCallbacks {
  onTogglePause: () => void;
  onToggleRedaction: () => void;
  onTogglePicker: () => void;
  onManualCapture: () => void;
  onStop: () => void;
}

/**
 * Shadow DOM 悬浮录制控制条：
 * 样式完全隔离于宿主网页，截图前自动隐藏，不进入截图画面。
 */
export class FloatingToolbar {
  private host: HTMLDivElement | null = null;
  private shadow: ShadowRoot | null = null;
  private callbacks: FloatingToolbarCallbacks;
  private state: RecordingState;
  private locale: Locale;
  private redactionCount = 0;
  private siteSelectorCount = 0;
  private pickerActive = false;
  private pulseTimer: number | null = null;

  private barEl: HTMLElement | null = null;
  private gripEl: HTMLElement | null = null;
  private dotEl: HTMLElement | null = null;
  private stepTextEl: HTMLElement | null = null;
  private redactBadgeEl: HTMLElement | null = null;
  private redactBtnEl: HTMLButtonElement | null = null;
  private pickerBtnEl: HTMLButtonElement | null = null;
  private captureBtnEl: HTMLButtonElement | null = null;
  private pauseBtnEl: HTMLButtonElement | null = null;
  private stopBtnEl: HTMLButtonElement | null = null;
  private toastEl: HTMLElement | null = null;

  // 拖拽状态
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private dragging = false;

  constructor(
    initialState: RecordingState,
    callbacks: FloatingToolbarCallbacks,
    locale: Locale = DEFAULT_LOCALE,
  ) {
    this.state = initialState;
    this.callbacks = callbacks;
    this.locale = locale;
  }

  public mount(): void {
    if (this.host && this.host.isConnected) {
      this.setHiddenForCapture(false);
      this.render();
      return;
    }

    const existing = document.getElementById(TOOLBAR_HOST_ID);
    if (existing) existing.remove();

    const host = document.createElement('div');
    host.id = TOOLBAR_HOST_ID;
    host.style.cssText = [
      'position: fixed',
      'right: 20px',
      'bottom: 20px',
      'z-index: 2147483647',
      'margin: 0',
      'padding: 0',
      'border: 0',
      'background: transparent',
      'visibility: visible',
      'opacity: 1',
      'transition: opacity 0.1s ease',
    ].join(';');

    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        * { box-sizing: border-box; }
        .bar {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 10px 8px 12px;
          border-radius: 9999px;
          background: rgba(15, 23, 42, 0.94);
          color: #f8fafc;
          border: 1px solid rgba(148, 163, 184, 0.28);
          box-shadow: 0 12px 32px rgba(15, 23, 42, 0.35), 0 2px 6px rgba(15, 23, 42, 0.25);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          font-family: 'Noto Sans SC', 'Source Han Sans SC', 'Inter', ui-sans-serif, system-ui, sans-serif;
          font-size: 12px;
          line-height: 1;
          user-select: none;
        }
        .grip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: grab;
          padding-right: 4px;
        }
        .grip:active { cursor: grabbing; }
        .dot {
          width: 9px;
          height: 9px;
          border-radius: 9999px;
          background: #ef4444;
          box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.25);
          flex-shrink: 0;
        }
        .dot.paused {
          background: #f59e0b;
          box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.25);
        }
        .count {
          font-weight: 600;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .badge {
          padding: 4px 7px;
          border-radius: 9999px;
          background: rgba(16, 185, 129, 0.18);
          color: #6ee7b7;
          font-size: 11px;
          font-weight: 500;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .badge.off {
          background: rgba(148, 163, 184, 0.18);
          color: #cbd5e1;
        }
        .sep {
          width: 1px;
          height: 16px;
          background: rgba(148, 163, 184, 0.25);
        }
        button {
          appearance: none;
          border: 1px solid rgba(148, 163, 184, 0.25);
          background: rgba(30, 41, 59, 0.85);
          color: #f1f5f9;
          border-radius: 9999px;
          padding: 6px 10px;
          font-size: 12px;
          font-weight: 500;
          font-family: inherit;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        button:hover {
          background: rgba(51, 65, 85, 0.95);
          border-color: rgba(148, 163, 184, 0.45);
        }
        button.stop {
          background: #4f46e5;
          border-color: #6366f1;
          color: #ffffff;
          font-weight: 600;
        }
        button.stop:hover {
          background: #4338ca;
        }
        button.redact-off {
          color: #cbd5e1;
        }
        button.picker-active {
          background: rgba(79, 70, 229, 0.92);
          border-color: #818cf8;
          color: #ffffff;
        }
        .toast {
          position: absolute;
          right: 8px;
          bottom: 48px;
          padding: 5px 10px;
          border-radius: 8px;
          background: rgba(16, 185, 129, 0.95);
          color: #ffffff;
          font-family: 'Noto Sans SC', 'Source Han Sans SC', 'Inter', ui-sans-serif, system-ui, sans-serif;
          font-size: 11px;
          font-weight: 600;
          white-space: nowrap;
          box-shadow: 0 6px 16px rgba(15, 23, 42, 0.25);
          opacity: 0;
          transform: translateY(4px);
          pointer-events: none;
          transition: opacity 0.18s ease, transform 0.18s ease;
        }
        .toast.visible {
          opacity: 1;
          transform: translateY(0);
        }
      </style>
      <div class="toast" id="ms-toast"></div>
      <div class="bar" id="ms-bar" role="toolbar">
        <div class="grip" id="ms-grip">
          <span class="dot" id="ms-dot"></span>
          <span class="count" id="ms-step-text"></span>
        </div>
        <span class="badge" id="ms-redact-badge"></span>
        <span class="sep"></span>
        <button type="button" id="ms-btn-redact"></button>
        <button type="button" id="ms-btn-picker"></button>
        <button type="button" id="ms-btn-capture"></button>
        <button type="button" id="ms-btn-pause"></button>
        <button type="button" class="stop" id="ms-btn-stop"></button>
      </div>
    `;

    this.barEl = shadow.getElementById('ms-bar');
    this.gripEl = shadow.getElementById('ms-grip');
    this.dotEl = shadow.getElementById('ms-dot');
    this.stepTextEl = shadow.getElementById('ms-step-text');
    this.redactBadgeEl = shadow.getElementById('ms-redact-badge');
    this.redactBtnEl = shadow.getElementById('ms-btn-redact') as HTMLButtonElement;
    this.pickerBtnEl = shadow.getElementById('ms-btn-picker') as HTMLButtonElement;
    this.captureBtnEl = shadow.getElementById('ms-btn-capture') as HTMLButtonElement;
    this.pauseBtnEl = shadow.getElementById('ms-btn-pause') as HTMLButtonElement;
    this.stopBtnEl = shadow.getElementById('ms-btn-stop') as HTMLButtonElement;
    this.toastEl = shadow.getElementById('ms-toast');

    const grip = this.gripEl!;
    const captureBtn = this.captureBtnEl;
    const stopBtn = this.stopBtnEl;

    this.redactBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onToggleRedaction();
    });
    this.pickerBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onTogglePicker();
    });
    captureBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onManualCapture();
    });
    this.pauseBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onTogglePause();
    });
    stopBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onStop();
    });

    grip.addEventListener('pointerdown', (e) => {
      if (!this.host) return;
      this.dragging = true;
      const rect = this.host.getBoundingClientRect();
      this.dragOffsetX = e.clientX - rect.left;
      this.dragOffsetY = e.clientY - rect.top;
      this.host.style.right = 'auto';
      this.host.style.bottom = 'auto';
      this.host.style.left = `${rect.left}px`;
      this.host.style.top = `${rect.top}px`;
      grip.setPointerCapture(e.pointerId);
      e.stopPropagation();
    });
    grip.addEventListener('pointermove', (e) => {
      if (!this.dragging || !this.host) return;
      const maxX = Math.max(8, window.innerWidth - this.host.offsetWidth - 8);
      const maxY = Math.max(8, window.innerHeight - this.host.offsetHeight - 8);
      const left = Math.min(maxX, Math.max(8, e.clientX - this.dragOffsetX));
      const top = Math.min(maxY, Math.max(8, e.clientY - this.dragOffsetY));
      this.host.style.left = `${left}px`;
      this.host.style.top = `${top}px`;
    });
    grip.addEventListener('pointerup', (e) => {
      this.dragging = false;
      try {
        grip.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    });

    (document.documentElement || document.body).appendChild(host);
    this.host = host;
    this.shadow = shadow;
    this.render();
  }

  public ensureMounted(): void {
    if (!this.host || !this.host.isConnected) {
      this.mount();
    }
    this.setHiddenForCapture(false);
  }

  public updateState(state: RecordingState): void {
    this.state = state;
    this.render();
  }

  public updateRedactionCount(count: number): void {
    this.redactionCount = count;
    this.render();
  }

  public updateSiteSelectorCount(count: number): void {
    this.siteSelectorCount = count;
    this.render();
  }

  public setPickerActive(active: boolean): void {
    this.pickerActive = active;
    this.render();
  }

  public setHiddenForCapture(hidden: boolean): void {
    if (!this.host) return;
    if (hidden) {
      this.host.style.visibility = 'hidden';
      this.host.style.opacity = '0';
    } else {
      this.host.style.visibility = 'visible';
      this.host.style.opacity = '1';
    }
  }

  public showToast(text: string): void {
    if (!this.toastEl) return;
    this.toastEl.textContent = text;
    this.toastEl.classList.add('visible');
    if (this.pulseTimer !== null) {
      window.clearTimeout(this.pulseTimer);
    }
    this.pulseTimer = window.setTimeout(() => {
      this.toastEl?.classList.remove('visible');
      this.pulseTimer = null;
    }, 1400);
  }

  public setLocale(locale: Locale): void {
    this.locale = locale;
    this.render();
  }

  public showCapturePulse(stepNumber: number): void {
    this.showToast(t(this.locale, 'toolbar.toastCaptured', { num: stepNumber }));
  }

  private render(): void {
    if (
      !this.dotEl ||
      !this.stepTextEl ||
      !this.redactBadgeEl ||
      !this.redactBtnEl ||
      !this.pickerBtnEl ||
      !this.captureBtnEl ||
      !this.pauseBtnEl ||
      !this.stopBtnEl
    ) {
      return;
    }
    this.barEl?.setAttribute('aria-label', t(this.locale, 'toolbar.ariaLabel'));
    this.gripEl?.setAttribute('title', t(this.locale, 'toolbar.gripTitle'));
    this.pickerBtnEl.setAttribute('title', t(this.locale, 'toolbar.pickBlurTitle'));

    const isPaused = this.state.status === 'paused';
    this.dotEl.classList.toggle('paused', isPaused);
    this.stepTextEl.textContent = isPaused
      ? t(this.locale, 'toolbar.pausedCount', { count: this.state.stepCount })
      : t(this.locale, 'toolbar.stepCount', { count: this.state.stepCount });

    if (this.state.redactionEnabled) {
      this.redactBadgeEl.textContent = t(this.locale, 'toolbar.redactionCount', {
        count: this.redactionCount,
      });
      this.redactBadgeEl.classList.remove('off');
      this.redactBtnEl.textContent = t(this.locale, 'toolbar.hideMasks');
      this.redactBtnEl.classList.remove('redact-off');
    } else {
      this.redactBadgeEl.textContent = t(this.locale, 'toolbar.redactionOff');
      this.redactBadgeEl.classList.add('off');
      this.redactBtnEl.textContent = t(this.locale, 'toolbar.showMasks');
      this.redactBtnEl.classList.add('redact-off');
    }

    if (this.pickerActive) {
      this.pickerBtnEl.textContent = t(this.locale, 'toolbar.exitPick');
      this.pickerBtnEl.classList.add('picker-active');
    } else {
      this.pickerBtnEl.textContent =
        this.siteSelectorCount > 0
          ? t(this.locale, 'toolbar.pickBlurWithCount', { count: this.siteSelectorCount })
          : t(this.locale, 'toolbar.pickBlur');
      this.pickerBtnEl.classList.remove('picker-active');
    }

    this.captureBtnEl.textContent = t(this.locale, 'toolbar.manualSnap');
    this.pauseBtnEl.textContent = isPaused
      ? t(this.locale, 'toolbar.resume')
      : t(this.locale, 'toolbar.pause');
    this.stopBtnEl.textContent = t(this.locale, 'toolbar.done');
  }

  public destroy(): void {
    if (this.pulseTimer !== null) {
      window.clearTimeout(this.pulseTimer);
      this.pulseTimer = null;
    }
    if (this.host) {
      this.host.remove();
      this.host = null;
    }
    this.shadow = null;
    this.barEl = null;
    this.gripEl = null;
    this.dotEl = null;
    this.stepTextEl = null;
    this.redactBadgeEl = null;
    this.redactBtnEl = null;
    this.pickerBtnEl = null;
    this.captureBtnEl = null;
    this.pauseBtnEl = null;
    this.stopBtnEl = null;
    this.toastEl = null;
  }
}
