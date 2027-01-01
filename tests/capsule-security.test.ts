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
import {
  VALENTINES_2027,
  backupMailto,
  buildIcs,
  capsuleDates,
  copyAllText,
  formatClock,
  formatCountdown,
  formatDisplayDate,
  msUntilLocalDate,
  shareMessage,
  smsUrl,
  whatsappUrl,
} from '../public/capsule/capsule-lib.js';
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
    for (const f of ['public/capsule/capsule-app.js', 'public/capsule/capsule-lib.js', 'src/pages/valentine-love-notes/index.astro', 'src/components/CapsuleCreatorTool.astro', 'src/components/LoveNotesLibraryList.astro']) {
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

describe('capsule fixes round 2: /c/* countdowns, share + backup helpers', () => {
  it('formats HH:MM:SS clocks (with a day prefix when more than 24h away)', () => {
    expect(formatClock(3_723_000)).toBe('01:02:03');
    expect(formatClock(59_000)).toBe('00:00:59');
    expect(formatClock(90_061_000)).toBe('1d 01:01:01');
    expect(formatClock(-1)).toBe('00:00:00');
    // "Next note unlocks in HH:MM:SS" counts to the recipient's local midnight.
    const now = new Date(2027, 1, 11, 21, 30, 15);
    expect(formatClock(msUntilLocalDate('2027-02-12', now))).toBe('02:29:45');
    expect(VALENTINES_2027).toBe('2027-02-14');
  });

  it('copy-all, mailto backup, WhatsApp and SMS links carry the right data, URL-encoded', () => {
    const o = { shareUrl: 'https://countelle.com/c/sam-and-alex', manageUrl: 'https://countelle.com/c/sam-and-alex/manage', recoveryCode: 'rose-moon-42' };
    expect(copyAllText(o)).toBe('Countelle Love Notes Capsule\nManage link: https://countelle.com/c/sam-and-alex/manage\n3-word recovery code: rose-moon-42');
    const mail = backupMailto(o);
    expect(mail.startsWith('mailto:?subject=')).toBe(true);
    const body = decodeURIComponent(mail.split('&body=')[1]!);
    for (const v of Object.values(o)) expect(body).toContain(v);
    expect(body).toContain('May 15, 2027');
    const invite = shareMessage({ shareUrl: o.shareUrl, recipientName: 'Sam & Alex' });
    expect(invite).toContain(o.shareUrl);
    expect(whatsappUrl(invite)).toBe(`https://wa.me/?text=${encodeURIComponent(invite)}`);
    expect(smsUrl(invite)).toBe(`sms:?&body=${encodeURIComponent(invite)}`);
    expect(whatsappUrl(invite)).not.toContain('&A');
  });

  it('capsuleDates matches the 2027 schedule', () => {
    expect(capsuleDates(3)).toEqual(['2027-02-12', '2027-02-13', '2027-02-14']);
    expect(capsuleDates(7)[0]).toBe('2027-02-08');
    expect(capsuleDates(14)).toHaveLength(14);
    expect(capsuleDates(14)[0]).toBe('2027-02-01');
  });

  it('recipient shell has a Valentine 2027 countdown and the spaced footer; manage shell shows links + recovery code tools', () => {
    const r = renderRecipientPage('x8k2p9');
    expect(r).toContain('id="cap-vday"');
    expect(r).toContain('data-target="2027-02-14"');
    expect(r).toContain("Valentine's Day 2027");
    expect(r).toContain(`© ${new Date().getUTCFullYear()} Countelle`);
    expect(r).toContain('<meta name="referrer" content="no-referrer">');
    const m = renderManagePage('x8k2p9');
    for (const id of ['m-share-link', 'm-manage-link', 'm-recovery', 'm-copy-all', 'm-email-backup', 'm-copy-share', 'm-native-share', 'm-whatsapp', 'm-sms', 'm-ics']) {
      expect(m).toContain(`id="${id}"`);
    }
    for (const label of ['Share Link', 'Manage Link', '3-Word Recovery Code', '1-Click Copy All', 'Email Backup to Myself']) expect(m).toContain(label);
    // Keys card sits at the top of the editor.
    expect(m.indexOf('id="m-keys"')).toBeLessThan(m.indexOf('id="m-unlock"'));
    expect(m.indexOf('id="m-keys"')).toBeLessThan(m.indexOf('id="m-notes"'));
  });

  it('recipient runtime shows "Next note unlocks in" on the next locked envelope and ticks every second', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync('public/capsule/capsule-app.js', 'utf8');
    // The label now lives in the shared dictionary (capsule-i18n.js) and is filled with the live clock.
    expect(readFileSync('public/capsule/capsule-i18n.js', 'utf8')).toContain("nextUnlock: 'Next note unlocks in {time}'");
    expect(src).toMatch(/fmt\(t\.nextUnlock, \{ time: formatClock\(ms, locale\) \}\)/);
    expect(src).toContain('setInterval(tickValentine, 1000)');
    expect(src).toContain('setInterval(tickCountdowns, 1000)');
  });
});

describe('WCAG AA contrast for secondary text', () => {
  const lum = (hex: string) => {
    const h = hex.replace('#', '');
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
    return (x + 0.05) / (y + 0.05);
  };

  it('site --text-muted on dark backgrounds is >= 4.5:1', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync('src/styles/global.css', 'utf8');
    const v = (name: string) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))![1]!;
    for (const bg of ['bg', 'surface', 'surface-muted']) expect(ratio(v('text-muted'), v(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it('every capsule theme keeps --cap-muted >= 4.5:1 on its background and paper', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync('public/capsule/capsule.css', 'utf8');
    const blocks = [...css.matchAll(/(:root|\[data-theme="[a-z-]+"\])\s*\{([^}]*)\}/g)];
    expect(blocks).toHaveLength(4);
    for (const [, name, body] of blocks) {
      const v = (k: string) => body!.match(new RegExp(`--cap-${k}:\\s*(#[0-9a-fA-F]{6})`))![1]!;
      expect(ratio(v('muted'), v('bg')), name).toBeGreaterThanOrEqual(4.5);
      expect(ratio(v('muted'), v('paper')), name).toBeGreaterThanOrEqual(4.5);
    }
  });
});
