import type { APIRoute } from 'astro';
import { SITE_ORIGIN, SITEMAP_PATHS } from '../lib/i18n';

export const GET: APIRoute = () => {
  const urls = SITEMAP_PATHS.map(
    (path) => `  <url>\n    <loc>${SITE_ORIGIN}${path}</loc>\n  </url>`,
  ).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
