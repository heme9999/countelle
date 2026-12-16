import { capsuleHtmlResponse, type PagesHandler } from '../../_shared/types';
import { loadCapsule, localeFromAcceptLanguage, normalizeLocale } from '../../_shared/capsule';
import { renderMissingPage, renderRecipientPage } from '../../_shared/capsulePage';

type SlugParams = { slug: string };

/**
 * GET /c/:slug — recipient view, in the capsule's language (D1 `locale`; 404 page follows Accept-Language).
 * Always `X-Robots-Tag: noindex, nofollow` + robots meta, never ad scripts, never in sitemap.
 * Content is fetched client-side from /api/capsules/:slug (locked days stripped server-side).
 */
export const onRequestGet: PagesHandler<SlugParams> = async ({ env, params, request }) => {
  const row = await loadCapsule(env.DB, params.slug).catch(() => null);
  if (!row) return capsuleHtmlResponse(renderMissingPage(localeFromAcceptLanguage(request.headers.get('Accept-Language'))), 404);
  return capsuleHtmlResponse(renderRecipientPage(row.slug, normalizeLocale(row.locale)));
};
