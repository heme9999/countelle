import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost as createCapsule } from '../functions/api/capsules/index';
import { onRequestGet as getCapsule, onRequestPatch as patchCapsule } from '../functions/api/capsules/[slug]';
import { onRequestGet as checkoutInfo, onRequestPost as postCheckout } from '../functions/api/checkout';
import { onRequestGet as recipientPage } from '../functions/c/[slug]/index';
import { onRequestGet as managePage } from '../functions/c/[slug]/manage';
import type { CapsuleEnv } from '../functions/_shared/types';
import { createTestDb, jsonRequest, makeContext, makeEnv, type TestDb } from './helpers/d1';
import { englishLeaks, userFacingText } from './helpers/englishLeak';
import { CAPSULE_RUNTIME_UI } from '../public/capsule/capsule-i18n.js';

let db: TestDb;
let env: CapsuleEnv;

const NOW = new Date('2027-02-12T12:00:00Z');

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
  db = createTestDb();
  env = makeEnv(db);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const freeBody = (over: Record<string, unknown> = {}) => ({
  senderName: 'Alex',
  recipientName: 'Sam',
  duration: 3,
  theme: 'classic-cream',
  days: [
    { day: 1, title: 'One', message: 'MSG_ONE' },
    { day: 2, title: 'Two', message: 'MSG_TWO' },
    { day: 3, title: 'Three', message: 'MSG_THREE' },
  ],
  ...over,
});

async function create(body: unknown = freeBody(), headers: Record<string, string> = {}) {
  const res = await createCapsule(makeContext(jsonRequest('/api/capsules', 'POST', body, headers), env));
  return { res, data: (await res.json()) as Record<string, any> };
}

async function get(slug: string, opts: { tz?: string; token?: string; pin?: string; ip?: string } = {}) {
  const headers: Record<string, string> = { 'CF-Connecting-IP': opts.ip ?? '203.0.113.7' };
  if (opts.token !== undefined) headers['X-Edit-Token'] = opts.token;
  if (opts.pin !== undefined) headers['X-Capsule-Pin'] = opts.pin;
  const q = opts.tz !== undefined ? `?tzOffset=${encodeURIComponent(opts.tz)}` : '';
  const req = new Request(`https://countelle.com/api/capsules/${slug}${q}`, { headers });
  const res = await getCapsule(makeContext(req, env, { slug }));
  const text = await res.text();
  return { res, text, data: JSON.parse(text) as Record<string, any> };
}

async function patch(slug: string, body: unknown, token?: string) {
  const headers: Record<string, string> = token === undefined ? {} : { 'X-Edit-Token': token };
  const res = await patchCapsule(makeContext(jsonRequest(`/api/capsules/${slug}`, 'PATCH', body, headers), env, { slug }));
  return { res, data: (await res.json()) as Record<string, any> };
}

function markPaid(slug: string) {
  db.raw.prepare('UPDATE capsules SET is_paid = 1 WHERE slug = ?').run(slug);
}

function row(slug: string) {
  return db.raw.prepare('SELECT * FROM capsules WHERE slug = ?').get(slug) as Record<string, any> | undefined;
}

