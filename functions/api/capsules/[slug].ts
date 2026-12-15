import { jsonResponse, type PagesHandler } from '../../_shared/types';

type SlugParams = { slug: string };

/**
 * GET /api/capsules/:slug?tzOffset=<minutes>
 * Headers: optional `X-Edit-Token` (manage mode) or `X-Capsule-Pin` (recipient PIN unlock).
 *
 * - Manage mode (valid X-Edit-Token hash): returns full capsule including all days & metadata.
 * - Recipient mode:
 *   1. If capsule has pin_hash, verify X-Capsule-Pin first (else 401 `{ pinRequired: true }`).
 *   2. Compute recipient local date from validated tzOffset (-720..840).
 *   3. Strip title, message, songUrl, couponText server-side for every day where localDate < unlockDate.
 */
export const onRequestGet: PagesHandler<SlugParams> = async (_context) => {
  // TODO(Phase 2): implement GET /api/capsules/:slug (see docs/capsule-plan.md §3.2)
  return jsonResponse({ error: 'Not implemented' }, 501);
};

/**
 * PATCH /api/capsules/:slug
 * Headers: required `X-Edit-Token`.
 *
 * - Verifies SHA-256(X-Edit-Token) against stored `edit_token_hash` (401/403 on mismatch).
 * - Rejects paid-only fields (non-classic theme, >3 days content unlock, songUrl, couponText,
 *   customSlug, pin) when `is_paid === 0` with HTTP 403 `{ error, code: "payment_required" }`.
 * - For paid capsules, atomically renames `slug` when `customSlug` is provided (409 on conflict).
 */
export const onRequestPatch: PagesHandler<SlugParams> = async (_context) => {
  // TODO(Phase 2): implement PATCH /api/capsules/:slug (see docs/capsule-plan.md §3.3)
  return jsonResponse({ error: 'Not implemented' }, 501);
};
