/**
 * XSS escaping, input normalization, URL allowlist sanitization, and slug validation.
 */
import { CUSTOM_SLUG_PATTERN, MAX_SONG_URL_LENGTH, RESERVED_SLUGS } from './types';

export interface SlugValidationResult {
  ok: boolean;
  slug?: string;
  error?: string;
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Escapes `&`, `<`, `>`, `"`, `'` for safe HTML text and attribute interpolation. */
export function escapeHtml(input: string): string {
  return String(input).replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch] ?? ch);
}

/**
 * Trims, removes disallowed control characters (preserving newlines where allowed), and
 * returns the normalized string. Callers check `.length` against `maxLength` and reject
 * (rather than silently truncate) over-long input; this function truncates only as a safety net.
 */
export function sanitizePlainText(
  input: unknown,
  options: { maxLength: number; allowNewlines?: boolean },
): string {
  if (typeof input !== 'string') return '';
  let text = input.replace(/\r\n?/g, '\n');
  text = options.allowNewlines
    ? text.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').replace(/\n{3,}/g, '\n\n')
    : text.replace(/[\u0000-\u001F\u007F]+/g, ' ');
  text = text.replace(/[​-‏‪-‮⁦-⁩]/g, '').trim();
  return text.length > options.maxLength ? text.slice(0, options.maxLength) : text;
}

/** Returns the trimmed, control-stripped string length check used for "reject if too long". */
export function exceedsMaxLength(input: unknown, maxLength: number, allowNewlines = false): boolean {
  if (typeof input !== 'string') return false;
  return sanitizePlainText(input, { maxLength: Number.MAX_SAFE_INTEGER, allowNewlines }).length > maxLength;
}

const SONG_HOSTS = new Set([
  'open.spotify.com',
  'spotify.link',
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
]);

/**
 * Validates and normalizes an optional paid-tier song URL.
 * Only `https:` links to Spotify (`open.spotify.com`, `spotify.link`) or YouTube
 * (`youtube.com`, `www.youtube.com`, `m.youtube.com`, `youtu.be`, `music.youtube.com`) are allowed.
 * Returns normalized URL string, `undefined` when empty, or `null` when invalid.
 */
export function sanitizeSongUrl(raw: unknown): string | undefined | null {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > MAX_SONG_URL_LENGTH) return null;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (url.username || url.password || url.port) return null;
  if (!SONG_HOSTS.has(url.hostname.toLowerCase())) return null;
  return url.toString();
}

/** Validates a paid custom slug against `^[a-z0-9-]{3,40}$`, edge-hyphen rules, and RESERVED_SLUGS. */
export function validateCustomSlug(raw: unknown): SlugValidationResult {
  if (typeof raw !== 'string') return { ok: false, error: 'Custom link must be text.' };
  const slug = raw.trim().toLowerCase();
  if (slug.length < 3 || slug.length > 40) {
    return { ok: false, error: 'Custom link must be 3–40 characters.' };
  }
  if (!/^[a-z0-9-]{3,40}$/.test(slug) || !CUSTOM_SLUG_PATTERN.test(slug) || slug.includes('--')) {
    return {
      ok: false,
      error: 'Use lowercase letters, numbers, and single hyphens (not at the start or end).',
    };
  }
  if (RESERVED_SLUGS.has(slug)) return { ok: false, error: 'That custom link is reserved.' };
  return { ok: true, slug };
}

/** Validates an incoming path slug param (random or custom) before DB lookup. */
export function isValidSlugParam(raw: unknown): raw is string {
  return typeof raw === 'string' && raw.length >= 3 && raw.length <= 40 && CUSTOM_SLUG_PATTERN.test(raw);
}
