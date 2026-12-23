import { describe, expect, it } from 'vitest';
import { sanitizeText, sanitizeUrl } from '../src/core/redaction/textSanitizer';
import { DEFAULT_REDACTION_SETTINGS } from '../src/types';

const allOn = { ...DEFAULT_REDACTION_SETTINGS.categories };

describe('text and URL sanitizer', () => {
  it('replaces multiple sensitive spans with Chinese labels without corrupting neighbors', () => {
    const raw = '客户邮箱 admin@example.com，卡号 4532 0151 1283 0366，请核对。';
    const out = sanitizeText(raw, allOn);
    expect(out).not.toContain('admin@example.com');
    expect(out).not.toContain('4532 0151 1283 0366');
    expect(out).toContain('[已脱敏:邮箱地址]');
    expect(out).toContain('[已脱敏:银行卡号]');
    expect(out).toContain('请核对。');
  });

  it('redacts sensitive query parameters and tokens in URLs', () => {
    const raw =
      'https://example.com/dashboard?tab=users&token=secretToken123456&email=u@example.com&page=2';
    const out = sanitizeUrl(raw, allOn);
    expect(out).toContain('tab=users');
    expect(out).toContain('page=2');
    expect(out).toContain('token=REDACTED');
    expect(out).toContain('email=REDACTED');
    expect(out).not.toContain('secretToken123456');
    expect(out).not.toContain('u@example.com');
  });
});
