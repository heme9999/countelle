/**
 * Per-route last content modification dates (YYYY-MM-DD) for /sitemap.xml.
 * Stored explicitly rather than read from `git log` at build time so shallow
 * clones on Cloudflare Pages preserve accurate per-page timestamps.
 * Update a route's date here whenever its main content changes meaningfully.
 * Never derive these from the build date: the daily countdown rebuild must not move lastmod (it would make every
 * page look "changed" to crawlers and to the weekly IndexNow job, scripts/indexnow-submit.mjs).
 */
export const SITEMAP_LASTMOD: Record<string, string> = {
  '/': '2027-01-05',
  '/2027-bank-mail-stock-market-holidays/': '2026-12-09',
  '/fixed-vs-floating-holidays-explained/': '2026-12-09',
  '/us-federal-vs-state-holidays/': '2026-12-09',
  '/guides/': '2026-12-16',
  '/holidays-2027/': '2026-12-08',
  '/federal-holidays-2027/': '2026-12-08',
  '/us-long-weekends-2027/': '2026-12-08',
  '/holidays-2028/': '2026-12-06',
  '/about/': '2026-12-25',
  '/contact/': '2026-12-26',
  '/privacy/': '2026-12-25',
  '/terms/': '2026-12-15',
  '/disclaimer/': '2026-12-09',
  '/authors/': '2026-12-15',
  '/methodology/': '2026-12-07',
  '/faq/': '2026-12-09',
  '/valentines-day/': '2026-12-16',
  '/valentine-love-notes/': '2027-01-05',
  '/14-days-of-love-notes/': '2026-12-16',
  '/christmas/': '2026-12-16',
  '/christmas-tree/': '2026-12-31',
  '/new-years-day/': '2026-12-08',
  '/easter/': '2026-12-08',
  '/mothers-day/': '2026-12-08',
  '/thanksgiving/': '2026-12-08',
  '/martin-luther-king-jr-day/': '2026-12-08',
  '/presidents-day/': '2026-12-08',
  '/st-patricks-day/': '2026-12-06',
  '/memorial-day/': '2026-12-08',
  '/juneteenth/': '2026-12-25',
  '/independence-day/': '2026-12-08',
  '/labor-day/': '2026-12-08',
  '/halloween/': '2026-12-06',
  '/fathers-day/': '2026-12-25',
  '/columbus-day/': '2026-12-08',
  '/veterans-day/': '2026-12-08',
  '/new-years-eve/': '2026-12-16',
  '/federal-holidays-observed-rules/': '2026-12-06',
  '/how-holiday-countdowns-work/': '2026-12-06',
  '/are-banks-open-on-federal-holidays/': '2026-12-06',
  '/is-mail-delivered-on-federal-holidays/': '2026-12-06',
  '/fr/': '2027-01-05',
  '/fr/saint-valentin/': '2026-12-16',
  '/fr/noel/': '2026-12-16',
  '/fr/jour-de-lan/': '2026-12-06',
  '/fr/jours-feries-2027/': '2026-12-08',
  '/fr/ponts-2027/': '2026-12-08',
  '/es/': '2027-01-05',
  '/es/dia-de-san-valentin/': '2026-12-16',
  '/es/navidad/': '2026-12-16',
  '/es/ano-nuevo/': '2026-12-06',
  '/es/dias-festivos-2027/': '2026-12-07',
  '/es/puentes-2027/': '2026-12-07',
  '/fr/confidentialite/': '2027-01-05',
  '/es/privacidad/': '2027-01-05',
  '/fr/sapin-de-noel-texte/': '2026-12-31',
  '/fr/capsule-mots-doux-saint-valentin/': '2027-01-05',
  '/fr/14-jours-de-mots-doux/': '2026-12-16',
  '/es/arbol-de-navidad-texto/': '2026-12-31',
  '/es/capsula-mensajes-san-valentin/': '2027-01-05',
  '/es/14-dias-de-mensajes-de-amor/': '2026-12-16',
  '/new-year-card/': '2027-01-05',
  '/fr/carte-de-voeux-2027/': '2027-01-05',
  '/es/tarjeta-ano-nuevo-2027/': '2027-01-05',
  '/couples-quiz/': '2027-01-05',
  '/fr/quiz-couple-saint-valentin/': '2027-01-05',
  '/es/test-pareja-san-valentin/': '2027-01-05',
};

/**
 * A sitemap page's last-modified date (YYYY-MM-DD). Pages use this for JSON-LD `dateModified` (and any visible
 * "Last updated" line) so it can never drift from <lastmod>; scripts/validate-site.mjs enforces the match.
 */
export function lastmodFor(path: string): string {
  const date = SITEMAP_LASTMOD[path];
  if (!date) throw new Error(`No SITEMAP_LASTMOD entry for ${path}`);
  return date;
}

/** lastmodFor(path) formatted for visible English copy, e.g. "December 25, 2026". */
export function lastmodTextEn(path: string): string {
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${lastmodFor(path)}T12:00:00Z`),
  );
}
