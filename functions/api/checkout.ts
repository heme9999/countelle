import { jsonResponse, type PagesHandler } from '../_shared/types';

/**
 * POST /api/checkout
 * Headers: required `X-Edit-Token`.
 * Body: `{ slug: string, email?: string }`
 *
 * - Verifies capsule exists and `X-Edit-Token` matches `edit_token_hash`.
 * - Rejects already-paid capsules with 409 `{ error: "Capsule is already unlocked", code: "already_paid" }`.
 * - Fails closed with 503 if CREEM_API_KEY or CREEM_PRODUCT_ID is unset (no mock mode in prod).
 * - Calls Creem `POST /v1/checkouts` with:
 *     metadata: { app: "countelle", capsule_slug: slug }
 *     success_url: "https://countelle.com/c/${slug}/manage?paid=1"
 * - Returns 200 `{ checkoutUrl, slug }`.
 */
export const onRequestPost: PagesHandler = async (_context) => {
  // TODO(Phase 2): implement POST /api/checkout (see docs/capsule-plan.md §3.4)
  return jsonResponse({ error: 'Not implemented' }, 501);
};
