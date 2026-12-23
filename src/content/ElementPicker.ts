import type { Locale } from '../types';
import { t } from '../core/i18n';
import { PICKER_HOST_ID, REDACTION_HOST_ID, TOOLBAR_HOST_ID } from '../core/redaction/domRedactor';

function escapeCssIdent(ident: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(ident);
  }
  return ident.replace(/[^a-zA-Z0-9_-]/g, '\\$&');
}

function isUniqueSelector(selector: string, target: Element): boolean {
  try {
    const list = document.querySelectorAll(selector);
    return list.length === 1 && list[0] === target;
  } catch {
    return false;
  }
}

function isLikelyDynamicClass(cls: string): boolean {
  if (!cls || cls.length > 40) return true;
  // 跳过常见 CSS-in-JS / 哈希随机类名
  if (/^(css|sc|jsx|emotion|svelte|tw)-/i.test(cls)) return true;
  if (/[0-9a-f]{6,}/i.test(cls) && !cls.includes('-')) return true;
  if (/^_[a-zA-Z0-9]{5,}$/.test(cls)) return true;
  return false;
}

export function buildPickerSelector(el: Element): string {
  if (el.id) {
    const idSel = `#${escapeCssIdent(el.id)}`;
    if (isUniqueSelector(idSel, el)) return idSel;
  }

  const testId = el.getAttribute('data-testid') || el.getAttribute('data-test-id');
  if (testId) {
    const sel = `[data-testid="${testId.replace(/"/g, '\\"')}"]`;
    if (isUniqueSelector(sel, el)) return sel;
  }

  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel && ariaLabel.length <= 60) {
    const sel = `${el.tagName.toLowerCase()}[aria-label="${ariaLabel.replace(/"/g, '\\"')}"]`;
    if (isUniqueSelector(sel, el)) return sel;
  }

  const segments: string[] = [];
  let curr: Element | null = el;
  let depth = 0;

  while (curr && curr.tagName !== 'BODY' && curr.tagName !== 'HTML' && depth < 6) {
    if (curr.id) {
      const idSeg = `#${escapeCssIdent(curr.id)}`;
      segments.unshift(idSeg);
      const joined = segments.join(' > ');
      if (isUniqueSelector(joined, el)) return joined;
      break;
    }

    const tag = curr.tagName.toLowerCase();
    let seg = tag;

    const stableClasses = Array.from(curr.classList)
      .filter((c) => !isLikelyDynamicClass(c))
      .slice(0, 2);
    if (stableClasses.length > 0) {
      seg += stableClasses.map((c) => `.${escapeCssIdent(c)}`).join('');
    }

    const parent: Element | null = curr.parentElement;
    if (parent) {
      const sameTagSiblings = Array.from(parent.children).filter(
        (c) => c.tagName === curr!.tagName,
      );
      if (sameTagSiblings.length > 1) {
        seg = `${tag}:nth-of-type(${sameTagSiblings.indexOf(curr) + 1})`;
      }
    }

    segments.unshift(seg);
    const candidate = segments.join(' > ');
    if (isUniqueSelector(candidate, el)) {
      return candidate;
    }

    curr = parent;
    depth += 1;
  }

  return segments.join(' > ');
}

function isOwnElement(el: Element | null): boolean {
  let curr: Element | null = el;
  while (curr) {
    if (
      curr.id === PICKER_HOST_ID ||
      curr.id === REDACTION_HOST_ID ||
      curr.id === TOOLBAR_HOST_ID
    ) {
      return true;
    }
    curr = curr.parentElement;
  }
  return false;
}

export function findMatchingManualSelector(
  el: Element,
  selectors: string[],
): string | null {
  if (!selectors || selectors.length === 0) return null;

  // 优先匹配直接命中的元素选择器
  for (const sel of selectors) {
    try {
      if (el.matches(sel)) return sel;
    } catch {
      // 忽略无效选择器
    }
  }

  // 其次匹配最近的祖先容器选择器
  let bestSelector: string | null = null;
  let bestDepth = Infinity;
  for (const sel of selectors) {
    try {
      const ancestor = el.closest(sel);
      if (ancestor) {
        let depth = 0;
        let curr: Element | null = el;
        while (curr && curr !== ancestor) {
          depth += 1;
          curr = curr.parentElement;
        }
        if (depth < bestDepth) {
          bestDepth = depth;
          bestSelector = sel;
        }
      }
    } catch {
      // 忽略无效选择器
    }
  }

  return bestSelector;
}

