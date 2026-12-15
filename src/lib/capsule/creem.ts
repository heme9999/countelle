/**
 * Creem checkout & webhook helpers for Countelle Love Notes Capsule.
 *
 * Request format and HMAC verification structure follow sheetperch-monorepo
 * (apps/edge-worker/src/creem.ts, webhook.ts, http.ts). Countelle has its own
 * product (env.CREEM_PRODUCT_ID) and strict metadata.app isolation.
 * NEVER reuse sheetperch product IDs.
 */
import { isValidSlugParam } from './escaping';
import { verifyHmacSha256Hex } from './hashing';

export type CreemMode = 'test' | 'live';

export const CREEM_API_BASE: Record<CreemMode, string> = {
  test: 'https://test-api.creem.io',
  live: 'https://api.creem.io',
};

export const COUNTELLE_APP_ID = 'countelle';
const CREEM_TIMEOUT_MS = 10_000;

export interface CreemCheckoutParams {
  apiKey: string;
  mode: CreemMode;
  productId: string;
  slug: string;
  successUrl: string;
  customerEmail?: string;
  requestId?: string;
}

export interface CreemCheckoutResult {
  ok: true;
  checkoutUrl: string;
}

export interface CreemCheckoutFailure {
  ok: false;
  status: number;
  code: 'checkout_unavailable' | 'checkout_failed';
  error: string;
}

export interface CreemWebhookEvent {
  id?: string;
  eventType?: string;
  created_at?: number;
  object?: {
    id?: string;
    metadata?: Record<string, unknown> | null;
    product?: { id?: string } | string | null;
    order?: { id?: string; amount?: number; amount_paid?: number; product?: string } | null;
    customer?: { id?: string; email?: string } | string | null;
  };
}

export type CreemWebhookDecision =
  | {
      kind: 'apply';
      eventId: string;
      slug: string;
      orderId: string;
      ownerEmail: string | null;
    }
  | {
      kind: 'ignore';
      reason: 'event_type' | 'wrong_product' | 'wrong_app' | 'missing_slug';
    };

/** Resolves CREEM_MODE ("test" | "live"), defaulting to "live" when unset and failing on unknown values. */
export function resolveCreemMode(raw: string | undefined): CreemMode | null {
  const v = (raw ?? '').trim().toLowerCase();
  if (v === '' || v === 'live') return 'live';
  if (v === 'test') return 'test';
  return null;
}

const UNAVAILABLE: CreemCheckoutFailure = {
  ok: false,
  status: 503,
  code: 'checkout_unavailable',
  error: 'Checkout is temporarily unavailable. Please try again shortly.',
};
const FAILED: CreemCheckoutFailure = {
  ok: false,
  status: 502,
  code: 'checkout_failed',
  error: 'Checkout service error.',
};

function isHttpsUrl(v: unknown): v is string {
  if (typeof v !== 'string') return false;
  try {
    return new URL(v).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Builds the exact Creem `POST /v1/checkouts` JSON body (exported for tests). */
export function buildCheckoutBody(params: CreemCheckoutParams): Record<string, unknown> {
  const body: Record<string, unknown> = {
    product_id: params.productId,
    request_id: params.requestId ?? `cnt_${params.slug}_${crypto.randomUUID()}`,
    success_url: params.successUrl,
    metadata: { app: COUNTELLE_APP_ID, capsule_slug: params.slug },
  };
  if (params.customerEmail) body.customer = { email: params.customerEmail };
  return body;
}

/**
 * Calls Creem `POST /v1/checkouts` with `x-api-key` and metadata `{ app: "countelle", capsule_slug: slug }`.
 * Returns `{ ok: true, checkoutUrl }` or structured failure (503 if unconfigured, 502 if Creem fails).
 */
export async function createCreemCheckout(
  params: CreemCheckoutParams,
  fetchImpl: typeof fetch = fetch,
): Promise<CreemCheckoutResult | CreemCheckoutFailure> {
  if (!params.apiKey?.trim() || !params.productId?.trim()) return UNAVAILABLE;
  let res: Response;
  try {
    res = await fetchImpl(`${CREEM_API_BASE[params.mode]}/v1/checkouts`, {
      method: 'POST',
      headers: {
        'x-api-key': params.apiKey.trim(),
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(buildCheckoutBody(params)),
      signal: AbortSignal.timeout(CREEM_TIMEOUT_MS),
    });
  } catch {
    return FAILED;
  }
  if (!res.ok) return FAILED;
  let data: Record<string, unknown>;
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    return FAILED;
  }
  if (!isHttpsUrl(data?.checkout_url)) return FAILED;
  return { ok: true, checkoutUrl: data.checkout_url };
}

/** Verifies the `creem-signature` header against raw request body using HMAC-SHA256 hex. */
export async function verifyCreemWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string | undefined,
): Promise<boolean> {
  if (!secret || !signatureHeader) return false;
  return verifyHmacSha256Hex(rawBody, signatureHeader, secret);
}

function extractProductId(obj: CreemWebhookEvent['object']): string | undefined {
  if (!obj) return undefined;
  if (typeof obj.product === 'string') return obj.product;
  return obj.product?.id ?? obj.order?.product ?? undefined;
}

const EMAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,}$/i;

/**
 * Evaluates a verified Creem webhook payload for Countelle isolation:
 * - eventType must be `checkout.completed`
 * - product id (`object.product.id` | `object.product` | `object.order.product`) must match `expectedProductId`
 * - `object.metadata.app` must strictly equal `"countelle"`
 * - `object.metadata.capsule_slug` must be a valid slug string
 * Non-matching events return `{ kind: "ignore", reason }` so the endpoint always answers HTTP 200 `{"ignored":true}`.
 */
export function evaluateCreemWebhookEvent(
  event: CreemWebhookEvent,
  expectedProductId: string,
): CreemWebhookDecision {
  if (!event || typeof event !== 'object' || event.eventType !== 'checkout.completed') {
    return { kind: 'ignore', reason: 'event_type' };
  }
  const obj = event.object;
  const productId = extractProductId(obj);
  if (!expectedProductId || typeof productId !== 'string' || productId !== expectedProductId) {
    return { kind: 'ignore', reason: 'wrong_product' };
  }
  const metadata = obj?.metadata;
  if (!metadata || typeof metadata !== 'object' || metadata.app !== COUNTELLE_APP_ID) {
    return { kind: 'ignore', reason: 'wrong_app' };
  }
  const slug = metadata.capsule_slug;
  if (!isValidSlugParam(slug)) return { kind: 'ignore', reason: 'missing_slug' };

  const orderIdRaw = obj?.order?.id ?? obj?.id ?? event.id;
  const orderId = typeof orderIdRaw === 'string' && orderIdRaw ? orderIdRaw.slice(0, 128) : 'creem_order';
  const customer = obj?.customer;
  const emailRaw = customer && typeof customer === 'object' ? customer.email : undefined;
  const ownerEmail = typeof emailRaw === 'string' && EMAIL_RE.test(emailRaw.trim()) ? emailRaw.trim() : null;
  return {
    kind: 'apply',
    eventId: typeof event.id === 'string' ? event.id : '',
    slug,
    orderId,
    ownerEmail,
  };
}
