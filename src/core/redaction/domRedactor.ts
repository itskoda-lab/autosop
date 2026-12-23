import type { RedactionSettings } from '../../types';
import { findSensitiveMatches } from './detectors';

export const REDACTION_HOST_ID = 'maskstep-redaction-host';
export const TOOLBAR_HOST_ID = 'maskstep-toolbar-host';
export const PICKER_HOST_ID = 'maskstep-picker-host';

const SKIPPED_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEMPLATE',
  'META',
  'LINK',
  'HEAD',
  'TEXTAREA',
  'OPTION',
  'SVG',
  'PATH',
  'DEFS',
]);

const SENSITIVE_AUTOCOMPLETE = new Set([
  'cc-number',
  'cc-csc',
  'cc-exp',
  'current-password',
  'new-password',
  'one-time-code',
]);

interface OverlayRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function isRectInViewport(rect: DOMRect | DOMRectReadOnly, vw: number, vh: number): boolean {
  if (rect.width <= 0 || rect.height <= 0) return false;
  return rect.bottom > 0 && rect.right > 0 && rect.top < vh && rect.left < vw;
}

function padAndClampRect(
  rect: DOMRect | DOMRectReadOnly,
  vw: number,
  vh: number,
  padding = 2,
): OverlayRect | null {
  const left = Math.max(0, rect.left - padding);
  const top = Math.max(0, rect.top - padding);
  const right = Math.min(vw, rect.right + padding);
  const bottom = Math.min(vh, rect.bottom + padding);
  const width = right - left;
  const height = bottom - top;
  if (width < 4 || height < 4) return null;
  return { left, top, width, height };
}

function isInsideOwnHosts(node: Node | null): boolean {
  let curr: Node | null = node;
  while (curr) {
    if (curr instanceof Element) {
      if (
        curr.id === REDACTION_HOST_ID ||
        curr.id === TOOLBAR_HOST_ID ||
        curr.id === PICKER_HOST_ID
      ) {
        return true;
      }
    }
    if (curr instanceof ShadowRoot) {
      curr = curr.host;
      continue;
    }
    curr = curr.parentNode;
  }
  return false;
}

function isElementHidden(el: Element): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.hidden) return true;
  const style = window.getComputedStyle(el);
  return (
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    parseFloat(style.opacity || '1') === 0
  );
}

/**
 * 无损实时打码遮罩引擎：
 * 绝不修改宿主页面 DOM 文本节点（兼容 React / Vue 虚拟 DOM），
 * 仅使用 TreeWalker + Range.getClientRects() 读取敏感文字屏幕坐标，
 * 在顶层 Shadow DOM 容器中覆盖毛玻璃/纯色遮罩层。
 */
export class DomRedactor {
  private settings: RedactionSettings;
  private host: HTMLDivElement | null = null;
  private shadow: ShadowRoot | null = null;
  private layer: HTMLDivElement | null = null;
  private observer: MutationObserver | null = null;
  private scanTimer: number | null = null;
  private started = false;
  private lastCount = 0;
  private manualSelectors: string[] = [];
  private onCountChange?: (count: number) => void;

  private readonly handleScheduleScan = () => {
    this.scheduleScan(80);
  };

  constructor(settings: RedactionSettings, onCountChange?: (count: number) => void) {
    this.settings = {
      ...settings,
      categories: { ...settings.categories },
    };
    this.onCountChange = onCountChange;
  }

