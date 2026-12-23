// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { MESSAGES, t } from '../src/core/i18n';
import { sanitizeText } from '../src/core/redaction/textSanitizer';
import { describeElement } from '../src/core/capture/elementDescribe';
import { DEFAULT_REDACTION_SETTINGS } from '../src/types';

describe('i18n module', () => {
  it('has identical translation keys in zh-CN and en', () => {
    const zhKeys = Object.keys(MESSAGES['zh-CN']).sort();
    const enKeys = Object.keys(MESSAGES.en).sort();
    expect(enKeys).toEqual(zhKeys);
  });

  it('interpolates parameters and English singular/plural forms cleanly', () => {
    expect(t('zh-CN', 'toolbar.stepCount', { count: 5 })).toBe('已录 5 步');
    expect(t('en', 'toolbar.stepCount', { count: 0 })).toBe('0 steps');
    expect(t('en', 'toolbar.stepCount', { count: 1 })).toBe('1 step');
    expect(t('en', 'toolbar.stepCount', { count: 5 })).toBe('5 steps');
    expect(t('en', 'siteMemory.count', { count: 1 })).toBe('1 rule');
    expect(t('en', 'siteMemory.count', { count: 3 })).toBe('3 rules');
    expect(t('en', 'annotator.hint', { count: 1 })).toContain('1 annotation');
    expect(t('en', 'doc.stepBadge', { num: '02' })).toBe('Step 02');
  });

  it('sanitizes sensitive text in English when locale is en', () => {
    const out = sanitizeText(
      'Contact admin@example.com',
      DEFAULT_REDACTION_SETTINGS.categories,
      'en',
    );
    expect(out).toBe('Contact [REDACTED:Email]');
  });

  it('describes interactive elements in English when locale is en', () => {
    document.body.innerHTML = `
      <button id="submit-btn">Save Changes</button>
      <a id="docs-link" href="/docs">Documentation</a>
    `;
    const btn = document.getElementById('submit-btn')!;
    const link = document.getElementById('docs-link')!;

    expect(describeElement(btn, DEFAULT_REDACTION_SETTINGS.categories, 'en').title).toBe(
      'Click "Save Changes" button',
    );
    expect(describeElement(link, DEFAULT_REDACTION_SETTINGS.categories, 'en').title).toBe(
      'Click "Documentation" link',
    );
    expect(describeElement(btn, DEFAULT_REDACTION_SETTINGS.categories, 'zh-CN').title).toBe(
      '点击「Save Changes」按钮',
    );
  });
});
