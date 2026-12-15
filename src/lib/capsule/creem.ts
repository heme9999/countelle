/**
 * Creem checkout & webhook helpers for Countelle Love Notes Capsule.
 *
 * Pattern reused from sheetperch-monorepo (apps/edge-worker/src/creem.ts, webhook.ts, http.ts)
 * with strict Countelle-only product_id + metadata.app isolation.
 * NEVER reuse sheetperch product IDs.
 */

export type CreemMode = 'test' | 'live';

export const CREEM_API_BASE: Record<CreemMode, string> = {
  test: 'https://test-api.creem.io',
  live: 'https://api.creem.io',
};

export interface CreemCheckoutParams {
  apiKey: string;
  mode: CreemMode;
  productId: string;
  slug: string;
  successUrl: string;
  customerEmail?: string;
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
export function resolveCreemMode(_raw: string | undefined): CreemMode | null {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: resolveCreemMode');
}

/**
 * Calls Creem `POST /v1/checkouts` with `x-api-key` and metadata `{ app: "countelle", capsule_slug: slug }`.
 * Returns `{ ok: true, checkoutUrl }` or structured failure (503 if unconfigured, 502 if Creem fails).
 */
export async function createCreemCheckout(
  _params: CreemCheckoutParams,
  _fetchImpl?: typeof fetch,
): Promise<CreemCheckoutResult | CreemCheckoutFailure> {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: createCreemCheckout');
}

/** Verifies the `creem-signature` header against raw request body using HMAC-SHA256 hex. */
export async function verifyCreemWebhookSignature(
  _rawBody: string,
  _signatureHeader: string | null,
  _secret: string | undefined,
): Promise<boolean> {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: verifyCreemWebhookSignature');
}

/**
 * Evaluates a verified Creem webhook payload for Countelle isolation:
 * - eventType must be `checkout.completed`
 * - product id (`object.product.id` | `object.product` | `object.order.product`) must match `expectedProductId`
 * - `object.metadata.app` must strictly equal `"countelle"`
 * - `object.metadata.capsule_slug` must be a valid slug string
 * Non-matching events return `{ kind: "ignore", reason }` so the endpoint always answers HTTP 200 `{"ignored":true}`.
 */
export function evaluateCreemWebhookEvent(
  _event: CreemWebhookEvent,
  _expectedProductId: string,
): CreemWebhookDecision {
  // TODO(Phase 2): implement
  throw new Error('Not implemented: evaluateCreemWebhookEvent');
}
