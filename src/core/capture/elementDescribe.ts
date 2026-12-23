import {
  DEFAULT_LOCALE,
  type ElementMeta,
  type Locale,
  type RedactionCategory,
} from '../../types';
import { t } from '../i18n';
import { sanitizeText } from '../redaction/textSanitizer';

const INTERACTIVE_SELECTOR = [
  'button',
  'a',
  'input',
  'select',
  'textarea',
  '[role="button"]',
  '[role="link"]',
  '[role="menuitem"]',
  '[role="tab"]',
  '[role="checkbox"]',
  '[role="radio"]',
  'summary',
  'label',
].join(',');

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function truncate(text: string, maxLen = 36): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1)}…`;
}

function escapeCssIdent(ident: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(ident);
  }
  return ident.replace(/[^a-zA-Z0-9_-]/g, '\\$&');
}

function buildStableSelector(el: Element): string {
  if (el.id) {
    return `#${escapeCssIdent(el.id)}`;
  }
  const testId = el.getAttribute('data-testid') || el.getAttribute('data-test-id');
  if (testId) {
    return `[data-testid="${testId.replace(/"/g, '\\"')}"]`;
  }
  const name = el.getAttribute('name');
  if (name) {
    return `${el.tagName.toLowerCase()}[name="${name.replace(/"/g, '\\"')}"]`;
  }

  const segments: string[] = [];
  let curr: Element | null = el;
  let depth = 0;
  while (curr && curr.tagName !== 'BODY' && curr.tagName !== 'HTML' && depth < 4) {
    if (curr.id) {
      segments.unshift(`#${escapeCssIdent(curr.id)}`);
      break;
    }
    const tag = curr.tagName.toLowerCase();
    let seg = tag;
    const parent: Element | null = curr.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter((c) => c.tagName === curr!.tagName);
      if (siblings.length > 1) {
        seg += `:nth-of-type(${siblings.indexOf(curr) + 1})`;
      }
    }
    segments.unshift(seg);
    curr = parent;
    depth += 1;
  }
  return segments.join(' > ');
}

function findAssociatedLabelText(el: Element): string {
  if (el.id) {
    const label = document.querySelector(`label[for="${escapeCssIdent(el.id)}"]`);
    if (label?.textContent) return collapseWhitespace(label.textContent);
  }
  const wrappingLabel = el.closest('label');
  if (wrappingLabel?.textContent) {
    return collapseWhitespace(wrappingLabel.textContent);
  }
  return '';
}

function getSafeElementLabel(
  el: Element,
  categories: Record<RedactionCategory, boolean>,
  locale: Locale,
): string {
  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel) {
    return truncate(sanitizeText(collapseWhitespace(ariaLabel), categories, locale));
  }

  const titleAttr = el.getAttribute('title');

  if (el instanceof HTMLInputElement) {
    const inputType = (el.type || 'text').toLowerCase();
    if (inputType === 'submit' || inputType === 'button' || inputType === 'reset') {
      const btnText = el.value || titleAttr || el.name || t(locale, 'step.buttonFallback');
      return truncate(sanitizeText(collapseWhitespace(btnText), categories, locale));
    }
    // 绝不读取普通输入框/邮箱/手机号/密码框的 value！
    const labelText =
      findAssociatedLabelText(el) ||
      el.placeholder ||
      titleAttr ||
      el.name ||
      (inputType === 'password' ? t(locale, 'step.passwordFallback') : '');
    return truncate(sanitizeText(collapseWhitespace(labelText), categories, locale));
  }

  if (el instanceof HTMLTextAreaElement) {
    const labelText = findAssociatedLabelText(el) || el.placeholder || titleAttr || el.name || '';
    return truncate(sanitizeText(collapseWhitespace(labelText), categories, locale));
  }

  if (el instanceof HTMLSelectElement) {
    const labelText = findAssociatedLabelText(el) || titleAttr || el.name || '';
    return truncate(sanitizeText(collapseWhitespace(labelText), categories, locale));
  }

  const rawText = collapseWhitespace(el.textContent || titleAttr || '');
  return truncate(sanitizeText(rawText, categories, locale));
}

export function describeElement(
  target: EventTarget | null,
  categories: Record<RedactionCategory, boolean>,
  locale: Locale = DEFAULT_LOCALE,
): { title: string; elementMeta?: ElementMeta } {
  if (!(target instanceof Element)) {
    return { title: t(locale, 'step.clickPage') };
  }

  const el = target.closest(INTERACTIVE_SELECTOR) ?? target;
  const tag = el.tagName.toLowerCase();
  const role = el.getAttribute('role') ?? undefined;
  const label = getSafeElementLabel(el, categories, locale);
  const rect = el.getBoundingClientRect();

  const elementMeta: ElementMeta = {
    tagName: tag,
    text: label,
    ariaLabel: el.getAttribute('aria-label')
      ? sanitizeText(el.getAttribute('aria-label')!, categories, locale)
      : undefined,
    placeholder:
      el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
        ? el.placeholder || undefined
        : undefined,
    role,
    testId: el.getAttribute('data-testid') ?? el.getAttribute('data-test-id') ?? undefined,
    cssSelector: buildStableSelector(el),
    boundingBox: {
      x: Math.round(rect.left),
      y: Math.round(rect.top),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    },
  };

  let title = '';
  if (tag === 'input') {
    const inputType = ((el as HTMLInputElement).type || 'text').toLowerCase();
    if (inputType === 'submit' || inputType === 'button' || inputType === 'reset') {
      title = label
        ? t(locale, 'step.clickButton', { label })
        : t(locale, 'step.clickButtonGeneric');
    } else if (inputType === 'checkbox' || inputType === 'radio') {
      title = label
        ? t(locale, 'step.checkbox', { label })
        : t(locale, 'step.checkboxGeneric');
    } else if (inputType === 'password') {
      title = label
        ? t(locale, 'step.passwordField', { label })
        : t(locale, 'step.passwordFieldGeneric');
    } else {
      title = label
        ? t(locale, 'step.inputField', { label })
        : t(locale, 'step.inputFieldGeneric');
    }
  } else if (tag === 'textarea') {
    title = label
      ? t(locale, 'step.textarea', { label })
      : t(locale, 'step.textareaGeneric');
  } else if (tag === 'select') {
    title = label
      ? t(locale, 'step.select', { label })
      : t(locale, 'step.selectGeneric');
  } else if (tag === 'button' || role === 'button') {
    title = label
      ? t(locale, 'step.clickButton', { label })
      : t(locale, 'step.clickButtonGeneric');
  } else if (tag === 'a' || role === 'link') {
    title = label
      ? t(locale, 'step.clickLink', { label })
      : t(locale, 'step.clickLinkGeneric');
  } else if (role === 'tab') {
    title = label
      ? t(locale, 'step.tab', { label })
      : t(locale, 'step.tabGeneric');
  } else if (role === 'menuitem') {
    title = label
      ? t(locale, 'step.menuItem', { label })
      : t(locale, 'step.menuItemGeneric');
  } else if (role === 'checkbox' || role === 'radio') {
    title = label
      ? t(locale, 'step.checkbox', { label })
      : t(locale, 'step.checkboxGeneric');
  } else {
    title = label
      ? t(locale, 'step.clickTarget', { label })
      : t(locale, 'step.clickArea');
  }

  return { title, elementMeta };
}
