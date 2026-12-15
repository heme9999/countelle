import { describe, expect, it } from 'vitest';
import {
  escapeHtml,
  isValidSlugParam,
  sanitizePlainText,
  sanitizeSongUrl,
  validateCustomSlug,
} from '../src/lib/capsule/escaping';
import {
  SLUG_ALPHABET,
  generateEditPasscode,
  generateRandomSlug,
  hashCapsulePin,
  hashClientIp,
  hashEditToken,
  hmacSha256Hex,
  isValidPin,
  normalizePasscode,
  sha256Hex,
  timingSafeEqual,
  verifyHmacSha256Hex,
} from '../src/lib/capsule/hashing';
import { RESERVED_SLUGS } from '../src/lib/capsule/types';
import { buildIcs, formatCountdown, formatDisplayDate } from '../public/capsule/capsule-lib.js';
import { renderManagePage, renderMissingPage, renderRecipientPage } from '../functions/_shared/capsulePage';

describe('XSS escaping', () => {
  it('escapes all HTML-significant characters', () => {
    expect(escapeHtml(`<script>alert(1)</script>`)).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(escapeHtml(`" onmouseover="alert(1)`)).toBe('&quot; onmouseover=&quot;alert(1)');
    expect(escapeHtml(`'&'`)).toBe('&#39;&amp;&#39;');
  });

  it('server-rendered /c/* shells escape the slug and contain no ad scripts', () => {
    const evil = `"><script>alert(1)</script>`;
    for (const html of [renderRecipientPage(evil), renderManagePage(evil)]) {
      expect(html).not.toContain('<script>alert(1)</script>');
      expect(html).toContain('data-slug="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;"');
      expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
      expect(html).not.toMatch(/adsbygoogle|googlesyndication/i);
    }
    expect(renderMissingPage()).toContain('noindex, nofollow');
  });

  it('client runtime never assigns user text through innerHTML', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of ['public/capsule/capsule-app.js', 'public/capsule/capsule-lib.js', 'src/pages/valentine-love-notes/index.astro']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
    }
  });

  it('sanitizePlainText trims, strips control chars, keeps newlines only when allowed', () => {
    expect(sanitizePlainText('  hi\u0000there  ', { maxLength: 50 })).toBe('hi there');
    expect(sanitizePlainText('a\nb', { maxLength: 50 })).toBe('a b');
    expect(sanitizePlainText('a\r\nb\n\n\n\nc', { maxLength: 50, allowNewlines: true })).toBe('a\nb\n\nc');
    expect(sanitizePlainText('x'.repeat(600), { maxLength: 500 })).toHaveLength(500);
    expect(sanitizePlainText(42, { maxLength: 5 })).toBe('');
  });
});

describe('song URL allowlist', () => {
  it('accepts https Spotify / YouTube links', () => {
    for (const u of [
      'https://open.spotify.com/track/abc',
      'https://spotify.link/xyz',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://youtu.be/dQw4w9WgXcQ',
      'https://music.youtube.com/watch?v=1',
      'https://m.youtube.com/watch?v=1',
    ]) {
      expect(sanitizeSongUrl(u)).toBe(new URL(u).toString());
    }
  });

  it('rejects anything else', () => {
    for (const u of [
      'javascript:alert(1)',
      'http://open.spotify.com/track/abc',
      'https://evil.com/?q=youtube.com',
      'https://open.spotify.com.evil.com/x',
      'https://user:pass@youtube.com/',
      'data:text/html,<script>alert(1)</script>',
      'not a url',
      42,
    ]) {
      expect(sanitizeSongUrl(u)).toBeNull();
    }
    expect(sanitizeSongUrl('')).toBeUndefined();
    expect(sanitizeSongUrl(undefined)).toBeUndefined();
  });
});