export interface ElementPickerCallbacks {
  onPick: (selector: string) => void;
  onUnpick: (selector: string) => void;
  onExit: () => void;
  getManualSelectors: () => string[];
  getLocale: () => Locale;
}

/**
 * 交互式元素点选打码器：
 * 在 Shadow DOM 层渲染悬停高亮框与提示横幅，点击目标元素后生成 CSS 选择器并阻止底层页面触发点击/跳转。
 */
export class ElementPicker {
  private active = false;
  private host: HTMLDivElement | null = null;
  private bannerEl: HTMLDivElement | null = null;
  private boxEl: HTMLDivElement | null = null;
  private labelEl: HTMLDivElement | null = null;
  private hoveredEl: Element | null = null;
  private callbacks: ElementPickerCallbacks;

  constructor(callbacks: ElementPickerCallbacks) {
    this.callbacks = callbacks;
  }

  public isActive(): boolean {
    return this.active;
  }

  private readonly handlePointerMove = (e: PointerEvent) => {
    if (!this.active || !this.boxEl || !this.labelEl) return;
    const raw = document.elementFromPoint(e.clientX, e.clientY);
    if (!raw || raw === document.documentElement || raw === document.body || isOwnElement(raw)) {
      this.hoveredEl = null;
      this.boxEl.style.display = 'none';
      this.labelEl.style.display = 'none';
      return;
    }
    this.hoveredEl = raw;
    const matchedSel = findMatchingManualSelector(raw, this.callbacks.getManualSelectors());
    let displayEl: Element = raw;
    if (matchedSel) {
      try {
        displayEl = raw.matches(matchedSel) ? raw : raw.closest(matchedSel) ?? raw;
      } catch {
        displayEl = raw;
      }
    }

    const rect = displayEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      this.boxEl.style.display = 'none';
      this.labelEl.style.display = 'none';
      return;
    }

    this.boxEl.style.display = 'block';
    this.boxEl.classList.toggle('remove', Boolean(matchedSel));
    this.boxEl.style.left = `${rect.left}px`;
    this.boxEl.style.top = `${rect.top}px`;
    this.boxEl.style.width = `${rect.width}px`;
    this.boxEl.style.height = `${rect.height}px`;

