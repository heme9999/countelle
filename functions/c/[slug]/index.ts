import { capsuleHtmlResponse, type PagesHandler } from '../../_shared/types';

type SlugParams = { slug: string };

/**
 * GET /c/:slug
 *
 * Dynamic recipient view for a Valentine Love Notes Capsule.
 * - Always emits `X-Robots-Tag: noindex, nofollow` and `<meta name="robots" content="noindex, nofollow">`.
 * - Never loads `adsbygoogle.js` or ad containers.
 * - Never included in `/sitemap.xml`.
 * - Renders recipient envelope UI (PIN gate if required, daily unlock by local YYYY-MM-DD,
 *   .ics daily reminder download, 9:16 Canvas PNG share card, sticky CTA -> /valentine-love-notes/).
 */
export const onRequestGet: PagesHandler<SlugParams> = async (_context) => {
  // TODO(Phase 2): implement GET /c/:slug HTML shell & client bootstrap (see docs/capsule-plan.md §4.4)
  return capsuleHtmlResponse(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>Love Notes Capsule | Countelle</title></head><body><main><h1>Love Notes Capsule</h1><p>Implementation pending Phase 2.</p></main></body></html>',
    501,
  );
};
