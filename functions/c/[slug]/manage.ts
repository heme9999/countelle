import { capsuleHtmlResponse, type PagesHandler } from '../../_shared/types';

type SlugParams = { slug: string };

/**
 * GET /c/:slug/manage
 *
 * Creator management view for a Valentine Love Notes Capsule.
 * - Always emits `X-Robots-Tag: noindex, nofollow` and `<meta name="robots" content="noindex, nofollow">`.
 * - Never loads `adsbygoogle.js` or ad containers.
 * - Reads creator passcode from localStorage or cross-device passcode prompt (`rose-moon-42`).
 * - Handles `?paid=1` post-checkout banner (manage link, passcode copy, screenshot reminder).
 * - Paid users can edit notes/theme, set custom slug, set/clear 4-digit PIN, and print/save
 *   300-DPI keepsake PDF via pure front-end `@media print` A4 cards.
 */
export const onRequestGet: PagesHandler<SlugParams> = async (_context) => {
  // TODO(Phase 2): implement GET /c/:slug/manage HTML shell & client bootstrap (see docs/capsule-plan.md §4.5)
  return capsuleHtmlResponse(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>Manage Capsule | Countelle</title></head><body><main><h1>Manage Love Notes Capsule</h1><p>Implementation pending Phase 2.</p></main></body></html>',
    501,
  );
};