    this.labelEl.classList.toggle('remove', Boolean(matchedSel));
    const locale = this.callbacks.getLocale();
    if (matchedSel) {
      this.labelEl.textContent = t(locale, 'picker.labelRemove', { target: matchedSel });
    } else {
      const tag = raw.tagName.toLowerCase();
      const idPart = raw.id ? `#${raw.id}` : '';
      const clsPart =
        raw.classList.length > 0 ? `.${Array.from(raw.classList).slice(0, 2).join('.')}` : '';
      this.labelEl.textContent = t(locale, 'picker.labelAdd', {
        target: `${tag}${idPart}${clsPart}`,
      });
    }
    this.labelEl.style.display = 'block';
    this.labelEl.style.left = `${Math.max(8, Math.min(window.innerWidth - 260, rect.left))}px`;
    this.labelEl.style.top = `${rect.top > 34 ? rect.top - 28 : Math.min(window.innerHeight - 32, rect.bottom + 6)}px`;
  };

  private readonly handlePointerDown = (e: PointerEvent) => {
    if (!this.active) return;
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    for (const node of path) {
      if (node instanceof Element && node.id === TOOLBAR_HOST_ID) {
        return;
      }
    }
    if (e.button === 2) {
      e.preventDefault();
      e.stopImmediatePropagation();
      this.stop(true);
      return;
    }
    if (e.button !== 0) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    const target = this.hoveredEl ?? document.elementFromPoint(e.clientX, e.clientY);
    if (!target || target === document.documentElement || target === document.body || isOwnElement(target)) {
      return;
    }
    const matchedSel = findMatchingManualSelector(target, this.callbacks.getManualSelectors());
    if (matchedSel) {
      this.callbacks.onUnpick(matchedSel);
      return;
    }
    const selector = buildPickerSelector(target);
    this.callbacks.onPick(selector);
  };

  private readonly handleClickBlock = (e: MouseEvent) => {
    if (!this.active) return;
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    for (const node of path) {
      if (node instanceof Element && node.id === TOOLBAR_HOST_ID) {
        return;
      }
    }
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  private readonly handleContextMenu = (e: MouseEvent) => {
    if (!this.active) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    this.stop(true);
  };

  private readonly handleKeyDown = (e: KeyboardEvent) => {
    if (!this.active) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      this.stop(true);
    }
  };

  public start(): void {
    if (this.active) return;
    this.active = true;

    const existing = document.getElementById(PICKER_HOST_ID);
    if (existing) existing.remove();

    const host = document.createElement('div');
    host.id = PICKER_HOST_ID;
    host.style.cssText = [
      'position: fixed',
      'inset: 0',
      'width: 100vw',
      'height: 100vh',
      'pointer-events: none',
      'z-index: 2147483647',
      'margin: 0',
      'padding: 0',
      'border: 0',
      'background: transparent',
    ].join(';');

    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        .banner {
          position: fixed;
          top: 16px;
          left: 50%;
          transform: translateX(-50%);
          padding: 8px 16px;
          border-radius: 9999px;
          background: rgba(15, 23, 42, 0.94);
          color: #f8fafc;
          border: 1px solid rgba(99, 102, 241, 0.65);
          box-shadow: 0 10px 28px rgba(15, 23, 42, 0.32);
          font-family: 'Noto Sans SC', 'Source Han Sans SC', 'Inter', ui-sans-serif, system-ui, sans-serif;
          font-size: 12px;
          font-weight: 500;
          white-space: nowrap;
        }
        .box {
          position: fixed;
          display: none;
          box-sizing: border-box;
          border: 2px dashed #4f46e5;
          background: rgba(79, 70, 229, 0.16);
          border-radius: 4px;
          pointer-events: none;
        }
        .box.remove {
          border-color: #e11d48;
          background: rgba(225, 29, 72, 0.16);
        }
        .label {
          position: fixed;
          display: none;
          max-width: 280px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          padding: 3px 8px;
          border-radius: 6px;
          background: #4f46e5;
          color: #ffffff;
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          font-size: 11px;
          font-weight: 600;
          pointer-events: none;
        }
        .label.remove {
          background: #e11d48;
        }
      </style>
      <div class="banner" id="ms-pick-banner"></div>
      <div class="box" id="ms-pick-box"></div>
      <div class="label" id="ms-pick-label"></div>
    `;

    this.bannerEl = shadow.getElementById('ms-pick-banner') as HTMLDivElement;
    this.boxEl = shadow.getElementById('ms-pick-box') as HTMLDivElement;
    this.labelEl = shadow.getElementById('ms-pick-label') as HTMLDivElement;
    this.refreshLocale();
    (document.documentElement || document.body).appendChild(host);
    this.host = host;

    window.addEventListener('pointermove', this.handlePointerMove, { capture: true, passive: true });
    window.addEventListener('pointerdown', this.handlePointerDown, { capture: true });
    window.addEventListener('click', this.handleClickBlock, { capture: true });
    window.addEventListener('contextmenu', this.handleContextMenu, { capture: true });
    window.addEventListener('keydown', this.handleKeyDown, { capture: true });
  }

  public refreshLocale(): void {
    if (this.bannerEl) {
      this.bannerEl.textContent = t(this.callbacks.getLocale(), 'picker.banner');
    }
  }

  public stop(notify = false): void {
    if (!this.active && !this.host) return;
    this.active = false;
    this.hoveredEl = null;

    window.removeEventListener('pointermove', this.handlePointerMove, { capture: true });
    window.removeEventListener('pointerdown', this.handlePointerDown, { capture: true });
    window.removeEventListener('click', this.handleClickBlock, { capture: true });
    window.removeEventListener('contextmenu', this.handleContextMenu, { capture: true });
    window.removeEventListener('keydown', this.handleKeyDown, { capture: true });

    if (this.host) {
      this.host.remove();
      this.host = null;
    }
    this.bannerEl = null;
    this.boxEl = null;
    this.labelEl = null;

    if (notify) {
      this.callbacks.onExit();
    }
  }
}
