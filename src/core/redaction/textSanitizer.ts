import { DEFAULT_LOCALE, type Locale, type RedactionCategory } from '../../types';
import { getCategoryLabel, t } from '../i18n';
import { findSensitiveMatches } from './detectors';

const SENSITIVE_QUERY_PARAMS = new Set([
  'token',
  'key',
  'api_key',
  'apikey',
  'access_token',
  'refresh_token',
  'secret',
  'client_secret',
  'password',
  'passwd',
  'pwd',
  'auth',
  'authorization',
  'email',
  'phone',
  'mobile',
  'tel',
  'idcard',
  'id_card',
  'card',
  'bank_card',
  'session',
  'sid',
  'jwt',
  'signature',
  'sig',
]);

export function sanitizeText(
  text: string,
  categories: Record<RedactionCategory, boolean>,
  locale: Locale = DEFAULT_LOCALE,
): string {
  if (!text) return '';
  const matches = findSensitiveMatches(text, categories);
  if (matches.length === 0) return text;

  let result = text;
  for (let i = matches.length - 1; i >= 0; i--) {
    const m = matches[i];
    const replacement = t(locale, 'sanitize.tag', {
      category: getCategoryLabel(locale, m.category),
    });
    result = result.slice(0, m.start) + replacement + result.slice(m.end);
  }
  return result;
}

export function sanitizeUrl(
  rawUrl: string,
  categories: Record<RedactionCategory, boolean>,
  locale: Locale = DEFAULT_LOCALE,
): string {
  if (!rawUrl) return '';
  try {
    const url = new URL(rawUrl);
    if (categories.secret || categories.email || categories.phone || categories.idCard || categories.bankCard) {
      const keys = Array.from(url.searchParams.keys());
      for (const key of keys) {
        const lower = key.toLowerCase();
        if (SENSITIVE_QUERY_PARAMS.has(lower)) {
          url.searchParams.set(key, 'REDACTED');
        } else {
          const val = url.searchParams.get(key) ?? '';
          const sanitizedVal = sanitizeText(val, categories, locale);
          if (sanitizedVal !== val) {
            url.searchParams.set(key, sanitizedVal);
          }
        }
      }
    }
    url.pathname = sanitizeText(url.pathname, categories, locale);
    if (url.hash) {
      url.hash = sanitizeText(url.hash, categories, locale);
    }
    return url.toString();
  } catch {
    return sanitizeText(rawUrl, categories, locale);
  }
}
