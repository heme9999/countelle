import { capsuleHtmlResponse, type PagesHandler } from '../../_shared/types';
import { loadCapsule, localeFromAcceptLanguage, normalizeLocale } from '../../_shared/capsule';
import { renderManagePage, renderMissingPage } from '../../_shared/capsulePage';

type SlugParams = { slug: string };

/**
 * GET /c/:slug/manage — creator view, in the capsule's language (localStorage passcode or cross-device passcode prompt,
 * ?paid=1 banner, editor, custom slug, PIN, @media print keepsake).
 * Always `X-Robots-Tag: noindex, nofollow` + robots meta, never ad scripts, never in sitemap.
 */
export const onRequestGet: PagesHandler<SlugParams> = async ({ env, params, request }) => {
  const row = await loadCapsule(env.DB, params.slug).catch(() => null);
  if (!row) return capsuleHtmlResponse(renderMissingPage(localeFromAcceptLanguage(request.headers.get('Accept-Language'))), 404);
  return capsuleHtmlResponse(renderManagePage(row.slug, normalizeLocale(row.locale)));
};
