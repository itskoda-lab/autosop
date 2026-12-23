import type { RedactionCategory } from '../../types';

export interface SensitiveMatch {
  start: number;
  end: number;
  text: string;
  category: Exclude<RedactionCategory, 'password'>;
  priority: number;
}

const ID_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
const ID_CHECK_CHARS = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2'];

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

const CHINA_PHONE_COMPACT_REGEX = /(?<!\d)1[3-9]\d{9}(?!\d)/g;
const CHINA_PHONE_SEP_REGEX = /(?<!\d)1[3-9]\d[\s-]\d{4}[\s-]\d{4}(?!\d)/g;
const INTL_PHONE_REGEX = /(?<!\w)\+\d{1,3}[\s-]?\(?\d{1,4}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}(?!\d)/g;

const ID_CARD_REGEX = /(?<![0-9A-Za-z])[1-9]\d{5}(?:18|19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?![0-9A-Za-z])/g;

const BANK_CARD_REGEX = /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g;

const SECRET_PATTERNS: RegExp[] = [
  // OpenAI / Anthropic / Stripe style keys
  /\b(?:sk|pk|rk)-(?:proj-|live-|test-|ant-)?[A-Za-z0-9_-]{16,}\b/g,
  // GitHub tokens
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  // AWS access key
  /\bAKIA[0-9A-Z]{16}\b/g,
  // Google API key
  /\bAIza[0-9A-Za-z\-_]{35}\b/g,
  // Slack tokens
  /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/g,
  // JWT
  /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
  // Bearer token
  /\bBearer\s+[A-Za-z0-9._~+/-]{16,}=*/gi,
  // Common key-value or URL query secrets (value group)
  /(?:api[_-]?key|access[_-]?token|secret[_-]?key|client[_-]?secret|auth[_-]?token|password|passwd|pwd|token)\s*[:=]\s*["']?([A-Za-z0-9._~+/-]{8,})["']?/gi,
];

const INTERNAL_IP_REGEX = /(?<!\d)(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(?!\d)/g;

const IMAGE_ASSET_EMAIL_FALSE_POSITIVE = /@[1-4]x\.(?:png|jpg|jpeg|webp|gif|svg)$/i;

export function validateLuhn(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  if (digits.startsWith('0')) return false;
  if (/^(\d)\1+$/.test(digits)) return false;

  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function validateChineseIdCard(raw: string): boolean {
  const id = raw.trim().toUpperCase();
  if (!/^[1-9]\d{16}[\dX]$/.test(id)) return false;

  const year = Number(id.slice(6, 10));
  const month = Number(id.slice(10, 12));
  const day = Number(id.slice(12, 14));
  const birth = new Date(year, month - 1, day);
  if (
    birth.getFullYear() !== year ||
    birth.getMonth() !== month - 1 ||
    birth.getDate() !== day
  ) {
    return false;
  }

  let sum = 0;
  for (let i = 0; i < 17; i++) {
    sum += Number(id[i]) * ID_WEIGHTS[i];
  }
  const expected = ID_CHECK_CHARS[sum % 11];
  return id[17] === expected;
}

function isValidIpv4Octets(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => {
    if (!/^\d{1,3}$/.test(p)) return false;
    const n = Number(p);
    return n >= 0 && n <= 255;
  });
}

function collectRegexMatches(
  text: string,
  regex: RegExp,
  category: SensitiveMatch['category'],
  priority: number,
  validator?: (matched: string) => boolean,
): SensitiveMatch[] {
  const results: SensitiveMatch[] = [];
  const re = new RegExp(regex.source, regex.flags);
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const matched = m[0];
    if (matched.length === 0) {
      re.lastIndex += 1;
      continue;
    }
    if (validator && !validator(matched)) {
      continue;
    }
    results.push({
      start: m.index,
      end: m.index + matched.length,
      text: matched,
      category,
      priority,
    });
  }
  return results;
}

function mergeOverlaps(matches: SensitiveMatch[]): SensitiveMatch[] {
  if (matches.length <= 1) return matches;
  // Sort by highest priority first, then longer length, then earlier start
  const sorted = [...matches].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: SensitiveMatch[] = [];
  for (const candidate of sorted) {
    const overlaps = accepted.some(
      (existing) => candidate.start < existing.end && candidate.end > existing.start,
    );
    if (!overlaps) {
      accepted.push(candidate);
    }
  }

  return accepted.sort((a, b) => a.start - b.start);
}

export function findSensitiveMatches(
  text: string,
  categories: Record<RedactionCategory, boolean>,
): SensitiveMatch[] {
  if (!text || text.length < 4) return [];
  const candidates: SensitiveMatch[] = [];

  if (categories.secret) {
    for (const pattern of SECRET_PATTERNS) {
      const re = new RegExp(pattern.source, pattern.flags);
      let m: RegExpExecArray | null;
      while ((m = re.exec(text)) !== null) {
        if (m[0].length === 0) {
          re.lastIndex += 1;
          continue;
        }
        // If there is a capturing group (e.g. api_key=VALUE), mask only the secret value
        if (m[1]) {
          const valIdx = m[0].lastIndexOf(m[1]);
          const start = m.index + valIdx;
          candidates.push({
            start,
            end: start + m[1].length,
            text: m[1],
            category: 'secret',
            priority: 100,
          });
        } else if (/^Bearer\s+/i.test(m[0])) {
          const token = m[0].replace(/^Bearer\s+/i, '');
          const start = m.index + (m[0].length - token.length);
          candidates.push({
            start,
            end: m.index + m[0].length,
            text: token,
            category: 'secret',
            priority: 100,
          });
        } else {
          candidates.push({
            start: m.index,
            end: m.index + m[0].length,
            text: m[0],
            category: 'secret',
            priority: 100,
          });
        }
      }
    }
  }

  if (categories.idCard) {
    candidates.push(
      ...collectRegexMatches(text, ID_CARD_REGEX, 'idCard', 90, validateChineseIdCard),
    );
  }

  if (categories.bankCard) {
    candidates.push(
      ...collectRegexMatches(text, BANK_CARD_REGEX, 'bankCard', 85, (raw) => {
        const trimmed = raw.trim();
        if (/^[\s-]|[\s-]$/.test(trimmed)) return false;
        const digits = trimmed.replace(/\D/g, '');
        if (digits.length < 13 || digits.length > 19) return false;
        // Avoid double-digit spacing like dates or timestamps
        if (/[-]\d{2}[-]\d{2}\s/.test(trimmed)) return false;
        return validateLuhn(digits);
      }),
    );
  }

  if (categories.email) {
    candidates.push(
      ...collectRegexMatches(
        text,
        EMAIL_REGEX,
        'email',
        80,
        (raw) => !IMAGE_ASSET_EMAIL_FALSE_POSITIVE.test(raw),
      ),
    );
  }

  if (categories.phone) {
    candidates.push(
      ...collectRegexMatches(text, INTL_PHONE_REGEX, 'phone', 75),
      ...collectRegexMatches(text, CHINA_PHONE_SEP_REGEX, 'phone', 72),
      ...collectRegexMatches(text, CHINA_PHONE_COMPACT_REGEX, 'phone', 70),
    );
  }

  if (categories.internalIp) {
    candidates.push(
      ...collectRegexMatches(text, INTERNAL_IP_REGEX, 'internalIp', 60, isValidIpv4Octets),
    );
  }

  return mergeOverlaps(candidates);
}
