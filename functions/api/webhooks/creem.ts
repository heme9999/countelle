import { jsonResponse, type CapsuleEnv, type PagesHandler } from '../../_shared/types';
import { capsuleUrls } from '../../_shared/capsule';
import {
  evaluateCreemWebhookEvent,
  verifyCreemWebhookSignature,
  type CreemWebhookEvent,
} from '../../../src/lib/capsule/creem';
import { escapeHtml } from '../../../src/lib/capsule/escaping';

async function sendConfirmationEmail(env: CapsuleEnv, to: string, slug: string): Promise<void> {
  const apiKey = env.RESEND_API_KEY?.trim();
  if (!apiKey) return;
  const { manageUrl, shareUrl } = capsuleUrls(env, slug);
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Countelle <contact@countelle.com>',
        to: [to],
        subject: 'Your Valentine Love Notes Capsule is unlocked',
        html: `<p>Thank you! Your Love Notes Capsule is fully unlocked.</p><p>Manage it: <a href="${escapeHtml(manageUrl)}">${escapeHtml(manageUrl)}</a><br>Share it: <a href="${escapeHtml(shareUrl)}">${escapeHtml(shareUrl)}</a></p><p>You will still need your three-word passcode to edit on a new device. Countelle never stores it in readable form, so keep it safe.</p>`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    // best effort only
  }
}

/**
 * POST /api/webhooks/creem
 *
 * 1. Raw body + `creem-signature` HMAC-SHA256 (hex) with CREEM_WEBHOOK_SECRET (503 if unset, 401 if invalid).
 * 2. Strict multi-app isolation: eventType === "checkout.completed", product === env.CREEM_PRODUCT_ID,
 *    metadata.app === "countelle", valid metadata.capsule_slug. Anything else (e.g. SheetPerch events
 *    on the same Creem account) -> HTTP 200 {"ignored":true}, DB untouched.
 * 3. Atomic idempotent update:
 *      UPDATE capsules SET is_paid = 1, creem_order_id = ?, owner_email = ?, updated_at = ?
 *      WHERE slug = ? AND is_paid = 0
 *    Re-delivered events change nothing (first order id / email preserved) and still answer 200.
 * 4. Optional confirmation email via Resend (waitUntil) when RESEND_API_KEY is set; skipped silently otherwise.
 */
export const onRequestPost: PagesHandler = async (context) => {
  const { request, env } = context;
  const rawBody = await request.text();
  const secret = env.CREEM_WEBHOOK_SECRET?.trim();
  if (!secret) return jsonResponse({ error: 'Webhook not configured' }, 503);
  const valid = await verifyCreemWebhookSignature(rawBody, request.headers.get('creem-signature'), secret);
  if (!valid) return jsonResponse({ error: 'Invalid webhook signature' }, 401);

  let event: CreemWebhookEvent;
  try {
    event = JSON.parse(rawBody) as CreemWebhookEvent;
  } catch {
    return jsonResponse({ error: 'Invalid JSON' }, 400);
  }
  if (!event || typeof event !== 'object' || Array.isArray(event)) {
    return jsonResponse({ ignored: true });
  }

  const productId = env.CREEM_PRODUCT_ID?.trim();
  if (!productId) {
    // Cannot match the product yet; still never fail other apps' events on a shared Creem account.
    if (event.object?.metadata?.app !== 'countelle' || event.eventType !== 'checkout.completed') {
      return jsonResponse({ ignored: true });
    }
    return jsonResponse({ error: 'Product not configured' }, 503);
  }

  const decision = evaluateCreemWebhookEvent(event, productId);
  if (decision.kind === 'ignore') return jsonResponse({ ignored: true });

  const result = await env.DB.prepare(
    'UPDATE capsules SET is_paid = 1, creem_order_id = ?, owner_email = ?, updated_at = ? WHERE slug = ? AND is_paid = 0',
  )
    .bind(decision.orderId, decision.ownerEmail, new Date().toISOString(), decision.slug)
    .run();
  const updated = (result.meta?.changes ?? 0) > 0;
  if (updated && decision.ownerEmail && env.RESEND_API_KEY?.trim()) {
    context.waitUntil(sendConfirmationEmail(env, decision.ownerEmail, decision.slug));
  }
  return jsonResponse({ received: true, updated });
};
