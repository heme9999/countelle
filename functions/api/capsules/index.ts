import { jsonResponse, type PagesHandler } from '../../_shared/types';

/**
 * POST /api/capsules
 *
 * Creates a new Love Notes Capsule (3-, 7-, or 14-day aligned to Valentine's Day 2027).
 * - Validates senderName, recipientName, duration (3|7|14), theme, and days (<= 500 chars/note).
 * - Enforces per-IP-hash rate limit via `idx_capsules_ip_created`.
 * - Enforces free-tier fields on creation (is_paid = 0; paid features unlocked after Creem webhook).
 * - Generates unique short slug + plaintext three-word passcode (returned ONCE; DB stores SHA-256).
 * - Sets expires_at = "2027-05-15T00:00:00Z".
 *
 * Returns 201 `{ slug, editToken, manageUrl, shareUrl, duration, startDate, expiresAt, isPaid }`.
 */
export const onRequestPost: PagesHandler = async (_context) => {
  // TODO(Phase 2): implement POST /api/capsules (see docs/capsule-plan.md §3.1)
  return jsonResponse({ error: 'Not implemented' }, 501);
};
