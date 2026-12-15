import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost as webhook } from '../functions/api/webhooks/creem';
import { onRequestPost as createCapsule } from '../functions/api/capsules/index';
import type { CapsuleEnv } from '../functions/_shared/types';
import { evaluateCreemWebhookEvent, resolveCreemMode, verifyCreemWebhookSignature } from '../src/lib/capsule/creem';
import { hmacSha256Hex } from '../src/lib/capsule/hashing';
import { createTestDb, jsonRequest, makeContext, makeEnv, type TestDb } from './helpers/d1';

const SECRET = 'whsec_countelle_test';
const PRODUCT = 'prod_countelle_capsule';
// A product id belonging to another app on the same Creem account (e.g. SheetPerch). Never Countelle's.
const OTHER_PRODUCT = 'prod_other_app_starter_pack';

let db: TestDb;
let env: CapsuleEnv;
let slug: string;

beforeEach(async () => {
  db = createTestDb();
  env = makeEnv(db, { CREEM_WEBHOOK_SECRET: SECRET, CREEM_PRODUCT_ID: PRODUCT });
  const res = await createCapsule(
    makeContext(
      jsonRequest('/api/capsules', 'POST', {
        senderName: 'Alex',
        recipientName: 'Sam',
        duration: 7,
        days: [{ day: 1, message: 'hi' }],
      }),
      env,
    ),
  );
  slug = ((await res.json()) as { slug: string }).slug;
});
afterEach(() => vi.unstubAllGlobals());

function countelleEvent(over: Record<string, unknown> = {}, objOver: Record<string, unknown> = {}) {
  return {
    id: 'evt_1',
    eventType: 'checkout.completed',
    created_at: 1_800_000_000,
    object: {
      id: 'ch_1',
      product: { id: PRODUCT },
      order: { id: 'ord_1', amount_paid: 999 },
      customer: { id: 'cust_1', email: 'buyer@example.com' },
      metadata: { app: 'countelle', capsule_slug: slug },
      ...objOver,
    },
    ...over,
  };
}

async function send(body: unknown, sig?: string | null, e: CapsuleEnv = env) {
  const raw = typeof body === 'string' ? body : JSON.stringify(body);
  const signature = sig === undefined ? await hmacSha256Hex(SECRET, raw) : sig;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (signature !== null) headers['creem-signature'] = signature;
  const ctx = makeContext(new Request('https://countelle.com/api/webhooks/creem', { method: 'POST', body: raw, headers }), e);
  const res = await webhook(ctx);
  return { res, data: (await res.json()) as Record<string, unknown>, ctx };
}

const paidRow = () => db.raw.prepare('SELECT is_paid, creem_order_id, owner_email, updated_at FROM capsules WHERE slug = ?').get(slug) as Record<string, unknown>;

describe('Creem webhook signature', () => {
  it('rejects missing and invalid signatures with 401 and leaves the DB untouched', async () => {
    expect((await send(countelleEvent(), null)).res.status).toBe(401);
    expect((await send(countelleEvent(), 'deadbeef')).res.status).toBe(401);
    expect((await send(countelleEvent(), await hmacSha256Hex('wrong_secret', JSON.stringify(countelleEvent())))).res.status).toBe(401);
    // signature over a different body (tampered payload)
    const sigForOther = await hmacSha256Hex(SECRET, JSON.stringify(countelleEvent({ id: 'evt_other' })));
    expect((await send(countelleEvent(), sigForOther)).res.status).toBe(401);
    expect(paidRow().is_paid).toBe(0);
  });

  it('accepts lowercase and uppercase hex signatures', async () => {
    const raw = JSON.stringify(countelleEvent());
    const sig = await hmacSha256Hex(SECRET, raw);
    expect(await verifyCreemWebhookSignature(raw, sig, SECRET)).toBe(true);
    expect(await verifyCreemWebhookSignature(raw, sig.toUpperCase(), SECRET)).toBe(true);
    expect(await verifyCreemWebhookSignature(raw, sig, undefined)).toBe(false);
    expect(await verifyCreemWebhookSignature(raw, null, SECRET)).toBe(false);
    expect((await send(raw, sig.toUpperCase())).res.status).toBe(200);
  });

  it('fails closed with 503 when the webhook secret is not configured', async () => {
    const e = makeEnv(db, { CREEM_PRODUCT_ID: PRODUCT });
    expect((await send(countelleEvent(), undefined, e)).res.status).toBe(503);
    expect(paidRow().is_paid).toBe(0);
  });

  it('returns 400 for a correctly signed but malformed body', async () => {
    expect((await send('{oops')).res.status).toBe(400);
  });
});

