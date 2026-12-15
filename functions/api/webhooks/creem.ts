import { jsonResponse, type PagesHandler } from '../../_shared/types';

/**
 * POST /api/webhooks/creem
 *
 * - Verifies `creem-signature` HMAC-SHA256 hex over raw body with `CREEM_WEBHOOK_SECRET` (401 if invalid).
 * - Enforces strict multi-app isolation:
 *     checks `eventType === "checkout.completed"`, `product_id === env.CREEM_PRODUCT_ID`,
 *     and `object.metadata.app === "countelle"`.
 *     Any other event (including SheetPerch events on the same Creem account) MUST return
 *     HTTP 200 `{"ignored":true}` — NEVER 4xx/5xx.
 * - Executes atomic idempotent update:
 *     `UPDATE capsules SET is_paid = 1, creem_order_id = ?, owner_email = ?, updated_at = ? WHERE slug = ?`
 * - If `RESEND_API_KEY` is configured and `owner_email` is present, sends confirmation email asynchronously
 *   via `context.waitUntil(...)`; otherwise skips silently.
 */
export const onRequestPost: PagesHandler = async (_context) => {
  // TODO(Phase 2): implement POST /api/webhooks/creem (see docs/capsule-plan.md §3.5)
  return jsonResponse({ error: 'Not implemented' }, 501);
};
