import { jsonResponse, type PagesHandler } from '../_shared/types';
import {
  badRequest,
  displayPrice,
  editTokenMatches,
  handleError,
  loadCapsule,
  notFound,
  readJsonObject,
  siteOrigin,
} from '../_shared/capsule';
import { createCreemCheckout, resolveCreemMode } from '../../src/lib/capsule/creem';

const EMAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,}$/i;

/**
 * GET /api/checkout -> { price, currency, available }
 * Lets the static generator page show PUBLIC_CAPSULE_PRICE and whether checkout is configured.
 * Never exposes secrets.
 */
export const onRequestGet: PagesHandler = ({ env }) => {
  const available = Boolean(env.CREEM_API_KEY?.trim() && env.CREEM_PRODUCT_ID?.trim() && resolveCreemMode(env.CREEM_MODE));
  return jsonResponse({ price: displayPrice(env.PUBLIC_CAPSULE_PRICE), currency: 'USD', available });
};

/**
 * POST /api/checkout
 * Headers: required `X-Edit-Token`.
 * Body: `{ slug: string, email?: string }`
 *
 * - Verifies capsule exists and `X-Edit-Token` matches `edit_token_hash` (401 missing / 403 wrong / 404).
 * - Already-paid capsules -> 409 already_paid.
 * - Missing CREEM_API_KEY / CREEM_PRODUCT_ID / bad CREEM_MODE -> 503 checkout_unavailable (fail closed, no mock mode).
 * - Creem `POST /v1/checkouts` with metadata { app: "countelle", capsule_slug } and
 *   success_url "https://countelle.com/c/<slug>/manage?paid=1" -> 200 { checkoutUrl, slug }.
 */
export const onRequestPost: PagesHandler = async ({ request, env }) => {
  try {
    const token = request.headers.get('X-Edit-Token');
    if (!token) return jsonResponse({ error: 'Edit passcode required', code: 'missing_edit_token' }, 401);
    const body = await readJsonObject(request);
    if (typeof body.slug !== 'string') throw badRequest('slug is required', 'slug');
    let email: string | undefined;
    if (body.email !== undefined && body.email !== null && body.email !== '') {
      if (typeof body.email !== 'string' || !EMAIL_RE.test(body.email.trim())) {
        throw badRequest('Invalid email address', 'email');
      }
      email = body.email.trim();
    }
    const row = await loadCapsule(env.DB, body.slug);
    if (!row) return notFound();
    if (!(await editTokenMatches(row, token))) {
      return jsonResponse({ error: 'Invalid edit passcode', code: 'invalid_edit_token' }, 403);
    }
    if (row.is_paid === 1) {
      return jsonResponse({ error: 'This capsule is already unlocked.', code: 'already_paid' }, 409);
    }
    const mode = resolveCreemMode(env.CREEM_MODE);
    const apiKey = env.CREEM_API_KEY?.trim();
    const productId = env.CREEM_PRODUCT_ID?.trim();
    if (!mode || !apiKey || !productId) {
      return jsonResponse(
        { error: 'Checkout is temporarily unavailable. Please try again shortly.', code: 'checkout_unavailable' },
        503,
      );
    }
    const result = await createCreemCheckout({
      apiKey,
      mode,
      productId,
      slug: row.slug,
      successUrl: `${siteOrigin(env)}/c/${row.slug}/manage?paid=1`,
      customerEmail: email,
    });
    if (!result.ok) return jsonResponse({ error: result.error, code: result.code }, result.status);
    return jsonResponse({ checkoutUrl: result.checkoutUrl, slug: row.slug });
  } catch (err) {
    return handleError(err);
  }
};