describe('POST /api/capsules', () => {
  it('creates a free 3-day capsule and returns the passcode once (only its hash is stored)', async () => {
    const { res, data } = await create();
    expect(res.status).toBe(201);
    expect(data.slug).toMatch(/^[a-z0-9]{6}$/);
    expect(data.editToken).toMatch(/^[a-z]+-[a-z]+-\d{2}$/);
    expect(data.shareUrl).toBe(`https://countelle.com/c/${data.slug}`);
    expect(data.manageUrl).toBe(`https://countelle.com/c/${data.slug}/manage`);
    expect(data).toMatchObject({ duration: 3, startDate: '2027-02-12', expiresAt: '2027-05-15T00:00:00Z', isPaid: false });
    const r = row(data.slug)!;
    expect(r.edit_token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(r)).not.toContain(data.editToken);
    expect(r.created_ip_hash).not.toContain('203.0.113.7');
    expect(r.is_paid).toBe(0);
    expect(r.expires_at).toBe('2027-05-15T00:00:00Z');
    const days = JSON.parse(r.days_json);
    expect(days.map((d: any) => d.unlockDate)).toEqual(['2027-02-12', '2027-02-13', '2027-02-14']);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it('ignores client-sent unlockDate and computes it server-side', async () => {
    const { data } = await create(freeBody({ days: [{ day: 1, message: 'x', unlockDate: '2020-01-01' }] }));
    expect(JSON.parse(row(data.slug)!.days_json)[0].unlockDate).toBe('2027-02-12');
  });

  it('allows a 7/14-day pre-checkout draft with up to 3 notes (stored unpaid)', async () => {
    const { res, data } = await create(freeBody({ duration: 7, theme: 'midnight-gold' }));
    expect(res.status).toBe(201);
    expect(data.startDate).toBe('2027-02-08');
    expect(row(data.slug)).toMatchObject({ is_paid: 0, duration: 7, theme: 'midnight-gold' });
  });

  it.each([
    ['premium theme on free 3-day', freeBody({ theme: 'blush-wax' })],
    ['more than 3 notes', freeBody({ duration: 7, days: [1, 2, 3, 4].map((day) => ({ day, message: 'm' })) })],
    ['a note beyond day 3', freeBody({ duration: 7, days: [{ day: 5, message: 'm' }] })],
    ['songUrl', freeBody({ days: [{ day: 1, message: 'm', songUrl: 'https://youtu.be/x' }] })],
    ['couponText', freeBody({ days: [{ day: 1, message: 'm', couponText: 'Dinner' }] })],
  ])('free/paid boundary: rejects %s with 403 payment_required', async (_label, body) => {
    const { res, data } = await create(body);
    expect(res.status).toBe(403);
    expect(data.code).toBe('payment_required');
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM capsules').get()).toEqual({ n: 0 });
  });

  it.each([
    ['bad duration', freeBody({ duration: 5 })],
    ['missing sender', freeBody({ senderName: '   ' })],
    ['too-long name', freeBody({ recipientName: 'x'.repeat(61) })],
    ['note over 500 chars', freeBody({ days: [{ day: 1, message: 'x'.repeat(501) }] })],
    ['empty note', freeBody({ days: [{ day: 1, message: '  ' }] })],
    ['duplicate day', freeBody({ days: [{ day: 1, message: 'a' }, { day: 1, message: 'b' }] })],
    ['unknown theme', freeBody({ duration: 7, theme: 'neon' })],
    ['no notes', freeBody({ days: [] })],
  ])('validation: rejects %s with 400', async (_label, body) => {
    const { res } = await create(body);
    expect(res.status).toBe(400);
  });

  it('accepts exactly 500 characters', async () => {
    const { res } = await create(freeBody({ days: [{ day: 1, message: 'x'.repeat(500) }] }));
    expect(res.status).toBe(201);
  });

  it('415 for non-JSON, 400 for malformed JSON, 413 for huge bodies', async () => {
    const r1 = await createCapsule(
      makeContext(new Request('https://countelle.com/api/capsules', { method: 'POST', body: 'x', headers: { 'Content-Type': 'text/plain' } }), env),
    );
    expect(r1.status).toBe(415);
    expect((await create('{not json')).res.status).toBe(400);
    expect((await create({ ...freeBody(), pad: 'x'.repeat(70 * 1024) })).res.status).toBe(413);
  });

  it('rate limits to 5 capsules per IP per hour (429 + Retry-After)', async () => {
    for (let i = 0; i < 5; i++) expect((await create()).res.status).toBe(201);
    const { res, data } = await create();
    expect(res.status).toBe(429);
    expect(data.code).toBe('rate_limited');
    expect(res.headers.get('Retry-After')).toBe('3600');
    // a different IP is unaffected
    expect((await create(freeBody(), { 'CF-Connecting-IP': '198.51.100.1' })).res.status).toBe(201);
    // after an hour the hourly window resets
    vi.setSystemTime(new Date(NOW.getTime() + 3_600_001));
    expect((await create()).res.status).toBe(201);
  });
});

describe('GET /api/capsules/:slug (recipient mode)', () => {
  it('strips locked days server-side on 2027-02-12', async () => {
    const { data: c } = await create();
    const { res, text, data } = await get(c.slug, { tz: '0' });
    expect(res.status).toBe(200);
    expect(data.mode).toBe('recipient');
    expect(data.recipientLocalDate).toBe('2027-02-12');
    expect(data.days[0]).toMatchObject({ day: 1, locked: false, message: 'MSG_ONE', title: 'One' });
    expect(data.days[1]).toEqual({ day: 2, unlockDate: '2027-02-13', locked: true });
    expect(data.days[2]).toEqual({ day: 3, unlockDate: '2027-02-14', locked: true });
    expect(text).not.toContain('MSG_TWO');
    expect(text).not.toContain('MSG_THREE');
    expect(text).not.toContain('Two');
    for (const secret of ['edit_token_hash', 'pin_hash', 'created_ip_hash', 'owner_email', c.editToken]) {
      expect(text).not.toContain(secret);
    }
  });

  it('uses the recipient time zone (UTC+14 is already Feb 13)', async () => {
    const { data: c } = await create();
    const { data } = await get(c.slug, { tz: '840' });
    expect(data.recipientLocalDate).toBe('2027-02-13');
    expect(data.days.filter((d: any) => !d.locked)).toHaveLength(2);
    const west = await get(c.slug, { tz: '-720' });
    expect(west.data.recipientLocalDate).toBe('2027-02-12');
  });

  it('400 on invalid tzOffset, 404 on unknown / invalid / expired slugs', async () => {
    const { data: c } = await create();
    expect((await get(c.slug, { tz: '900' })).res.status).toBe(400);
    expect((await get(c.slug, { tz: 'abc' })).res.status).toBe(400);
    expect((await get('nope99')).res.status).toBe(404);
    expect((await get('../etc')).res.status).toBe(404);
    db.raw.prepare("UPDATE capsules SET expires_at = '2027-02-01T00:00:00Z' WHERE slug = ?").run(c.slug);
    expect((await get(c.slug)).res.status).toBe(404);
  });

  it('unpaid 7/14-day drafts are not viewable by recipients (403) but are in manage mode', async () => {
    const { data: c } = await create(freeBody({ duration: 7 }));
    const r = await get(c.slug);
    expect(r.res.status).toBe(403);
    expect(r.data.code).toBe('payment_required');
    expect(r.text).not.toContain('MSG_ONE');
    const m = await get(c.slug, { token: c.editToken });
    expect(m.res.status).toBe(200);
    markPaid(c.slug);
    expect((await get(c.slug)).res.status).toBe(200);
  });
});

describe('passcode auth (manage mode)', () => {
  it('valid X-Edit-Token returns all days unlocked; normalizes case/whitespace', async () => {
    const { data: c } = await create();
    const { res, data, text } = await get(c.slug, { token: `  ${c.editToken.toUpperCase()} ` });
    expect(res.status).toBe(200);
    expect(data.mode).toBe('manage');
    expect(data.days.every((d: any) => d.locked === false)).toBe(true);
    expect(text).toContain('MSG_THREE');
    expect(text).not.toContain('edit_token_hash');
  });

  it('wrong passcode -> 401 on GET, 403 on PATCH; missing -> 401 on PATCH', async () => {
    const { data: c } = await create();
    expect((await get(c.slug, { token: 'rose-moon-00' })).res.status).toBe(401);
    expect((await patch(c.slug, { senderName: 'Hacker' }, 'rose-moon-00')).res.status).toBe(403);
    expect((await patch(c.slug, { senderName: 'Hacker' })).res.status).toBe(401);
    expect(row(c.slug)!.sender_name).toBe('Alex');
  });
});

describe('PATCH /api/capsules/:slug free/paid boundary', () => {
  it.each([
    ['premium theme', { theme: 'vintage-rose' }],
    ['7-day upgrade', { duration: 7 }],
    ['14-day upgrade', { duration: 14 }],
    ['custom slug', { customSlug: 'sam-and-alex' }],
    ['PIN', { pin: '1234' }],
    ['songUrl', { days: [{ day: 1, message: 'm', songUrl: 'https://youtu.be/x' }] }],
    ['couponText', { days: [{ day: 1, message: 'm', couponText: 'Dinner' }] }],
  ])('unpaid capsule cannot set %s (403 payment_required)', async (_label, body) => {
    const { data: c } = await create();
    const before = row(c.slug);
    const { res, data } = await patch(c.slug, body, c.editToken);
    expect(res.status).toBe(403);
    expect(data.code).toBe('payment_required');
    expect(row(c.slug)).toEqual(before);
  });

  it('unpaid 7-day draft cannot store more than 3 notes or notes beyond day 3 (403)', async () => {
    const { data: c } = await create(freeBody({ duration: 7 }));
    for (const days of [[1, 2, 3, 4].map((day) => ({ day, message: 'm' })), [{ day: 6, message: 'm' }]]) {
      const { res, data } = await patch(c.slug, { days }, c.editToken);
      expect(res.status).toBe(403);
      expect(data.code).toBe('payment_required');
    }
  });

  it('unpaid capsule can edit names and its 3 notes', async () => {
    const { data: c } = await create();
    const { res, data } = await patch(
      c.slug,
      { senderName: 'Alexis', days: [{ day: 1, message: 'Updated' }, { day: 3, message: 'Last' }] },
      c.editToken,
    );
    expect(res.status).toBe(200);
    expect(data).toMatchObject({ senderName: 'Alexis', isPaid: false, theme: 'classic-cream' });
    expect(JSON.parse(row(c.slug)!.days_json).map((d: any) => d.message)).toEqual(['Updated', 'Last']);
  });

  it('unpaid 7-day draft may switch down to the free 3-day capsule (theme forced to classic)', async () => {
    const { data: c } = await create(freeBody({ duration: 7, theme: 'midnight-gold' }));
    const { res, data } = await patch(c.slug, { duration: 3 }, c.editToken);
    expect(res.status).toBe(200);
    expect(data).toMatchObject({ duration: 3, startDate: '2027-02-12', theme: 'classic-cream' });
  });

  it('paid capsule unlocks 14 days, themes, songs, coupons', async () => {
    const { data: c } = await create(freeBody({ duration: 7 }));
    markPaid(c.slug);
    const days = Array.from({ length: 14 }, (_, i) => ({
      day: i + 1,
      title: `T${i + 1}`,
      message: `M${i + 1}`,
      songUrl: 'https://open.spotify.com/track/abc',
      couponText: 'One movie night',
    }));
    const { res, data } = await patch(c.slug, { duration: 14, theme: 'midnight-gold', days }, c.editToken);
    expect(res.status).toBe(200);
    expect(data).toMatchObject({ duration: 14, startDate: '2027-02-01', theme: 'midnight-gold', isPaid: true });
    expect(data.days).toHaveLength(14);
    expect(data.days[13]).toMatchObject({ unlockDate: '2027-02-14', songUrl: 'https://open.spotify.com/track/abc' });
    // recipient on 2027-02-12 (UTC) sees 12 notes; paid fields included on unlocked days only
    const r = await get(c.slug, { tz: '0' });
    expect(r.data.days.filter((d: any) => !d.locked)).toHaveLength(12);
    expect(r.data.days[0].couponText).toBe('One movie night');
    expect(r.text).not.toContain('M13');
    expect(r.text).not.toContain('M14');
  });

  it('paid capsule rejects non-allowlisted song links and over-long coupons (400)', async () => {
    const { data: c } = await create();
    markPaid(c.slug);
    expect((await patch(c.slug, { days: [{ day: 1, message: 'm', songUrl: 'javascript:alert(1)' }] }, c.editToken)).res.status).toBe(400);
    expect((await patch(c.slug, { days: [{ day: 1, message: 'm', couponText: 'x'.repeat(161) }] }, c.editToken)).res.status).toBe(400);
  });

  it('custom slug: atomic rename, 409 on conflict, 400 on reserved/invalid', async () => {
    const { data: a } = await create();
    const { data: b } = await create();
    markPaid(a.slug);
    markPaid(b.slug);
    const ok = await patch(a.slug, { customSlug: 'Sam-And-Alex' }, a.editToken);
    expect(ok.res.status).toBe(200);
    expect(ok.data.slug).toBe('sam-and-alex');
    expect(ok.data.shareUrl).toBe('https://countelle.com/c/sam-and-alex');
    expect((await get(a.slug)).res.status).toBe(404);
    expect((await get('sam-and-alex')).res.status).toBe(200);

    const conflict = await patch(b.slug, { customSlug: 'sam-and-alex' }, b.editToken);
    expect(conflict.res.status).toBe(409);
    expect(conflict.data.code).toBe('slug_taken');
    expect(row(b.slug)).toBeTruthy();

    expect((await patch(b.slug, { customSlug: 'admin' }, b.editToken)).res.status).toBe(400);
    expect((await patch(b.slug, { customSlug: '-bad-' }, b.editToken)).res.status).toBe(400);
  });
});

describe('PIN lock', () => {
  it('PIN-protected capsule requires the right PIN; survives custom slug rename; manage bypasses it', async () => {
    const { data: c } = await create();
    markPaid(c.slug);
    expect((await patch(c.slug, { pin: '12a4' }, c.editToken)).res.status).toBe(400);
    const set = await patch(c.slug, { pin: '0420' }, c.editToken);
    expect(set.data.hasPin).toBe(true);
    expect(row(c.slug)!.pin_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(row(c.slug)!.pin_hash).not.toContain('0420');

    const none = await get(c.slug);
    expect(none.res.status).toBe(401);
    expect(none.data).toMatchObject({ pinRequired: true });
    expect(none.text).not.toContain('MSG_ONE');
    const wrong = await get(c.slug, { pin: '1111' });
    expect(wrong.res.status).toBe(401);
    expect(wrong.data.pinRequired).toBe(true);
    expect((await get(c.slug, { pin: '0420' })).res.status).toBe(200);
    expect((await get(c.slug, { token: c.editToken })).res.status).toBe(200);

    await patch(c.slug, { customSlug: 'our-secret' }, c.editToken);
    expect((await get('our-secret')).res.status).toBe(401);
    expect((await get('our-secret', { pin: '0420' })).res.status).toBe(200);

    const cleared = await patch('our-secret', { pin: null }, c.editToken);
    expect(cleared.data.hasPin).toBe(false);
    expect((await get('our-secret')).res.status).toBe(200);
  });
});

describe('PIN brute-force throttle (CWE-307)', () => {
  async function pinnedCapsule() {
    const { data: c } = await create();
    markPaid(c.slug);
    await patch(c.slug, { pin: '0420' }, c.editToken);
    return c;
  }

  it('applies every migration, including pin_attempts', () => {
    expect(db.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'pin_attempts'").get()).toBeTruthy();
  });

  it('returns 429 + Retry-After on the 6th attempt after 5 wrong PINs, and blocks even the correct PIN', async () => {
    const c = await pinnedCapsule();
    for (let i = 0; i < 5; i++) {
      const r = await get(c.slug, { pin: '1111' });
      expect(r.res.status).toBe(401);
      expect(r.data.pinRequired).toBe(true);
    }
    const sixth = await get(c.slug, { pin: '2222' });
    expect(sixth.res.status).toBe(429);
    expect(sixth.res.headers.get('Retry-After')).toBe('900');
    expect(sixth.data).toMatchObject({ pinRequired: true, code: 'pin_rate_limited' });
    expect(typeof sixth.data.error).toBe('string');

    const correct = await get(c.slug, { pin: '0420' });
    expect(correct.res.status).toBe(429);
    expect(correct.text).not.toContain('MSG_ONE');
    expect(Number(correct.res.headers.get('Retry-After'))).toBeGreaterThan(0);

    // Other IPs and the owner's manage view are unaffected.
    expect((await get(c.slug, { pin: '0420', ip: '198.51.100.9' })).res.status).toBe(200);
    expect((await get(c.slug, { token: c.editToken })).res.status).toBe(200);

    // Lockout expires after 15 minutes; the correct PIN then works.
    vi.setSystemTime(new Date(NOW.getTime() + 14 * 60 * 1000));
    expect((await get(c.slug, { pin: '0420' })).res.status).toBe(429);
    vi.setSystemTime(new Date(NOW.getTime() + 15 * 60 * 1000 + 1000));
    expect((await get(c.slug, { pin: '0420' })).res.status).toBe(200);
  });

  it('resets the failure counter after a correct PIN', async () => {
    const c = await pinnedCapsule();
    for (let i = 0; i < 4; i++) expect((await get(c.slug, { pin: '1111' })).res.status).toBe(401);
    expect((await get(c.slug, { pin: '0420' })).res.status).toBe(200);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM pin_attempts').get()).toMatchObject({ n: 0 });
    for (let i = 0; i < 4; i++) expect((await get(c.slug, { pin: '1111' })).res.status).toBe(401);
    expect((await get(c.slug, { pin: '0420' })).res.status).toBe(200);
  });

  it('starts a fresh window when failures are more than 15 minutes apart', async () => {
    const c = await pinnedCapsule();
    for (let i = 0; i < 4; i++) await get(c.slug, { pin: '1111' });
    vi.setSystemTime(new Date(NOW.getTime() + 16 * 60 * 1000));
    for (let i = 0; i < 4; i++) expect((await get(c.slug, { pin: '1111' })).res.status).toBe(401);
    expect((await get(c.slug, { pin: '0420' })).res.status).toBe(200);
  });

  it('throttles wrong X-Edit-Token attempts on GET, PATCH and checkout the same way', async () => {
    const { data: c } = await create();
    for (let i = 0; i < 3; i++) expect((await get(c.slug, { token: 'wrong-pass-00' })).res.status).toBe(401);
    for (let i = 0; i < 2; i++) expect((await patch(c.slug, { senderName: 'X' }, 'wrong-pass-00')).res.status).toBe(403);
    const locked = await get(c.slug, { token: c.editToken });
    expect(locked.res.status).toBe(429);
    expect(locked.res.headers.get('Retry-After')).toBe('900');
    expect(locked.data.code).toBe('edit_rate_limited');
    expect((await patch(c.slug, { senderName: 'X' }, c.editToken)).res.status).toBe(429);
    const co = await postCheckout(
      makeContext(jsonRequest('/api/checkout', 'POST', { slug: c.slug }, { 'X-Edit-Token': c.editToken }), env),
    );
    expect(co.status).toBe(429);
    expect(row(c.slug)!.sender_name).toBe('Alex');
    vi.setSystemTime(new Date(NOW.getTime() + 15 * 60 * 1000 + 1000));
    expect((await get(c.slug, { token: c.editToken })).res.status).toBe(200);
  });
});

describe('XSS: user text is data, never markup', () => {
  it('stores script payloads verbatim as JSON text and never renders them into /c/* HTML', async () => {
    const payload = `<script>alert(1)</script><img src=x onerror=alert(2)>`;
    const { data: c } = await create(freeBody({ senderName: payload, days: [{ day: 1, title: payload, message: payload }] }));
    const r = await get(c.slug);
    expect(r.res.headers.get('Content-Type')).toContain('application/json');
    expect(r.data.days[0].message).toBe(payload);
    const page = await recipientPage(makeContext(new Request(`https://countelle.com/c/${c.slug}`), env, { slug: c.slug }));
    const html = await page.text();
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('onerror=alert');
  });
});

describe('/c/:slug and /c/:slug/manage pages', () => {
  it.each([
    ['recipient', recipientPage],
    ['manage', managePage],
  ])('%s page: noindex header + meta, no ads, strict CSP', async (_label, handler) => {
    const { data: c } = await create();
    const res = await handler(makeContext(new Request(`https://countelle.com/c/${c.slug}`), env, { slug: c.slug }));
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(res.headers.get('Referrer-Policy')).toBe('no-referrer');
    expect(res.headers.get('Content-Security-Policy')).toContain("script-src 'self'");
    const html = await res.text();
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(html).toContain('<meta name="referrer" content="no-referrer">');
    expect(html).toContain(`© ${new Date().getUTCFullYear()} Countelle`);
    expect(html).not.toContain('© 2026 Countelle');
    expect(html).not.toMatch(/adsbygoogle|googlesyndication|pagead2|ad-slot|ins class="adsbygoogle"/i);
    expect(html).not.toContain('MSG_ONE');
    expect(html).toContain('href="/valentine-love-notes/"');
  });

  it('unknown slug: 404 but still noindex and ad-free', async () => {
    for (const handler of [recipientPage, managePage]) {
      const res = await handler(makeContext(new Request('https://countelle.com/c/zzzzzz'), env, { slug: 'zzzzzz' }));
      expect(res.status).toBe(404);
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
      expect(res.headers.get('Referrer-Policy')).toBe('no-referrer');
      const html = await res.text();
      expect(html).toContain('noindex, nofollow');
      expect(html).not.toMatch(/adsbygoogle/i);
    }
  });
});

describe('capsule locale (0003_add_capsule_locale.sql)', () => {
  it('stores en by default, and fr / es when given; GET and PATCH echo it', async () => {
    const { res, data } = await create();
    expect(res.status).toBe(201);
    expect(data.locale).toBe('en');
    for (const locale of ['fr', 'es'] as const) {
      const made = await create(freeBody({ locale }));
      expect(made.res.status).toBe(201);
      expect(made.data.locale).toBe(locale);
      const row = db.raw.prepare('SELECT locale FROM capsules WHERE slug = ?').get(made.data.slug) as { locale: string };
      expect(row.locale).toBe(locale);
      expect((await get(made.data.slug)).data.locale).toBe(locale);
      expect((await get(made.data.slug, { token: made.data.editToken })).data.locale).toBe(locale);
      const p = await patch(made.data.slug, { senderName: 'Alexandre' }, made.data.editToken);
      expect(p.data.locale).toBe(locale);
    }
    expect((await create(freeBody({ locale: '' }))).data.locale).toBe('en');
    expect((await create(freeBody({ locale: null }))).data.locale).toBe('en');
  });

  it.each(['de', 'FR', 'en-US', 5, ['fr'], {}])('rejects locale %j with 400', async (locale) => {
    const { res, data } = await create(freeBody({ locale }));
    expect(res.status).toBe(400);
    expect(data.field).toBe('locale');
  });

  it('the migration backfills existing rows to en and the CHECK constraint refuses other values', () => {
    const cols = db.raw.prepare("SELECT name, dflt_value, \"notnull\" AS nn FROM pragma_table_info('capsules') WHERE name = 'locale'").get() as { name: string; dflt_value: string; nn: number };
    expect(cols).toMatchObject({ name: 'locale', dflt_value: "'en'", nn: 1 });
    expect(() => db.raw.exec("UPDATE capsules SET locale = 'de'")).not.toThrow(); // no rows yet
    db.raw.exec(
      "INSERT INTO capsules (slug, edit_token_hash, sender_name, recipient_name, duration, start_date, theme, is_paid, days_json, created_at, updated_at, expires_at) VALUES ('legacy1', 'h', 'A', 'B', 3, '2027-02-12', 'classic-cream', 0, '[]', 'x', 'x', '2027-05-15T00:00:00Z')",
    );
    expect((db.raw.prepare("SELECT locale FROM capsules WHERE slug = 'legacy1'").get() as { locale: string }).locale).toBe('en');
    expect(() => db.raw.exec("UPDATE capsules SET locale = 'de' WHERE slug = 'legacy1'")).toThrow();
  });

  it.each([
    ['fr', 'recipient', recipientPage, 'Ouvrir mes mots doux', '/fr/capsule-mots-doux-saint-valentin/'],
    ['fr', 'manage', managePage, 'Enregistrer les modifications', '/fr/capsule-mots-doux-saint-valentin/'],
    ['es', 'recipient', recipientPage, 'Abrir mis mensajes de amor', '/es/capsula-mensajes-san-valentin/'],
    ['es', 'manage', managePage, 'Guardar todos los cambios', '/es/capsula-mensajes-san-valentin/'],
  ] as const)('%s %s page renders in its language with every protection and zero English UI', async (locale, _p, handler, phrase, creator) => {
    const { data: c } = await create(freeBody({ locale }));
    const res = await handler(makeContext(new Request(`https://countelle.com/c/${c.slug}`), env, { slug: c.slug }));
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(res.headers.get('Referrer-Policy')).toBe('no-referrer');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    const html = await res.text();
    expect(html).toContain(`<html lang="${locale}">`);
    expect(html).toContain(`data-locale="${locale}"`);
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(html).not.toMatch(/adsbygoogle|googlesyndication|pagead2|ad-slot/i);
    expect(html).toContain(phrase);
    expect(html).toContain(`href="${creator}"`);
    expect(englishLeaks(userFacingText(html))).toEqual([]);
  });

  it('404 pages follow Accept-Language and stay noindex', async () => {
    const res = await recipientPage(makeContext(new Request('https://countelle.com/c/zzzzzz', { headers: { 'Accept-Language': 'es-MX,es;q=0.9' } }), env, { slug: 'zzzzzz' }));
    expect(res.status).toBe(404);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    const html = await res.text();
    expect(html).toContain('<html lang="es">');
    expect(html).toContain('No encontramos esta cápsula');
  });

  it('PIN throttle still applies to FR capsules (429 after 5 wrong PINs)', async () => {
    const { data: c } = await create(freeBody({ locale: 'fr' }));
    markPaid(c.slug);
    await patch(c.slug, { pin: '1234' }, c.editToken);
    let last = 0;
    for (let i = 0; i < 6; i++) last = (await get(c.slug, { pin: '0000' })).res.status;
    expect(last).toBe(429);
  });

  it('runtime dictionaries: FR / ES have every EN key, and no value left identical to English', () => {
    const allow = new Set(['WhatsApp', 'SMS', 'Countelle', 'h', 'd', 'mar', 'sept', 'oct', 'nov', '', 'Para', 'Tema']);
    const walk = (en: unknown, other: unknown, path: string, out: string[]) => {
      if (typeof en === 'string') {
        if (typeof other !== 'string' || !other.trim() && en.trim()) out.push(`${path}: missing`);
        else if (other === en && !allow.has(en)) out.push(`${path}: identical "${en}"`);
        return;
      }
      if (Array.isArray(en)) {
        if (!Array.isArray(other) || other.length !== en.length) return void out.push(`${path}: length`);
        en.forEach((v, i) => walk(v, other[i], `${path}[${i}]`, out));
        return;
      }
      if (en && typeof en === 'object') {
        for (const k of Object.keys(en)) walk((en as Record<string, unknown>)[k], (other as Record<string, unknown> | undefined)?.[k], `${path}.${k}`, out);
      }
    };
    for (const loc of ['fr', 'es'] as const) {
      const out: string[] = [];
      walk(CAPSULE_RUNTIME_UI.en, CAPSULE_RUNTIME_UI[loc], loc, out);
      // Hrefs differ by design except /terms/ (EN-only page); dates arrays share a few abbreviations.
      expect(out.filter((x) => !/\.(weekdays|months)\[|units\./.test(x))).toEqual([]);
    }
  });
});

describe('POST /api/checkout', () => {
  async function checkout(slug: string, token?: string, e: CapsuleEnv = env, body: Record<string, unknown> = { slug }) {
    const headers: Record<string, string> = token === undefined ? {} : { 'X-Edit-Token': token };
    const res = await postCheckout(makeContext(jsonRequest('/api/checkout', 'POST', body, headers), e));
    return { res, data: (await res.json()) as Record<string, any> };
  }

  it('degrades gracefully (503) when Creem secrets are missing — no mock mode', async () => {
    const { data: c } = await create(freeBody({ duration: 7 }));
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    for (const e of [env, makeEnv(db, { CREEM_API_KEY: 'k' }), makeEnv(db, { CREEM_PRODUCT_ID: 'p' }), makeEnv(db, { CREEM_API_KEY: 'k', CREEM_PRODUCT_ID: 'p', CREEM_MODE: 'mock' })]) {
      const { res, data } = await checkout(c.slug, c.editToken, e);
      expect(res.status).toBe(503);
      expect(data.code).toBe('checkout_unavailable');
    }
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(row(c.slug)!.is_paid).toBe(0);
  });

  it('requires the edit passcode and rejects already-paid capsules', async () => {
    const { data: c } = await create();
    expect((await checkout(c.slug)).res.status).toBe(401);
    expect((await checkout(c.slug, 'wrong-pass-11')).res.status).toBe(403);
    expect((await checkout('zzzzzz', c.editToken)).res.status).toBe(404);
    markPaid(c.slug);
    const paid = await checkout(c.slug, c.editToken);
    expect(paid.res.status).toBe(409);
    expect(paid.data.code).toBe('already_paid');
  });

  it('creates a Creem checkout with Countelle metadata, own product id and success_url', async () => {
    const { data: c } = await create(freeBody({ duration: 14 }));
    const fetchSpy = vi.fn(async () => new Response(JSON.stringify({ checkout_url: 'https://checkout.creem.io/ch_123' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchSpy);
    const e = makeEnv(db, { CREEM_API_KEY: 'creem_test_key', CREEM_PRODUCT_ID: 'prod_countelle_capsule', CREEM_MODE: 'test' });
    const { res, data } = await checkout(c.slug, c.editToken, e, { slug: c.slug, email: 'sam@example.com' });
    expect(res.status).toBe(200);
    expect(data).toEqual({ checkoutUrl: 'https://checkout.creem.io/ch_123', slug: c.slug });
    expect(fetchSpy).toHaveBeenCalledOnce();
    const [url, init] = fetchSpy.mock.calls[0]! as unknown as [string, RequestInit];
    expect(url).toBe('https://test-api.creem.io/v1/checkouts');
    expect((init.headers as Record<string, string>)['x-api-key']).toBe('creem_test_key');
    const sent = JSON.parse(String(init.body));
    expect(sent).toMatchObject({
      product_id: 'prod_countelle_capsule',
      success_url: `https://countelle.com/c/${c.slug}/manage?paid=1`,
      metadata: { app: 'countelle', capsule_slug: c.slug },
      customer: { email: 'sam@example.com' },
    });
    expect(sent.request_id).toMatch(new RegExp(`^cnt_${c.slug}_`));
  });

  it('uses the live API by default and returns 502 on Creem failure or bad payload', async () => {
    const { data: c } = await create();
    const e = makeEnv(db, { CREEM_API_KEY: 'k', CREEM_PRODUCT_ID: 'p', CREEM_MODE: undefined });
    const fail = vi.fn(async () => new Response('nope', { status: 500 }));
    vi.stubGlobal('fetch', fail);
    expect((await checkout(c.slug, c.editToken, e)).res.status).toBe(502);
    expect((fail.mock.calls[0] as unknown as [string])[0]).toBe('https://api.creem.io/v1/checkouts');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ checkout_url: 'javascript:alert(1)' }))));
    expect((await checkout(c.slug, c.editToken, e)).data.code).toBe('checkout_failed');
  });

  it('GET /api/checkout exposes only price + availability', async () => {
    const res = await checkoutInfo(makeContext(new Request('https://countelle.com/api/checkout'), makeEnv(db, { PUBLIC_CAPSULE_PRICE: '7.99', CREEM_API_KEY: 'secret' })));
    const data = await res.json();
    expect(data).toEqual({ price: '7.99', currency: 'USD', available: false });
    expect(JSON.stringify(data)).not.toContain('secret');
  });
});