describe('Creem webhook update', () => {
  it('marks the capsule paid with order id + owner email', async () => {
    const { res, data } = await send(countelleEvent());
    expect(res.status).toBe(200);
    expect(data).toEqual({ received: true, updated: true });
    expect(paidRow()).toMatchObject({ is_paid: 1, creem_order_id: 'ord_1', owner_email: 'buyer@example.com' });
  });

  it('is idempotent: replays answer 200 and keep the first order id / email', async () => {
    await send(countelleEvent());
    const first = paidRow();
    const replay = await send(countelleEvent());
    expect(replay.res.status).toBe(200);
    expect(replay.data).toEqual({ received: true, updated: false });
    const second = await send(countelleEvent({ id: 'evt_2' }, { order: { id: 'ord_2' }, customer: { email: 'other@example.com' } }));
    expect(second.res.status).toBe(200);
    expect(paidRow()).toEqual(first);
  });

  it('uses a single atomic UPDATE ... WHERE slug = ? statement', async () => {
    db.queries.length = 0;
    await send(countelleEvent());
    const writes = db.queries.filter((q) => /^\s*UPDATE/i.test(q));
    expect(writes).toHaveLength(1);
    expect(writes[0]).toMatch(/UPDATE capsules SET is_paid = 1, creem_order_id = \?, owner_email = \?, updated_at = \? WHERE slug = \?/);
  });

  it('unknown capsule slug answers 200 without changes', async () => {
    const { res, data } = await send(countelleEvent({}, { metadata: { app: 'countelle', capsule_slug: 'zzzzzz' } }));
    expect(res.status).toBe(200);
    expect(data).toEqual({ received: true, updated: false });
  });

  it('schedules a confirmation email only when RESEND_API_KEY is set', async () => {
    const fetchSpy = vi.fn(async () => new Response('{}'));
    vi.stubGlobal('fetch', fetchSpy);
    const silent = await send(countelleEvent());
    expect(silent.ctx.waited).toHaveLength(0);
    db.raw.prepare('UPDATE capsules SET is_paid = 0, creem_order_id = NULL, owner_email = NULL WHERE slug = ?').run(slug);
    const withEmail = await send(countelleEvent(), undefined, makeEnv(db, { CREEM_WEBHOOK_SECRET: SECRET, CREEM_PRODUCT_ID: PRODUCT, RESEND_API_KEY: 're_test' }));
    expect(withEmail.ctx.waited).toHaveLength(1);
    await Promise.all(withEmail.ctx.waited);
    expect((fetchSpy.mock.calls[0] as unknown as [string])[0]).toBe('https://api.resend.com/emails');
  });
});

describe('Cross-app isolation (shared Creem account)', () => {
  const ignoredCases: Array<[string, () => unknown]> = [
    ['SheetPerch checkout (other product, other app metadata)', () => ({
      id: 'evt_sp',
      eventType: 'checkout.completed',
      object: { product: { id: OTHER_PRODUCT }, order: { id: 'ord_sp' }, customer: { id: 'cust_sp' }, metadata: { user_id: 'u_123', plan: 'starter' } },
    })],
    ['SheetPerch subscription.paid', () => ({
      id: 'evt_sub',
      eventType: 'subscription.paid',
      object: { product: { id: OTHER_PRODUCT }, metadata: { user_id: 'u_123' }, last_transaction: { amount_paid: 900 } },
    })],
    ['our product but metadata.app is another app', () => countelleEvent({}, { metadata: { app: 'sheetperch', capsule_slug: slug } })],
    ['our metadata but another product id', () => countelleEvent({}, { product: { id: OTHER_PRODUCT } })],
    ['product as string of another app', () => countelleEvent({}, { product: OTHER_PRODUCT })],
    ['metadata missing', () => countelleEvent({}, { metadata: null })],
    ['invalid capsule slug', () => countelleEvent({}, { metadata: { app: 'countelle', capsule_slug: '../x' } })],
    ['refund event', () => countelleEvent({ eventType: 'refund.created' })],
    ['non-object JSON', () => [1, 2, 3]],
  ];

  it.each(ignoredCases)('%s -> HTTP 200 {"ignored":true}, DB untouched', async (_label, build) => {
    const { res, data } = await send(build());
    expect(res.status).toBe(200);
    expect(data).toEqual({ ignored: true });
    expect(paidRow()).toMatchObject({ is_paid: 0, creem_order_id: null, owner_email: null });
  });

  it('other-app events are ignored (200) even before CREEM_PRODUCT_ID is configured', async () => {
    const e = makeEnv(db, { CREEM_WEBHOOK_SECRET: SECRET });
    const { res, data } = await send(ignoredCases[0]![1](), undefined, e);
    expect(res.status).toBe(200);
    expect(data).toEqual({ ignored: true });
  });

  it('accepts product id from object.product string and object.order.product', () => {
    const base = countelleEvent();
    expect(evaluateCreemWebhookEvent({ ...base, object: { ...base.object, product: PRODUCT } } as never, PRODUCT).kind).toBe('apply');
    expect(
      evaluateCreemWebhookEvent({ ...base, object: { ...base.object, product: null, order: { id: 'o', product: PRODUCT } } } as never, PRODUCT).kind,
    ).toBe('apply');
    expect(evaluateCreemWebhookEvent(base as never, '').kind).toBe('ignore');
  });

  it('CREEM_MODE resolves to live by default and rejects unknown modes', () => {
    expect(resolveCreemMode(undefined)).toBe('live');
    expect(resolveCreemMode('live')).toBe('live');
    expect(resolveCreemMode('TEST')).toBe('test');
    expect(resolveCreemMode('mock')).toBeNull();
  });
});
