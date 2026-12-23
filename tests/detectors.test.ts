import { describe, expect, it } from 'vitest';
import {
  findSensitiveMatches,
  validateChineseIdCard,
  validateLuhn,
} from '../src/core/redaction/detectors';
import { DEFAULT_REDACTION_SETTINGS } from '../src/types';

const allOn = { ...DEFAULT_REDACTION_SETTINGS.categories };

describe('sensitive data detectors', () => {
  it('validates Luhn bank card numbers accurately', () => {
    expect(validateLuhn('4532 0151 1283 0366')).toBe(true);
    expect(validateLuhn('4532 0151 1283 0367')).toBe(false);
    expect(validateLuhn('1111 1111 1111 1111')).toBe(false);
    expect(validateLuhn('12345')).toBe(false);
  });

  it('validates 18-digit Chinese ID cards with GB 11643-1999 checksum', () => {
    expect(validateChineseIdCard('11010519491231002X')).toBe(true);
    expect(validateChineseIdCard('11010519491231002x')).toBe(true);
    expect(validateChineseIdCard('110105194912310021')).toBe(false);
    expect(validateChineseIdCard('110105199902300021')).toBe(false); // 2 月 30 日非法
  });

  it('detects emails and ignores retina image suffixes', () => {
    const matches = findSensitiveMatches(
      '联系 zhangsan.ops@example.com，图标 logo@2x.png',
      allOn,
    );
    expect(matches.map((m) => m.category)).toEqual(['email']);
    expect(matches[0].text).toBe('zhangsan.ops@example.com');
  });

  it('detects China mobile and international phone numbers without matching order IDs', () => {
    const text = '手机 13812345678，国际 +86 139-8765-4321，订单号 202612220001';
    const matches = findSensitiveMatches(text, allOn);
    expect(matches.map((m) => m.text)).toEqual(['13812345678', '+86 139-8765-4321']);
    expect(matches.every((m) => m.category === 'phone')).toBe(true);
  });

  it('detects API keys, GitHub tokens, JWT, Bearer tokens and key-value secrets', () => {
    const samples = [
      'sk-proj-DemoKey1234567890abcdef',
      'ghp_DemoToken1234567890abcdef1234',
      'eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyIjoiZGVtbyJ9.signature12345678',
      'Bearer demo_access_token_9876543210',
      'api_key=FakeSecret99887766',
    ];
    for (const s of samples) {
      const matches = findSensitiveMatches(s, allOn);
      expect(matches.length, `expected secret match for ${s}`).toBeGreaterThanOrEqual(1);
      expect(matches[0].category).toBe('secret');
    }
  });

  it('detects private RFC1918 IPv4 addresses only', () => {
    const text = '内网 192.168.10.25 与 10.24.0.18 与 172.16.8.12，公网 8.8.8.8，非法 192.168.999.1';
    const matches = findSensitiveMatches(text, allOn);
    expect(matches.map((m) => m.text)).toEqual([
      '192.168.10.25',
      '10.24.0.18',
      '172.16.8.12',
    ]);
  });

  it('respects category toggles', () => {
    const text = '邮箱 a@example.com 手机 13812345678';
    const onlyEmail = { ...allOn, phone: false };
    const matches = findSensitiveMatches(text, onlyEmail);
    expect(matches.map((m) => m.category)).toEqual(['email']);
  });
});
