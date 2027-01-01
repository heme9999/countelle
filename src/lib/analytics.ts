/**
 * Funnel events for Microsoft Clarity (already loaded and disclosed on every public page by BaseLayout; never on /c/*,
 * which does not use BaseLayout and whose CSP blocks clarity.ms). No GA4, no new cookies, no network calls here.
 *
 * Privacy invariant: only allowlisted event names and allowlisted enum tag values ever reach Clarity. Names, notes,
 * slugs, emails, passcodes or any free text are impossible to send: anything outside the allowlist is dropped.
 * Silently does nothing when Clarity is blocked, not loaded (dev / tests), or throws.
 */

export const FUNNEL_EVENTS = [
  'quiz_started',
  'quiz_completed',
  'quiz_to_capsule_click',
  'capsule_autofill',
  'capsule_preview_opened',
  'capsule_created_free',
  'capsule_checkout_clicked',
  'capsule_draft_resumed',
  'capsule_network_error',
  'card_preview_tap',
] as const;
export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];

const STYLE_VALUES = ['sweet', 'funny', 'long-distance', 'coupons'] as const;
export const FUNNEL_TAGS = {
  quiz_result: STYLE_VALUES,
  preset: STYLE_VALUES,
  tier: ['3', '7', '14'],
  locale: ['en', 'fr', 'es'],
} as const;
export type FunnelTagKey = keyof typeof FUNNEL_TAGS;
export type FunnelTags = { [K in FunnelTagKey]?: (typeof FUNNEL_TAGS)[K][number] };

type ClarityFn = (command: 'event' | 'set', key: string, value?: string) => void;

/** Returns true when the event was handed to Clarity. `target` is injectable for tests (defaults to window). */
export function trackFunnel(event: FunnelEvent, tags: FunnelTags = {}, target: unknown = typeof window === 'undefined' ? undefined : window): boolean {
  if (!(FUNNEL_EVENTS as readonly string[]).includes(event)) return false;
  const clarity = (target as { clarity?: unknown } | undefined)?.clarity;
  if (typeof clarity !== 'function') return false;
  try {
    for (const [key, value] of Object.entries(tags)) {
      const allowed = (FUNNEL_TAGS as Record<string, readonly string[]>)[key];
      if (allowed && typeof value === 'string' && allowed.includes(value)) (clarity as ClarityFn)('set', key, value);
    }
    (clarity as ClarityFn)('event', event);
    return true;
  } catch {
    return false;
  }
}