  private ensureHost(): HTMLDivElement {
    if (this.host && this.host.isConnected && this.layer) {
      return this.layer;
    }
    const existing = document.getElementById(REDACTION_HOST_ID);
    if (existing) existing.remove();

    const host = document.createElement('div');
    host.id = REDACTION_HOST_ID;
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = [
      'position: fixed',
      'inset: 0',
      'width: 100vw',
      'height: 100vh',
      'pointer-events: none',
      'z-index: 2147483646',
      'margin: 0',
      'padding: 0',
      'border: 0',
      'background: transparent',
      'overflow: hidden',
    ].join(';');

    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      .ms-layer {
        position: fixed;
        inset: 0;
        pointer-events: none;
        overflow: hidden;
      }
      .ms-mask {
        position: fixed;
        pointer-events: none;
        box-sizing: border-box;
        border-radius: 4px;
      }
      .ms-mask--blur {
        backdrop-filter: blur(10px) saturate(0.6);
        -webkit-backdrop-filter: blur(10px) saturate(0.6);
        background: rgba(100, 116, 139, 0.34);
        box-shadow: inset 0 0 0 1px rgba(148, 163, 184, 0.35);
      }
      .ms-mask--solid {
        background: #0f172a;
        box-shadow: inset 0 0 0 1px rgba(51, 65, 85, 0.8);
      }
    `;
    const layer = document.createElement('div');
    layer.className = 'ms-layer';
    shadow.appendChild(style);
    shadow.appendChild(layer);

    (document.documentElement || document.body).appendChild(host);
    this.host = host;
    this.shadow = shadow;
    this.layer = layer;
    return layer;
  }

  public start(): void {
    if (this.started) {
      this.scanNow();
      return;
    }
    this.started = true;
    this.ensureHost();

    this.observer = new MutationObserver((mutations) => {
      const hasExternalMutation = mutations.some((m) => !isInsideOwnHosts(m.target));
      if (hasExternalMutation) {
        this.scheduleScan(120);
      }
    });
    if (document.body) {
      this.observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['style', 'class', 'hidden', 'type', 'value'],
      });
    }

    window.addEventListener('scroll', this.handleScheduleScan, { capture: true, passive: true });
    window.addEventListener('resize', this.handleScheduleScan, { passive: true });
    window.addEventListener('input', this.handleScheduleScan, { capture: true, passive: true });
    this.scanNow();
  }

  public updateSettings(settings: RedactionSettings): void {
    this.settings = {
      ...settings,
      categories: { ...settings.categories },
    };
    this.scanNow();
  }

  public setManualSelectors(selectors: string[]): void {
    this.manualSelectors = Array.from(
      new Set(selectors.map((s) => s.trim()).filter(Boolean)),
    );
    this.scanNow();
  }

  public getManualSelectors(): string[] {
    return [...this.manualSelectors];
  }

  public getLastCount(): number {
    return this.lastCount;
  }

  public scheduleScan(delayMs = 100): void {
    if (!this.started) return;
    if (this.scanTimer !== null) return;
    this.scanTimer = window.setTimeout(() => {
      this.scanTimer = null;
      this.scanNow();
    }, delayMs);
  }

  public scanNow(): number {
    const layer = this.ensureHost();
    layer.textContent = '';

    if (!this.settings.enabled || !document.body) {
      this.updateCount(0);
      return 0;
    }

    const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
    const vh = window.innerHeight || document.documentElement.clientHeight || 720;
    const rects: OverlayRect[] = [];
    let matchCount = 0;

    // 1. 扫描当前视口内的文本节点（不改动 DOM）
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (
          parent.id === REDACTION_HOST_ID ||
          parent.id === TOOLBAR_HOST_ID ||
          parent.id === PICKER_HOST_ID
        ) {
          return NodeFilter.FILTER_REJECT;
        }
        if (SKIPPED_TAGS.has(parent.tagName)) {
          return NodeFilter.FILTER_REJECT;
        }
        if (!node.nodeValue || node.nodeValue.trim().length < 4) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    let current: Node | null;
    while ((current = walker.nextNode()) !== null) {
      const parent = current.parentElement;
      if (!parent || isInsideOwnHosts(parent) || isElementHidden(parent)) continue;
      const parentRect = parent.getBoundingClientRect();
      if (!isRectInViewport(parentRect, vw, vh)) continue;

      const text = current.nodeValue ?? '';
      const matches = findSensitiveMatches(text, this.settings.categories);
      if (matches.length === 0) continue;

      for (const match of matches) {
        try {
          const range = document.createRange();
          range.setStart(current, match.start);
          range.setEnd(current, match.end);
          if (typeof range.getClientRects === 'function') {
            const clientRects = range.getClientRects();
            let added = false;
            for (let i = 0; i < clientRects.length; i++) {
              const r = clientRects[i];
              if (!isRectInViewport(r, vw, vh)) continue;
              const clamped = padAndClampRect(r, vw, vh, 2);
              if (clamped) {
                rects.push(clamped);
                added = true;
              }
            }
            if (added) {
              matchCount += 1;
            }
          }
        } catch {
          // 忽略 DOM 在扫描瞬间变化导致的 Range 边界异常
        }
      }
    }

    // 2. 扫描输入框与多行文本框（密码框 / 敏感 autocomplete / 含敏感值）
    const fields = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      'input, textarea',
    );
    for (const field of fields) {
      if (isInsideOwnHosts(field) || isElementHidden(field)) continue;
      if (field instanceof HTMLInputElement) {
        const t = (field.type || 'text').toLowerCase();
        if (['hidden', 'button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'color', 'file'].includes(t)) {
          continue;
        }
      }

      const rect = field.getBoundingClientRect();
      if (!isRectInViewport(rect, vw, vh)) continue;

      let shouldMask = false;
      const autocomplete = (field.getAttribute('autocomplete') || '').toLowerCase();
      if (field instanceof HTMLInputElement && field.type.toLowerCase() === 'password') {
        if (this.settings.categories.password) shouldMask = true;
      } else if (SENSITIVE_AUTOCOMPLETE.has(autocomplete) && this.settings.categories.password) {
        shouldMask = true;
      } else if (field.value) {
        const matches = findSensitiveMatches(field.value, this.settings.categories);
        if (matches.length > 0) shouldMask = true;
      }

      if (shouldMask) {
        const clamped = padAndClampRect(rect, vw, vh, 1);
        if (clamped) {
          rects.push(clamped);
          matchCount += 1;
        }
      }
    }

    // 2.5 扫描手动点选并按站点记忆的 CSS 选择器元素
    if (this.manualSelectors.length > 0) {
      const seenElements = new Set<Element>();
      for (const selector of this.manualSelectors) {
        let matched: NodeListOf<Element>;
        try {
          matched = document.querySelectorAll(selector);
        } catch {
          continue;
        }
        for (const el of matched) {
          if (seenElements.has(el) || isInsideOwnHosts(el) || isElementHidden(el)) {
            continue;
          }
          const rect = el.getBoundingClientRect();
          if (!isRectInViewport(rect, vw, vh)) continue;
          const clamped = padAndClampRect(rect, vw, vh, 2);
          if (clamped) {
            seenElements.add(el);
            rects.push(clamped);
            matchCount += 1;
          }
        }
      }
    }

    // 3. 批量挂载遮罩层元素到 Shadow DOM
    const frag = document.createDocumentFragment();
    const styleClass =
      this.settings.blurStyle === 'solid' ? 'ms-mask ms-mask--solid' : 'ms-mask ms-mask--blur';

    for (const r of rects) {
      const box = document.createElement('div');
      box.className = styleClass;
      box.style.left = `${r.left}px`;
      box.style.top = `${r.top}px`;
      box.style.width = `${r.width}px`;
      box.style.height = `${r.height}px`;
      frag.appendChild(box);
    }

    layer.appendChild(frag);
    this.updateCount(matchCount);
    return matchCount;
  }

  private updateCount(count: number): void {
    this.lastCount = count;
    if (this.onCountChange) {
      this.onCountChange(count);
    }
  }

  public destroy(): void {
    this.started = false;
    if (this.scanTimer !== null) {
      window.clearTimeout(this.scanTimer);
      this.scanTimer = null;
    }
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    window.removeEventListener('scroll', this.handleScheduleScan, { capture: true });
    window.removeEventListener('resize', this.handleScheduleScan);
    window.removeEventListener('input', this.handleScheduleScan, { capture: true });
    if (this.host) {
      this.host.remove();
      this.host = null;
    }
    this.shadow = null;
    this.layer = null;
    this.lastCount = 0;
  }
}