describe('slugs', () => {
  it('random slugs are 6 chars from the unambiguous alphabet and valid path params', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const s = generateRandomSlug();
      expect(s).toMatch(new RegExp(`^[${SLUG_ALPHABET}]{6}$`));
      expect(isValidSlugParam(s)).toBe(true);
      expect(RESERVED_SLUGS.has(s)).toBe(false);
      seen.add(s);
    }
    expect(seen.size).toBeGreaterThan(295);
  });

  it('custom slug: ^[a-z0-9-]{3,40}$, no edge/double hyphens, not reserved', () => {
    expect(validateCustomSlug('Sam-And-Alex')).toEqual({ ok: true, slug: 'sam-and-alex' });
    expect(validateCustomSlug('abc').ok).toBe(true);
    expect(validateCustomSlug('a'.repeat(40)).ok).toBe(true);
    for (const bad of ['ab', 'a'.repeat(41), '-abc', 'abc-', 'a--b', 'with space', 'ünïcode', '../etc', 'a_b', 42]) {
      expect(validateCustomSlug(bad).ok, String(bad)).toBe(false);
    }
    for (const reserved of ['admin', 'api', 'manage', 'checkout', 'webhooks', 'valentine']) {
      expect(validateCustomSlug(reserved)).toMatchObject({ ok: false, error: 'That custom link is reserved.' });
    }
  });

  it('isValidSlugParam rejects traversal / uppercase / junk', () => {
    for (const bad of ['', 'AB', 'ABC123', '../x', 'a/b', 'x'.repeat(41), null, 5]) {
      expect(isValidSlugParam(bad)).toBe(false);
    }
  });
});

describe('passcodes, PINs, hashing', () => {
  it('generates word-word-NN passcodes', () => {
    for (let i = 0; i < 100; i++) expect(generateEditPasscode()).toMatch(/^[a-z]+-[a-z]+-[1-9]\d$/);
  });

  it('hashes passcodes with domain separation and normalization', async () => {
    const h = await hashEditToken('rose-moon-42');
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).toBe(await sha256Hex('countelle:edit:rose-moon-42'));
    expect(await hashEditToken('  ROSE-Moon-42 ')).toBe(h);
    expect(normalizePasscode('Rose Moon 42')).toBe('rose-moon-42');
    expect(await hashEditToken('rose-moon-43')).not.toBe(h);
  });

  it('PIN validation and salted PIN hashing', async () => {
    expect(isValidPin('0420')).toBe(true);
    for (const bad of ['123', '12345', 'abcd', '12 4', 1234, null]) expect(isValidPin(bad)).toBe(false);
    const a = await hashCapsulePin('hashA', '1234');
    expect(a).toBe(await sha256Hex('countelle:pin:hashA:1234'));
    expect(await hashCapsulePin('hashB', '1234')).not.toBe(a);
  });

  it('IP hashing never returns the raw IP', async () => {
    const h = await hashClientIp('203.0.113.7');
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toContain('203');
  });

  it('timingSafeEqual and HMAC verify', async () => {
    expect(timingSafeEqual('abc', 'abc')).toBe(true);
    expect(timingSafeEqual('abc', 'abd')).toBe(false);
    expect(timingSafeEqual('abc', 'abcd')).toBe(false);
    const sig = await hmacSha256Hex('secret', 'payload');
    expect(await verifyHmacSha256Hex('payload', sig, 'secret')).toBe(true);
    expect(await verifyHmacSha256Hex('payload', sig.toUpperCase(), 'secret')).toBe(true);
    expect(await verifyHmacSha256Hex('payload!', sig, 'secret')).toBe(false);
    expect(await verifyHmacSha256Hex('payload', sig, 'other')).toBe(false);
    expect(await verifyHmacSha256Hex('payload', '', 'secret')).toBe(false);
    expect(await verifyHmacSha256Hex('payload', sig, '')).toBe(false);
  });
});

describe('client helpers (.ics, countdown)', () => {
  it('builds an RFC 5545 calendar with one 09:00 reminder per day', () => {
    const ics = buildIcs({
      slug: 'x8k2p9',
      url: 'https://countelle.com/c/x8k2p9',
      dates: ['2027-02-12', '2027-02-13', '2027-02-14'],
      recipientName: 'Sam, my love; always',
      now: new Date('2026-12-15T00:00:00Z'),
    });
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(ics).toContain('DTSTART:20270212T090000');
    expect(ics).toContain('DTSTART:20270214T090000');
    expect(ics).toContain('URL:https://countelle.com/c/x8k2p9');
    expect(ics).toContain('Sam\\, my love\\; always');
    expect(ics.split('\r\n').every((l) => l.length <= 75)).toBe(true);
  });

  it('formats dates and countdowns', () => {
    expect(formatDisplayDate('2027-02-12')).toBe('Fri, Feb 12');
    expect(formatDisplayDate('2027-02-14')).toBe('Sun, Feb 14');
    expect(formatCountdown(93_784_000)).toBe('1d 2h 3m');
    expect(formatCountdown(-5)).toBe('0m');
  });
});
