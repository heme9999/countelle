import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { build as esbuild } from 'esbuild';

/** Imports a src/ TypeScript module (extensionless relative imports) by bundling it to a temp ESM file. */
async function loadTs(path) {
  const dir = mkdtempSync(join(tmpdir(), 'countelle-validate-'));
  const out = join(dir, 'mod.mjs');
  try {
    await esbuild({ entryPoints: [resolve(path)], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent' });
    return await import(pathToFileURL(out).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const distRoot = resolve('dist');
const routesConfig = JSON.parse(readFileSync(resolve('src/data/routes.json'), 'utf8'));

const SITE_ORIGIN = routesConfig.siteOrigin;
const EXPECTED_SITEMAP_PATHS = routesConfig.sitemapPaths;
const TRILINGUAL_GROUPS = Object.values(routesConfig.trilingualRoutes);
const HOME_PAGES = Object.values(routesConfig.trilingualRoutes.home);
const EN_ONLY_ROUTES = Object.values(routesConfig.enOnlyRoutes);
const SINGLE_LOCALE_ROUTES = Object.values(routesConfig.singleLocaleRoutes);
const LOCALIZED_PRIVACY_PATHS = [
  routesConfig.singleLocaleRoutes.frPrivacy.path,
  routesConfig.singleLocaleRoutes.esPrivacy.path,
];
const SINGLE_LOCALE_PATHS = SINGLE_LOCALE_ROUTES.map((r) => r.path).filter(
  (path) => !LOCALIZED_PRIVACY_PATHS.includes(path),
);
const HOLIDAYS_2027_ROUTE = routesConfig.enOnlyRoutes.holidays2027;
const ABOUT_ROUTE = routesConfig.enOnlyRoutes.about;
const CONTACT_ROUTE = routesConfig.enOnlyRoutes.contact;
const PRIVACY_ROUTE = routesConfig.enOnlyRoutes.privacy;
const TERMS_ROUTE = routesConfig.enOnlyRoutes.terms;
const DISCLAIMER_ROUTE = routesConfig.enOnlyRoutes.disclaimer;
const FEDERAL_OBSERVED_ROUTE = routesConfig.enOnlyRoutes.federalObserved;
const HOW_COUNTDOWNS_WORK_ROUTE = routesConfig.enOnlyRoutes.howCountdownsWork;
const TRUST_PAGES = [
  routesConfig.enOnlyRoutes.authors,
  routesConfig.enOnlyRoutes.methodology,
  routesConfig.enOnlyRoutes.faq,
];
const INFO_PAGES = [
  ABOUT_ROUTE,
  CONTACT_ROUTE,
  PRIVACY_ROUTE,
  TERMS_ROUTE,
  DISCLAIMER_ROUTE,
  ...TRUST_PAGES,
  ...LOCALIZED_PRIVACY_PATHS,
];
const GUIDE_PAGES = [
  FEDERAL_OBSERVED_ROUTE,
  HOW_COUNTDOWNS_WORK_ROUTE,
  routesConfig.enOnlyRoutes.federalHolidays2027,
  routesConfig.enOnlyRoutes.usLongWeekends2027,
  routesConfig.enOnlyRoutes.holidays2028,
  routesConfig.enOnlyRoutes.banksOpen,
  routesConfig.enOnlyRoutes.mailDelivery,
  routesConfig.enOnlyRoutes.closures2027,
  routesConfig.enOnlyRoutes.fixedVsFloating,
  routesConfig.enOnlyRoutes.federalVsState,
  ...SINGLE_LOCALE_PATHS,
];
const COUNTDOWN_PAGES = [
  ...Object.values(routesConfig.trilingualRoutes.valentines),
  ...Object.values(routesConfig.trilingualRoutes.christmas),
  ...Object.values(routesConfig.trilingualRoutes.newYear),
  routesConfig.enOnlyRoutes.easter,
  routesConfig.enOnlyRoutes.mothersDay,
  routesConfig.enOnlyRoutes.thanksgiving,
  routesConfig.enOnlyRoutes.mlkDay,
  routesConfig.enOnlyRoutes.presidentsDay,
  routesConfig.enOnlyRoutes.stPatricksDay,
  routesConfig.enOnlyRoutes.memorialDay,
  routesConfig.enOnlyRoutes.juneteenth,
  routesConfig.enOnlyRoutes.independenceDay,
  routesConfig.enOnlyRoutes.laborDay,
  routesConfig.enOnlyRoutes.halloween,
  routesConfig.enOnlyRoutes.fathersDay,
  routesConfig.enOnlyRoutes.columbusDay,
  routesConfig.enOnlyRoutes.veteransDay,
  routesConfig.enOnlyRoutes.newYearsEve,
];
// Text Christmas tree generator (2026-12-16): front-end tool in EN / FR / ES; state lives only in the ?tree= link.
const CHRISTMAS_TREE_ROUTES = routesConfig.trilingualRoutes.christmasTree;
const CHRISTMAS_TREE_ROUTE = CHRISTMAS_TREE_ROUTES.en;
// 2027 New Year Wish Card Maker (2026-12-26): front-end tool in EN / FR / ES; state lives only in the ?card= link.
const NEW_YEAR_CARD_ROUTES = routesConfig.trilingualRoutes.newYearCard;
// Valentine's Couples Quiz (2027-01-05): front-end quiz in EN / FR / ES; answers stay in memory only.
const COUPLES_QUIZ_ROUTES = routesConfig.trilingualRoutes.couplesQuiz;
const APP_PAGES = [
  ...COUNTDOWN_PAGES,
  HOLIDAYS_2027_ROUTE,
  ...Object.values(CHRISTMAS_TREE_ROUTES),
  ...Object.values(NEW_YEAR_CARD_ROUTES),
  ...Object.values(COUPLES_QUIZ_ROUTES),
];
// Love Notes Capsule pages (2026-12-15): the only routes allowed to use commercial words
// (free vs. paid table, "Date Night Coupons" templates). /c/* capsule pages are dynamic
// Pages Functions, never in the sitemap, and always noindex.
const LOVE_NOTES_ROUTES = routesConfig.trilingualRoutes.valentineLoveNotes;
const LOVE_NOTES_LIBRARY_ROUTES = routesConfig.trilingualRoutes.loveNotesLibrary;
const COMMERCIAL_EXEMPT_PAGES = [...Object.values(LOVE_NOTES_ROUTES), ...Object.values(LOVE_NOTES_LIBRARY_ROUTES)];
const CHRISTMAS_PAGES = Object.values(routesConfig.trilingualRoutes.christmas);
const PRE_RENDERED_TIMER_PAGES = [...HOME_PAGES, ...COUNTDOWN_PAGES, HOLIDAYS_2027_ROUTE];

const CHRISTMAS_SOURCE_FILES = [
  'src/pages/christmas/index.astro',
  'src/pages/fr/noel/index.astro',
  'src/pages/es/navidad/index.astro',
];
const COUNTDOWN_SOURCE_FILES = [
  'src/pages/valentines-day/index.astro',
  'src/pages/fr/saint-valentin/index.astro',
  'src/pages/es/dia-de-san-valentin/index.astro',
  ...CHRISTMAS_SOURCE_FILES,
];
const COMMERCIAL_WORD_RE =
  /\b(buy|shop|shopping|deal|deals|discount|coupon|coupons|sale|sales|promo|gift|gifts|store|stores|retail|purchase|cheap|price|prices|sell|achats?|acheter|cadeaux?|soldes?|magasins?|tiendas?|comprar|regalos?|ofertas?|descuentos?)\b/i;

const failures = [];

function routeToFile(route) {
  return route === '/' ? join(distRoot, 'index.html') : join(distRoot, route, 'index.html');
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function getRouteLocale(route) {
  if (route === '/fr/' || route.startsWith('/fr/')) return 'fr';
  if (route === '/es/' || route.startsWith('/es/')) return 'es';
  return 'en';
}

function assertChristmasBeforeValentines(fragment, locale, label) {
  const christmasHref = routesConfig.trilingualRoutes.christmas[locale];
  const valentinesHref = routesConfig.trilingualRoutes.valentines[locale];
  const xIdx = fragment.indexOf(`href="${christmasHref}"`);
  const vIdx = fragment.indexOf(`href="${valentinesHref}"`);
  if (xIdx === -1 || vIdx === -1 || xIdx >= vIdx) {
    failures.push(`${label}: expected ${christmasHref} before ${valentinesHref} (got ${xIdx} vs ${vIdx})`);
  }
}

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z0-9#]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// 0. Required static public assets in dist/
for (const asset of [
  'favicon-dark.ico',
  'countelle-favicon-dark.svg',
  'apple-touch-icon-dark.png',
  'countelle-logo-hourglass-dark.svg',
  'favicon.ico',
  'favicon.svg',
  'apple-touch-icon.png',
  'logo.png',
  'og/og-default.png',
  'og/og-valentines.png',
  'og/og-christmas.png',
]) {
  const fullPath = join(distRoot, asset);
  if (!existsSync(fullPath) || statSync(fullPath).size === 0) {
    failures.push(`Missing or empty required static asset: dist/${asset}`);
  }
}

// 1. Sitemap check (exact URL set from routes.json)
const sitemapLastmodByLoc = new Map();
const sitemapPath = join(distRoot, 'sitemap.xml');
if (!existsSync(sitemapPath)) {
  failures.push('Missing dist/sitemap.xml');
} else {
  const sitemapXml = readFileSync(sitemapPath, 'utf8');
  const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const lastmods = [...sitemapXml.matchAll(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g)].map((m) => m[1]);
  for (const m of sitemapXml.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g)) {
    sitemapLastmodByLoc.set(m[1].trim(), m[2]);
  }
  const expectedLocs = EXPECTED_SITEMAP_PATHS.map((p) => `${SITE_ORIGIN}${p}`);
  if (locs.length !== expectedLocs.length) {
    failures.push(`sitemap.xml must contain exactly ${expectedLocs.length} URLs, found ${locs.length}`);
  }
  if (lastmods.length !== expectedLocs.length) {
    failures.push(`sitemap.xml must contain exactly ${expectedLocs.length} YYYY-MM-DD <lastmod> tags, found ${lastmods.length}`);
  }
  for (const expected of expectedLocs) {
    if (!locs.includes(expected)) {
      failures.push(`sitemap.xml missing expected URL: ${expected}`);
    }
  }
  if (locs.some((loc) => loc.includes('/c/'))) {
    failures.push('sitemap.xml must never include dynamic /c/* capsule URLs');
  }
  if (locs.some((loc) => loc.includes('?') || loc.includes('#'))) {
    failures.push('sitemap.xml must never include query or hash URLs (e.g. ?tree=)');
  }
}

// 2. 404.html check (noindex, nofollow and no canonical/og:url)
const notFoundPath = join(distRoot, '404.html');
if (!existsSync(notFoundPath)) {
  failures.push('Missing dist/404.html');
} else {
  const html404 = readFileSync(notFoundPath, 'utf8');
  if (!/name="robots"\s+content="noindex,\s*nofollow"/i.test(html404)) {
    failures.push('404.html must include noindex, nofollow');
  }
  if (/rel="canonical"/i.test(html404)) {
    failures.push('404.html must not emit <link rel="canonical">');
  }
  if (/property="og:url"/i.test(html404)) {
    failures.push('404.html must not emit <meta property="og:url">');
  }
  const nav404 = html404.match(/<nav class="site-nav"[\s\S]*?<\/nav>/i)?.[0] ?? '';
  const footer404 = html404.match(/<footer[\s\S]*?<\/footer>/i)?.[0] ?? '';
  const inline404 = html404.match(/<div class="inline-links"[\s\S]*?<\/div>/i)?.[0] ?? '';
  assertChristmasBeforeValentines(nav404, 'en', '404.html nav');
  assertChristmasBeforeValentines(footer404, 'en', '404.html footer');
  assertChristmasBeforeValentines(inline404, 'en', '404.html inline-links');
}

// 3. Per-page SEO, social tags, hreflang, structured data, word count, FAQ, and link checks
const titles = new Map();
const h1s = new Map();

for (const route of EXPECTED_SITEMAP_PATHS) {
  const filePath = routeToFile(route);
  if (!existsSync(filePath)) {
    failures.push(`Missing built HTML file for route: ${route}`);
    continue;
  }

  const html = readFileSync(filePath, 'utf8');
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
  const desc = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1]?.trim();
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1]?.trim();
  const h1Matches = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)];

  if (!title) failures.push(`${route}: missing <title>`);
  else {
    const decodedTitle = decodeHtmlEntities(title);
    if (decodedTitle.length > 70) {
      failures.push(`${route}: decoded <title> too long (${decodedTitle.length} > 70): ${decodedTitle}`);
    }
    if (titles.has(decodedTitle)) failures.push(`${route}: duplicate <title> with ${titles.get(decodedTitle)}`);
    titles.set(decodedTitle, route);
  }

  if (!desc) failures.push(`${route}: missing meta description`);
  else if (desc.length > 160) failures.push(`${route}: meta description too long (${desc.length} > 160)`);

  if (canonical !== `${SITE_ORIGIN}${route}`) {
    failures.push(`${route}: expected canonical ${SITE_ORIGIN}${route}, got ${canonical}`);
  }

  // Open Graph & Twitter image tags
  const ogImage = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i)?.[1]?.trim();
  const ogWidth = html.match(/<meta\s+property="og:image:width"\s+content="([^"]+)"/i)?.[1]?.trim();
  const ogHeight = html.match(/<meta\s+property="og:image:height"\s+content="([^"]+)"/i)?.[1]?.trim();
  const ogImageAlt = html.match(/<meta\s+property="og:image:alt"\s+content="([^"]+)"/i)?.[1]?.trim();
  const twitterCard = html.match(/<meta\s+name="twitter:card"\s+content="([^"]+)"/i)?.[1]?.trim();
  const twitterImage = html.match(/<meta\s+name="twitter:image"\s+content="([^"]+)"/i)?.[1]?.trim();

  if (!ogImage || !ogImage.startsWith(`${SITE_ORIGIN}/og/`)) {
    failures.push(`${route}: missing or invalid og:image (${ogImage})`);
  }
  if (ogWidth !== '1200' || ogHeight !== '630') {
    failures.push(`${route}: expected og:image dimensions 1200x630, got ${ogWidth}x${ogHeight}`);
  }
  if (!ogImageAlt) {
    failures.push(`${route}: missing or empty og:image:alt`);
  }
  if (twitterCard !== 'summary_large_image') {
    failures.push(`${route}: expected twitter:card="summary_large_image", got ${twitterCard}`);
  }
  if (!twitterImage || twitterImage !== ogImage) {
    failures.push(`${route}: missing or mismatched twitter:image (${twitterImage})`);
  }

  if (h1Matches.length !== 1) {
    failures.push(`${route}: expected 1 <h1>, found ${h1Matches.length}`);
  } else {
    const h1Text = stripTags(h1Matches[0][1]);
    if (h1s.has(h1Text)) failures.push(`${route}: duplicate <h1> with ${h1s.get(h1Text)}`);
    h1s.set(h1Text, route);
  }

  // No AdSense or GA4 (GA4 removed 2026-12-09: it set cookies without EEA consent); no navy-outline hourglass logo on dark site
  if (/googlesyndication|adsbygoogle|gtag\(|googletagmanager|G-NJTSWT2PRR/i.test(html)) {
    failures.push(`${route}: forbidden AdSense or GA4 snippet detected`);
  }
  if (/countelle-logo-hourglass\.svg/i.test(html)) {
    failures.push(`${route}: forbidden navy-outline countelle-logo-hourglass.svg referenced on dark site`);
  }

  // Internal link validation
  for (const m of html.matchAll(/href="(\/[^"#?]*)"/g)) {
    const targetRoute = m[1];
    if (/\.[a-z0-9]+$/i.test(targetRoute)) {
      if (!existsSync(join(distRoot, targetRoute))) {
        failures.push(`${route}: broken asset link ${targetRoute}`);
      }
      continue;
    }
    if (!existsSync(routeToFile(targetRoute))) {
      failures.push(`${route}: broken internal link ${targetRoute}`);
    }
  }

  // hreflang & language switcher checks
  // Pages without a translation still show the EN | FR | ES header switcher (header parity): the current language
  // links to the page itself (aria-current) and every target must be an existing built page.
  function checkUntranslatedSwitcher(route, locale, html) {
    const nav = html.match(/<nav class="lang-switcher"[^>]*>([\s\S]*?)<\/nav>/i)?.[1];
    if (!nav) {
      failures.push(`${route}: page must include the language switcher (header parity)`);
      return;
    }
    const links = [...nav.matchAll(/<a href="([^"]+)" hreflang="([^"]+)"( aria-current="page")?>/g)].map((m) => ({
      href: m[1],
      lang: m[2],
      current: Boolean(m[3]),
    }));
    if (links.map((l) => l.lang).join(',') !== 'en,fr,es') {
      failures.push(`${route}: language switcher must list en, fr, es, got ${JSON.stringify(links)}`);
    }
    const self = links.find((l) => l.lang === locale);
    if (!self || self.href !== route || !self.current) {
      failures.push(`${route}: language switcher must link ${locale} to the page itself with aria-current="page"`);
    }
    for (const l of links) {
      if (!EXPECTED_SITEMAP_PATHS.includes(l.href)) failures.push(`${route}: language switcher links to non-sitemap URL ${l.href}`);
    }
  }
  const headHtml = html.match(/<head>([\s\S]*?)<\/head>/i)?.[1] ?? '';
  const altLinks = [...headHtml.matchAll(/<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"/gi)].map(
    (m) => ({ hreflang: m[1], href: m[2] }),
  );
  const singleLocale = SINGLE_LOCALE_ROUTES.find((r) => r.path === route);
  if (singleLocale) {
    const expectedSelf = `${SITE_ORIGIN}${route}`;
    if (altLinks.length !== 1 || altLinks[0].hreflang !== singleLocale.locale || altLinks[0].href !== expectedSelf) {
      failures.push(
        `${route}: single-locale page must emit exactly one self hreflang="${singleLocale.locale}", got ${JSON.stringify(altLinks)}`,
      );
    }
    checkUntranslatedSwitcher(route, singleLocale.locale, html);
    if (!new RegExp(`<html lang="${singleLocale.locale}`).test(html)) {
      failures.push(`${route}: expected <html lang="${singleLocale.locale}...">`);
    }
  } else if (EN_ONLY_ROUTES.includes(route)) {
    const expectedSelf = `${SITE_ORIGIN}${route}`;
    const hasEn = altLinks.some((a) => a.hreflang === 'en' && a.href === expectedSelf);
    const hasXDefault = altLinks.some((a) => a.hreflang === 'x-default' && a.href === expectedSelf);
    if (altLinks.length !== 2 || !hasEn || !hasXDefault) {
      failures.push(
        `${route}: EN-only page must emit exact en + x-default self hreflang alternates, got ${JSON.stringify(altLinks)}`,
      );
    }
    checkUntranslatedSwitcher(route, 'en', html);
  } else {
    const group = TRILINGUAL_GROUPS.find((g) => Object.values(g).includes(route));
    if (!group) {
      failures.push(`${route}: missing trilingual hreflang group`);
    } else {
      const expectedAlts = [
        ['en', `${SITE_ORIGIN}${group.en}`],
        ['fr', `${SITE_ORIGIN}${group.fr}`],
        ['es', `${SITE_ORIGIN}${group.es}`],
        ['x-default', `${SITE_ORIGIN}${group.en}`],
      ];
      for (const [lang, href] of expectedAlts) {
        if (!altLinks.some((a) => a.hreflang === lang && a.href === href)) {
          failures.push(`${route}: missing hreflang="${lang}" -> ${href}`);
        }
      }
    }
    if (!/class="lang-switcher"/i.test(html)) {
      failures.push(`${route}: trilingual page must include language switcher`);
    }
  }

  // Structured data checks
  const schemas = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map((m) =>
    JSON.parse(m[1]),
  );
  // Every sitemap page's JSON-LD dateModified equals its sitemap <lastmod> (both read SITEMAP_LASTMOD).
  {
    const expectedLastmod = sitemapLastmodByLoc.get(`${SITE_ORIGIN}${route}`);
    const modified = [];
    const walk = (node) => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (!node || typeof node !== 'object') return;
      if (typeof node.dateModified === 'string') modified.push(node.dateModified);
      Object.values(node).forEach(walk);
    };
    schemas.forEach(walk);
    if (!expectedLastmod) {
      failures.push(`${route}: no sitemap <lastmod> to compare JSON-LD dateModified against`);
    } else if (modified.length === 0) {
      failures.push(`${route}: JSON-LD must include dateModified (= sitemap lastmod ${expectedLastmod})`);
    } else {
      for (const d of modified) {
        if (d !== expectedLastmod) failures.push(`${route}: JSON-LD dateModified ${d} != sitemap lastmod ${expectedLastmod}`);
      }
    }
  }
  const expectedLogoUrl = `${SITE_ORIGIN}/logo.png`;
  if (HOME_PAGES.includes(route)) {
    const website = schemas.find((s) => s['@type'] === 'WebSite');
    const org = schemas.find((s) => s['@type'] === 'Organization');
    if (!website || website.publisher?.['@type'] !== 'Organization') {
      failures.push(`${route}: WebSite JSON-LD must include Organization publisher`);
    }
    if (
      !org ||
      org.logo?.url !== expectedLogoUrl ||
      org.logo?.width !== 512 ||
      org.logo?.height !== 512
    ) {
      failures.push(`${route}: missing Organization JSON-LD or invalid 512x512 logo.png reference`);
    }
  } else if (INFO_PAGES.includes(route)) {
    const breadcrumb = schemas.find((s) => s['@type'] === 'BreadcrumbList');
    const items = breadcrumb?.itemListElement;
    if (
      !breadcrumb ||
      !Array.isArray(items) ||
      items.length !== 2 ||
      items[0]?.position !== 1 ||
      items[1]?.position !== 2 ||
      !items[0]?.name ||
      !items[1]?.name ||
      typeof items[0]?.item !== 'string' ||
      !items[0].item.startsWith(`${SITE_ORIGIN}/`) ||
      items[1]?.item !== `${SITE_ORIGIN}${route}`
    ) {
      failures.push(`${route}: missing or invalid BreadcrumbList JSON-LD`);
    }
    if (!html.includes('mailto:contact@countelle.com') || !html.includes('contact@countelle.com')) {
      failures.push(`${route}: info page must include mailto:contact@countelle.com`);
    }
  } else if (GUIDE_PAGES.includes(route)) {
    const article = schemas.find((s) => s['@type'] === 'Article');
    if (
      !article ||
      article.publisher?.['@type'] !== 'Organization' ||
      article.publisher?.logo?.url !== expectedLogoUrl
    ) {
      failures.push(`${route}: guide page must include Article JSON-LD with Organization publisher`);
    }
    const breadcrumb = schemas.find((s) => s['@type'] === 'BreadcrumbList');
    const items = breadcrumb?.itemListElement;
    if (
      !breadcrumb ||
      !Array.isArray(items) ||
      items.length !== 2 ||
      items[0]?.position !== 1 ||
      items[1]?.position !== 2 ||
      items[1]?.item !== `${SITE_ORIGIN}${route}`
    ) {
      failures.push(`${route}: missing or invalid BreadcrumbList JSON-LD`);
    }
    const faqSchema = schemas.find((s) => s['@type'] === 'FAQPage');
    const detailsCount = [...html.matchAll(/<details\b/gi)].length;
    if (!faqSchema || !Array.isArray(faqSchema.mainEntity) || faqSchema.mainEntity.length !== detailsCount) {
      failures.push(`${route}: FAQPage JSON-LD mismatch on guide page`);
    }
  } else if (APP_PAGES.includes(route)) {
    const webApp = schemas.find((s) => s['@type'] === 'WebApplication');
    if (
      !webApp ||
      webApp.publisher?.['@type'] !== 'Organization' ||
      webApp.publisher?.logo?.url !== expectedLogoUrl
    ) {
      failures.push(`${route}: WebApplication JSON-LD must include Organization publisher with logo.png`);
    }

    const breadcrumb = schemas.find((s) => s['@type'] === 'BreadcrumbList');
    const items = breadcrumb?.itemListElement;
    if (
      !breadcrumb ||
      !Array.isArray(items) ||
      items.length !== 2 ||
      items[0]?.position !== 1 ||
      items[1]?.position !== 2 ||
      !items[0]?.name ||
      !items[1]?.name ||
      typeof items[0]?.item !== 'string' ||
      !items[0].item.startsWith(`${SITE_ORIGIN}/`) ||
      items[1]?.item !== `${SITE_ORIGIN}${route}`
    ) {
      failures.push(`${route}: missing or invalid BreadcrumbList JSON-LD`);
    }

    const faqSchema = schemas.find((s) => s['@type'] === 'FAQPage');
    const detailsCount = [...html.matchAll(/<details\b/gi)].length;
    if (!faqSchema) {
      failures.push(`${route}: missing FAQPage JSON-LD`);
    } else if (!Array.isArray(faqSchema.mainEntity) || faqSchema.mainEntity.length !== detailsCount) {
      failures.push(
        `${route}: FAQPage JSON-LD count (${faqSchema.mainEntity?.length}) does not match <details> count (${detailsCount})`,
      );
    }

    if (route === HOLIDAYS_2027_ROUTE) {
      const itemList = schemas.find((s) => s['@type'] === 'ItemList');
      const listItems = itemList?.itemListElement;
      if (
        !itemList ||
        itemList.numberOfItems !== 18 ||
        !Array.isArray(listItems) ||
        listItems.length !== 18
      ) {
        failures.push(`${route}: missing or invalid ItemList JSON-LD (expected 18 items)`);
      } else {
        for (let i = 0; i < listItems.length; i++) {
          const entry = listItems[i];
          if (entry?.position !== i + 1 || !entry?.name || !entry?.description) {
            failures.push(`${route}: invalid ItemList ListItem at index ${i}`);
          }
        }
        const valEntry = listItems.find((e) => /Valentine/i.test(e?.name ?? ''));
        const xmasEntry = listItems.find((e) => /Christmas/i.test(e?.name ?? ''));
        if (valEntry?.url !== `${SITE_ORIGIN}${routesConfig.trilingualRoutes.valentines.en}`) {
          failures.push(`${route}: ItemList Valentine's entry missing absolute url`);
        }
        if (xmasEntry?.url !== `${SITE_ORIGIN}${routesConfig.trilingualRoutes.christmas.en}`) {
          failures.push(`${route}: ItemList Christmas entry missing absolute url`);
        }
      }
    }
  }

  const isCreator = Object.values(LOVE_NOTES_ROUTES).includes(route);
  if (isCreator || Object.values(LOVE_NOTES_LIBRARY_ROUTES).includes(route)) {
    const primaryType = isCreator ? 'WebApplication' : 'Article';
    const primary = schemas.find((s) => s['@type'] === primaryType);
    if (!primary || primary.publisher?.logo?.url !== expectedLogoUrl) {
      failures.push(`${route}: missing ${primaryType} JSON-LD with Organization publisher`);
    }
    const breadcrumb = schemas.find((s) => s['@type'] === 'BreadcrumbList');
    if (breadcrumb?.itemListElement?.[1]?.item !== `${SITE_ORIGIN}${route}`) {
      failures.push(`${route}: missing or invalid BreadcrumbList JSON-LD`);
    }
    const faqSchema = schemas.find((s) => s['@type'] === 'FAQPage');
    const detailsCount = [...html.matchAll(/<details\b/gi)].length;
    if (!faqSchema || !Array.isArray(faqSchema.mainEntity) || faqSchema.mainEntity.length !== detailsCount) {
      failures.push(`${route}: FAQPage JSON-LD mismatch`);
    }
  }

  // Footer & nav ordering + main content integrity across all routes
  const routeLocale = getRouteLocale(route);
  const navHtml = html.match(/<nav class="site-nav"[\s\S]*?<\/nav>/i)?.[0] ?? '';
  assertChristmasBeforeValentines(navHtml, routeLocale, `${route} nav`);

  const footerHtml = html.match(/<footer[\s\S]*?<\/footer>/i)?.[0] ?? '';
  assertChristmasBeforeValentines(footerHtml, routeLocale, `${route} footer`);
  for (const requiredFooterHref of EXPECTED_SITEMAP_PATHS) {
    if (!footerHtml.includes(`href="${requiredFooterHref}"`)) {
      failures.push(`${route}: footer must link to ${requiredFooterHref}`);
    }
  }
  if (/sets no cookies|cookieless|sans cookie|sin cookies|n’utilise aucun cookie|n'utilise aucun cookie|no utiliza cookies/i.test(footerHtml)) {
    failures.push(`${route}: footer contains outdated "no cookies" or "cookieless" statement`);
  }

  const mainHtml = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
  if (!mainHtml) {
    failures.push(`${route}: missing <main>`);
  } else {
    const mainText = stripTags(mainHtml);
    const commercialMatch = COMMERCIAL_EXEMPT_PAGES.includes(route) ? null : mainText.match(COMMERCIAL_WORD_RE);
    if (commercialMatch) {
      failures.push(`${route}: forbidden commercial word "${commercialMatch[0]}" in <main>`);
    }

    const words = mainText.split(/\s+/).filter(Boolean).length;
    if (HOME_PAGES.includes(route)) {
      const cardGridHtml = mainHtml.match(/<div class="card-grid"[\s\S]*?<\/div>/i)?.[0] ?? '';
      assertChristmasBeforeValentines(cardGridHtml, routeLocale, `${route} card-grid`);
      if (words < 220 || words > 650) {
        failures.push(`${route}: home <main> word count ${words} must be within 220-650`);
      }
      const h2Count = [...mainHtml.matchAll(/<h2\b/gi)].length;
      if (h2Count < 2) {
        failures.push(`${route}: home page must contain at least 2 <h2> headings, found ${h2Count}`);
      }
    }
    if (route === HOLIDAYS_2027_ROUTE) {
      const inlineLinksHtml = mainHtml.match(/<div class="inline-links"[\s\S]*?<\/div>/i)?.[0] ?? '';
      assertChristmasBeforeValentines(inlineLinksHtml, 'en', `${route} inline-links`);
    }
    if (COUNTDOWN_PAGES.includes(route) && words < 600) {
      failures.push(`${route}: <main> word count ${words} is below 600`);
    }
    if (TRUST_PAGES.includes(route) && words < 600) {
      failures.push(`${route}: trust page <main> word count ${words} is below 600`);
    }
    if (route === routesConfig.enOnlyRoutes.faq && !/"@type":\s*"FAQPage"/.test(html)) {
      failures.push(`${route}: FAQ page must include FAQPage JSON-LD`);
    }
    if (GUIDE_PAGES.includes(route) && words < 950) {
      failures.push(`${route}: guide <main> word count ${words} is below 950`);
    }
    if (Object.values(LOVE_NOTES_ROUTES).includes(route) && words < 600) {
      failures.push(`${route}: <main> word count ${words} is below 600`);
    }
    if (Object.values(LOVE_NOTES_LIBRARY_ROUTES).includes(route) && words < 1000) {
      failures.push(`${route}: <main> word count ${words} is below 1000`);
    }
  }

  // Pre-rendered timer & zero-placeholder checks
  if (PRE_RENDERED_TIMER_PAGES.includes(route)) {
    if (
      />--<|—\s*(days|jours|días)|falls on a\s*(?:<[^>]+>)*\s*—|tombera un\s*(?:<[^>]+>)*\s*—|caerá en\s*(?:<[^>]+>)*\s*—|<span[^>]*data-live-(?:weeks|next-weekday)[^>]*>\s*—\s*<\/span>|Loading upcoming|Chargement des prochaines|Cargando las próximas/i.test(
        html,
      )
    ) {
      failures.push(`${route}: unrendered placeholder detected in static HTML`);
    }
    const summaryText = stripTags(
      html.match(/<p[^>]*data-countdown-summary[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? '',
    );
    if (!summaryText) {
      failures.push(`${route}: empty [data-countdown-summary] in static HTML`);
    } else {
      const daysTile = html.match(/data-unit="days"[^>]*>(\d+)</i)?.[1];
      const summaryDays = summaryText.match(/^(\d+)\s+/i)?.[1];
      if (daysTile && summaryDays && daysTile !== summaryDays) {
        failures.push(`${route}: Days tile (${daysTile}) does not match summary calendar days (${summaryDays})`);
      }
    }
  }

  // Rolling Christmas 5-year table pre-rendered check (exact 5 rows)
  if (CHRISTMAS_PAGES.includes(route)) {
    const tbodyMatch = html.match(/<tbody[^>]*data-upcoming-christmas-table[^>]*>([\s\S]*?)<\/tbody>/i);
    if (!tbodyMatch) {
      failures.push(`${route}: missing [data-upcoming-christmas-table]`);
    } else {
      const trs = [...tbodyMatch[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
      if (trs.length !== 5) {
        failures.push(`${route}: expected 5 pre-rendered <tr> rows in Christmas table, found ${trs.length}`);
      } else {
        for (const tr of trs) {
          const thCount = [...tr[1].matchAll(/<th\b/gi)].length;
          const tdMatches = [...tr[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)];
          if (thCount !== 1 || tdMatches.length !== 3 || tdMatches.some((td) => !stripTags(td[1]))) {
            failures.push(`${route}: invalid pre-rendered row structure in Christmas 5-year table`);
          }
        }
      }
    }
  }
}

// 3b. Source checks (Christmas source must not hardcode 2026; countdown sources must not hardcode 70/19 days)
for (const srcPath of CHRISTMAS_SOURCE_FILES) {
  const src = readFileSync(resolve(srcPath), 'utf8');
  if (/\b2026\b/.test(src)) {
    failures.push(`${srcPath}: hardcoded "2026" found in Christmas source file`);
  }
}
for (const srcPath of COUNTDOWN_SOURCE_FILES) {
  const src = readFileSync(resolve(srcPath), 'utf8');
  if (/\b(70|19)\s+(days|jours|días)\b/i.test(src)) {
    failures.push(`${srcPath}: hardcoded day count found in countdown source file`);
  }
}

// 3c. Dynamic /c/* capsule pages (Pages Functions): must be noindex and must never load ads
for (const srcPath of [
  'functions/_shared/types.ts',
  'functions/_shared/capsulePage.ts',
  'functions/c/[slug]/index.ts',
  'functions/c/[slug]/manage.ts',
  'public/capsule/capsule-app.js',
  'public/capsule/capsule-lib.js',
]) {
  const fullPath = resolve(srcPath);
  if (!existsSync(fullPath)) {
    failures.push(`Missing capsule source file: ${srcPath}`);
    continue;
  }
  const src = readFileSync(fullPath, 'utf8');
  if (/adsbygoogle|googlesyndication|googletagmanager|gtag\(|clarity\.ms|window\.clarity/i.test(src)) {
    failures.push(`${srcPath}: /c/* capsule sources must never reference ad, tag or Clarity scripts`);
  }
}
{
  const typesSrc = readFileSync(resolve('functions/_shared/types.ts'), 'utf8');
  const pageSrc = readFileSync(resolve('functions/_shared/capsulePage.ts'), 'utf8');
  if (!/'X-Robots-Tag': 'noindex, nofollow'/.test(typesSrc)) {
    failures.push('functions/_shared/types.ts: capsuleHtmlResponse must set X-Robots-Tag: noindex, nofollow');
  }
  if (!pageSrc.includes('<meta name="robots" content="noindex, nofollow">')) {
    failures.push('functions/_shared/capsulePage.ts: /c/* pages must include robots noindex, nofollow meta');
  }
}

// 3d. Capsule fixes round 2 (owner's 6-fix list, 2026-12-15)
{
  const decodeEntities = (str) =>
    str.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const textOf = (html) => decodeEntities(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
  const headingsOf = (html, tag) =>
    [...html.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi'))].map((m) =>
      decodeEntities(m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()),
    );

  // 55 existing pages (53 pre-capsule + 2 capsule pages) + the 3 New Year card pages (2026-12-26): title / meta
  // description / h1 / h2s unchanged vs tests/fixtures/seo-baseline.json.
  const baseline = JSON.parse(readFileSync(resolve('tests/fixtures/seo-baseline.json'), 'utf8'));
  const baselineRoutes = Object.keys(baseline.pages);
  if (baselineRoutes.length !== 58) failures.push(`seo-baseline.json must cover 58 routes (has ${baselineRoutes.length})`);
  for (const route of baselineRoutes) {
    const want = baseline.pages[route];
    const html = readFileSync(routeToFile(route), 'utf8');
    const title = decodeEntities(html.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() ?? '');
    const description = decodeEntities(html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1]?.trim() ?? '');
    if (title !== want.title) failures.push(`${route}: <title> changed vs baseline`);
    if (description !== want.description) failures.push(`${route}: meta description changed vs baseline`);
    if (JSON.stringify(headingsOf(html, 'h1')) !== JSON.stringify([want.h1])) failures.push(`${route}: <h1> changed vs baseline`);
    if (!Array.isArray(want.h2s)) failures.push(`${route}: baseline is missing h2s`);
    else if (JSON.stringify(headingsOf(html, 'h2')) !== JSON.stringify(want.h2s)) failures.push(`${route}: <h2> list changed vs baseline`);
  }

  // Library pages (EN / FR / ES): hash links into the same-language creator only, the ideas h2, all 56 notes in static HTML, ≥ 1000 words.
  const presets = await loadTs('src/lib/capsule/presets.ts');
  const LIBRARY_IDEAS_H2 = { en: 'Love Notes Ideas and Examples', fr: 'Idées et exemples de mots doux', es: 'Ideas y ejemplos de mensajes de amor' };
  const mainWords = (html) =>
    textOf((html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' '))
      .split(/\s+/)
      .filter(Boolean).length;
  const norm = (t) => t.replace(/\s+/g, ' ');
  for (const locale of ['en', 'fr', 'es']) {
    const libRoute = LOVE_NOTES_LIBRARY_ROUTES[locale];
    const creatorRoute = LOVE_NOTES_ROUTES[locale];
    const libHtml = readFileSync(routeToFile(libRoute), 'utf8');
    if (libHtml.includes('?preset=')) failures.push(`${libRoute}: must not contain "?preset=" (use #preset= links)`);
    for (const key of ['sweet', 'funny', 'long-distance', 'coupons']) {
      if (!libHtml.includes(`href="${creatorRoute}#preset=${key}&amp;days=14"`)) {
        failures.push(`${libRoute}: missing hash link ${creatorRoute}#preset=${key}&days=14`);
      }
    }
    if (!headingsOf(libHtml, 'h2').includes(LIBRARY_IDEAS_H2[locale])) {
      failures.push(`${libRoute}: missing <h2>${LIBRARY_IDEAS_H2[locale]}</h2>`);
    }
    const libText = norm(textOf(libHtml));
    let staticNotes = 0;
    for (const c of presets.CAPSULE_PRESETS[locale]) {
      for (const n of c.notes) if (libText.includes(norm(n.message))) staticNotes++;
      for (const d of [3, 7]) {
        for (const n of presets.presetNotesForDuration(c.key, d, locale)) {
          if (presets.FOURTEEN_DAY_WORDING_BY_LOCALE[locale].test(`${n.title} ${n.message}`)) {
            failures.push(`preset ${locale}/${c.key}/${d}-day contains 14-day wording: "${n.title}"`);
          }
        }
      }
    }
    if (staticNotes !== 56) failures.push(`${libRoute}: ${staticNotes}/56 template notes found in static HTML`);
    const libWords = mainWords(libHtml);
    if (libWords < 1000) failures.push(`${libRoute}: <main> word count ${libWords} is below 1000`);

    // Creator pages: default 3 days, labelled options, paid features visible before payment, ≥ 600 words.
    const genHtml = readFileSync(routeToFile(creatorRoute), 'utf8');
    const checked = genHtml.match(/<input[^>]*name="lc-duration"[^>]*>/gi)?.filter((t) => /\schecked\b/.test(t)) ?? [];
    if (checked.length !== 1 || !/value="3"/.test(checked[0])) failures.push(`${creatorRoute}: default duration must be 3 days`);
    const genText = norm(decodeEntities(genHtml.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')));
    const labels = {
      en: ['3 Days · Free', '7 Days · Full Unlock ($9.99)', '14 Days · Full Unlock ($9.99)', 'Included in $9.99 Unlock', 'Printable 300-DPI Keepsake Card'],
      fr: ['3 jours · Gratuit', '7 jours · Version complète (9,99 $)', '14 jours · Version complète (9,99 $)', 'Inclus dans la version complète à 9,99 $', 'Carte souvenir imprimable en 300 DPI'],
      es: ['3 días · Gratis', '7 días · Versión completa (9,99 US$)', '14 días · Versión completa (9,99 US$)', 'Incluido en la versión completa de 9,99 US$', 'Tarjeta de recuerdo imprimible a 300 DPI'],
    }[locale];
    for (const label of labels) {
      if (!genText.includes(label)) failures.push(`${creatorRoute}: missing "${label}"`);
    }
    for (const id of ['lc-slug', 'lc-pin', 'lc-copy-all', 'lc-email-backup', 'lc-whatsapp', 'lc-sms', 'lc-ics', 'lc-native-share', 'lc-i18n']) {
      if (!genHtml.includes(`id="${id}"`)) failures.push(`${creatorRoute}: missing #${id}`);
    }
    if (!genHtml.includes(`data-lang="${locale}"`)) failures.push(`${creatorRoute}: creator must post locale "${locale}"`);
    const genWords = mainWords(genHtml);
    if (genWords < 600) failures.push(`${creatorRoute}: <main> word count ${genWords} is below 600`);
  }

  // Footer copyright on every built page: "© <year> Countelle" with spaces.
  const year = String(new Date().getFullYear());
  for (const route of [...EXPECTED_SITEMAP_PATHS]) {
    const html = readFileSync(routeToFile(route), 'utf8');
    if (!html.includes(`© ${year} Countelle`)) failures.push(`${route}: footer must read "© ${year} Countelle"`);
    if (/©\d{4}Countelle/.test(html.replace(/<[^>]+>/g, ''))) failures.push(`${route}: footer copyright is missing spaces`);
  }

  // /c/*: Referrer-Policy no-referrer + noindex headers; robots.txt must let crawlers see the noindex.
  const headersFile = readFileSync(join(distRoot, '_headers'), 'utf8');
  const cBlock = headersFile.match(/^\/c\/\*\n((?:[ \t]+.*\n?)*)/m)?.[1] ?? '';
  if (!/Referrer-Policy: no-referrer\b/.test(cBlock)) failures.push('_headers: /c/* must set Referrer-Policy: no-referrer');
  if (!/X-Robots-Tag: noindex, nofollow/.test(cBlock)) failures.push('_headers: /c/* must set X-Robots-Tag: noindex, nofollow');
  const typesSrc = readFileSync(resolve('functions/_shared/types.ts'), 'utf8');
  if (!/'Referrer-Policy': 'no-referrer'/.test(typesSrc)) failures.push('functions/_shared/types.ts: capsuleHtmlResponse must set Referrer-Policy: no-referrer');
  const robots = readFileSync(join(distRoot, 'robots.txt'), 'utf8');
  if (/^\s*Disallow:\s*\/c\//im.test(robots)) failures.push('robots.txt must not Disallow /c/ (crawlers must see noindex)');
}

// 3e. Text Christmas tree generator (EN / FR / ES) and its guide card on /christmas/.
{
  const { TREE_UI } = await loadTs('src/lib/christmasTree/i18n.ts');
  const { TREE_PRESETS } = await loadTs('src/lib/christmasTree/model.ts');
  const H1 = { en: 'Text Christmas Tree Generator', fr: 'Générateur de Sapin de Noël Texte', es: 'Generador de Árbol de Navidad de Texto' };
  const FAQ = { en: 'Frequently Asked Questions', fr: 'Questions fréquentes', es: 'Preguntas frecuentes' };
  for (const locale of ['en', 'fr', 'es']) {
    const route = CHRISTMAS_TREE_ROUTES[locale];
    const ui = TREE_UI[locale];
    const treeHtml = readFileSync(routeToFile(route), 'utf8');
    const treeMain = treeHtml.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
    const treeText = decodeHtmlEntities(
      treeMain.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '),
    ).replace(/\s+/g, ' ');
    const presetLabels = TREE_PRESETS[locale].map((p) => p.label);
    for (const str of [H1[locale], ...presetLabels, FAQ[locale], ui.createOwn, ui.download, ui.copy, ui.toLabel, ui.fromLabel]) {
      if (!treeText.includes(str.replace(/\s+/g, ' '))) failures.push(`${route}: static HTML missing "${str}"`);
    }
    const treeWords = treeText.split(/\s+/).filter(Boolean).length;
    if (treeWords < 500) failures.push(`${route}: <main> word count ${treeWords} is below 500`);
    if (/name="robots"\s+content="noindex/i.test(treeHtml)) failures.push(`${route}: must be indexable`);
  }
  for (const srcPath of [
    'src/pages/christmas-tree/index.astro',
    'src/pages/fr/sapin-de-noel-texte/index.astro',
    'src/pages/es/arbol-de-navidad-texto/index.astro',
    'src/components/ChristmasTreeTool.astro',
    'src/lib/christmasTree/render.ts',
    'src/lib/christmasTree/scene.ts',
    'src/lib/christmasTree/hash.ts',
    'src/lib/christmasTree/model.ts',
    'src/lib/christmasTree/layout.ts',
    'src/lib/christmasTree/presets.ts',
    'src/lib/christmasTree/i18n.ts',
  ]) {
    const src = readFileSync(resolve(srcPath), 'utf8');
    if (/\.innerHTML\s*=|insertAdjacentHTML|outerHTML\s*=|document\.write\(/.test(src)) failures.push(`${srcPath}: user text must never be written as HTML`);
    if (/fetch\(|XMLHttpRequest|sendBeacon|localStorage/.test(src)) failures.push(`${srcPath}: the tree generator must not send or store data`);
  }
  const xmas = readFileSync(routeToFile(routesConfig.trilingualRoutes.christmas.en), 'utf8');
  const cardIdx = xmas.indexOf('class="tree-guide-card');
  const summaryIdx = xmas.indexOf('data-countdown-summary');
  const firstH2 = xmas.search(/<h2[^>]*>Christmas Countdown<\/h2>/);
  if (cardIdx === -1 || !(cardIdx > summaryIdx && cardIdx < firstH2)) failures.push('/christmas/: tree guide card must sit after the countdown and before the first h2');
  if (!xmas.includes(`href="${CHRISTMAS_TREE_ROUTE}"`)) failures.push('/christmas/: missing link to /christmas-tree/');
}

// 3f. Trilingual round 1 CTAs: FR / ES countdown strips and homepage dual tool buttons, before the first h2.
{
  const strips = [
    [routesConfig.trilingualRoutes.christmas.fr, CHRISTMAS_TREE_ROUTES.fr],
    [routesConfig.trilingualRoutes.christmas.es, CHRISTMAS_TREE_ROUTES.es],
    [routesConfig.trilingualRoutes.valentines.fr, LOVE_NOTES_ROUTES.fr],
    [routesConfig.trilingualRoutes.valentines.es, LOVE_NOTES_ROUTES.es],
  ];
  for (const [route, href] of strips) {
    const html = readFileSync(routeToFile(route), 'utf8');
    const at = html.indexOf('data-fold-cta');
    const firstH2 = html.search(/<h2[\s>]/);
    if (at === -1 || !(at > html.indexOf('data-countdown-summary') && at < firstH2)) {
      failures.push(`${route}: CTA strip must sit after the countdown and before the first h2`);
    }
    if (!html.slice(at, html.indexOf('</aside>', at)).includes(`href="${href}"`)) failures.push(`${route}: CTA strip must link to ${href}`);
  }
  for (const locale of ['en', 'fr', 'es']) {
    const route = routesConfig.trilingualRoutes.home[locale];
    const html = readFileSync(routeToFile(route), 'utf8');
    const at = html.indexOf('data-fold-dual');
    const group = at === -1 ? '' : html.slice(at, html.indexOf('</nav>', at));
    if (at === -1 || at > html.search(/<h2[\s>]/) || at > html.indexOf('class="countdown-context-note')) {
      failures.push(`${route}: dual tool buttons must sit right after the countdown`);
    }
    // Left card: the Valentine's Couples Quiz since the 2027-01-05 release (was the New Year card).
    for (const href of [COUPLES_QUIZ_ROUTES[locale], LOVE_NOTES_ROUTES[locale]]) {
      if (!group.includes(`href="${href}"`)) failures.push(`${route}: dual tool buttons must link to ${href}`);
    }
  }
  const llms = readFileSync(join(distRoot, 'llms.txt'), 'utf8');
  if (/\/c\/|\?tree=|#tree=|\?card=/.test(llms)) failures.push('llms.txt must not list /c/* capsules, ?tree= or ?card= links');
}

// 3g. 2027 New Year Wish Card Maker (EN / FR / ES): indexable, enough text, no seasonal winter-holiday words or imagery
// in the tool, its poster or the page body, and no data sent or stored anywhere.
{
  const { CARD_UI } = await loadTs('src/lib/newYearCard/i18n.ts');
  const { CARD_PRESETS } = await loadTs('src/lib/newYearCard/model.ts');
  const H1 = { en: '2027 New Year Wish Card Maker', fr: 'Créateur de carte de vœux 2027', es: 'Creador de tarjetas de Año Nuevo 2027' };
  const FAQ = { en: 'Frequently Asked Questions', fr: 'Questions fréquentes', es: 'Preguntas frecuentes' };
  const SEASONAL_RE = /christmas|xmas|no[eë]l|navidad|navide|merry|santa|sapin|[aá]rbol|\btree\b|pine|reindeer|holiday wishes|🎄|🎅|🤶|🦌|🎁/i;
  for (const locale of ['en', 'fr', 'es']) {
    const route = NEW_YEAR_CARD_ROUTES[locale];
    const ui = CARD_UI[locale];
    const html = readFileSync(routeToFile(route), 'utf8');
    const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
    const text = decodeHtmlEntities(
      main.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '),
    ).replace(/\s+/g, ' ');
    for (const str of [H1[locale], ...CARD_PRESETS[locale].map((p) => p.label), FAQ[locale], ui.download, ui.copy, ui.toLabel, ui.fromLabel, ui.createOwn]) {
      if (!text.includes(str.replace(/\s+/g, ' '))) failures.push(`${route}: static HTML missing "${str}"`);
    }
    const words = text.split(/\s+/).filter(Boolean).length;
    if (words < 900) failures.push(`${route}: <main> word count ${words} is below 900`);
    if (/name="robots"\s+content="noindex/i.test(html)) failures.push(`${route}: must be indexable`);
    const seasonal = main.match(SEASONAL_RE);
    if (seasonal) failures.push(`${route}: <main> must not use seasonal winter-holiday words or imagery ("${seasonal[0]}")`);
    for (const l of ['en', 'fr', 'es']) {
      if (!html.includes(`<link rel="alternate" hreflang="${l}" href="${SITE_ORIGIN}${NEW_YEAR_CARD_ROUTES[l]}">`)) failures.push(`${route}: missing hreflang ${l}`);
    }
    if (!html.includes(`<link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}${NEW_YEAR_CARD_ROUTES.en}">`)) failures.push(`${route}: missing hreflang x-default`);
  }
  for (const srcPath of [
    'src/pages/new-year-card/index.astro',
    'src/pages/fr/carte-de-voeux-2027/index.astro',
    'src/pages/es/tarjeta-ano-nuevo-2027/index.astro',
    'src/components/NewYearCardTool.astro',
    'src/lib/newYearCard/model.ts',
    'src/lib/newYearCard/codec.ts',
    'src/lib/newYearCard/scene.ts',
    'src/lib/newYearCard/i18n.ts',
    'functions/_shared/cardPageMeta.ts',
  ]) {
    const src = readFileSync(resolve(srcPath), 'utf8');
    if (/\.innerHTML\s*=|insertAdjacentHTML|outerHTML\s*=|document\.write\(/.test(src)) failures.push(`${srcPath}: user text must never be written as HTML`);
    if (/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB/.test(src)) failures.push(`${srcPath}: the card maker must not send or store data`);
    // Shared renderer imports live under ../christmasTree/; everything else must stay free of seasonal words.
    const body = src.replace(/^\s*import[^;]*;/gm, '').replace(/\.\.\/christmasTree\//g, '');
    const seasonal = body.match(SEASONAL_RE);
    if (seasonal && !srcPath.startsWith('functions/')) failures.push(`${srcPath}: seasonal winter-holiday word "${seasonal[0]}"`);
  }
}

// 3h. Valentine's Couples Quiz (EN / FR / ES): indexable, ≥ 800 words of <main> text, all ten questions and the FAQ in
// static HTML, reciprocal hreflang, result links into the same-language free 3-day capsule, and no data sent or stored.
{
  const { QUIZ_QUESTIONS, QUIZ_UI } = await loadTs('src/lib/couplesQuiz/model.ts');
  const FAQ = { en: 'Frequently Asked Questions', fr: 'Questions fréquentes', es: 'Preguntas frecuentes' };
  for (const locale of ['en', 'fr', 'es']) {
    const route = COUPLES_QUIZ_ROUTES[locale];
    const html = readFileSync(routeToFile(route), 'utf8');
    const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
    const text = decodeHtmlEntities(
      main.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '),
    ).replace(/\s+/g, ' ');
    const words = text.split(/\s+/).filter(Boolean).length;
    if (words < 800) failures.push(`${route}: <main> word count ${words} is below 800`);
    if (/name="robots"\s+content="noindex/i.test(html)) failures.push(`${route}: must be indexable`);
    for (const q of QUIZ_QUESTIONS[locale]) {
      if (!text.includes(q.q)) failures.push(`${route}: static HTML missing question "${q.q}"`);
      if (q.choices.length !== 4 || new Set(q.choices.map((c) => c.key)).size !== 4) failures.push(`${route}: question "${q.q}" must offer one answer per style`);
    }
    if (!text.includes(FAQ[locale])) failures.push(`${route}: missing FAQ heading`);
    const choiceCount = [...main.matchAll(/class="cq-choice"/g)].length;
    if (choiceCount !== 40) failures.push(`${route}: expected 40 answer buttons, found ${choiceCount}`);
    const creator = LOVE_NOTES_ROUTES[locale];
    if (!main.includes(`href="${creator}#preset=sweet&amp;days=3"`)) failures.push(`${route}: result must link to ${creator}#preset=<style>&days=3`);
    if (!QUIZ_UI[locale].primaryCta) failures.push(`${route}: missing primary CTA copy`);
    for (const l of ['en', 'fr', 'es']) {
      if (!html.includes(`<link rel="alternate" hreflang="${l}" href="${SITE_ORIGIN}${COUPLES_QUIZ_ROUTES[l]}">`)) failures.push(`${route}: missing hreflang ${l}`);
    }
    if (!html.includes(`<link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}${COUPLES_QUIZ_ROUTES.en}">`)) failures.push(`${route}: missing hreflang x-default`);
    if (!html.includes(`<meta property="og:image" content="${SITE_ORIGIN}/og/og-valentines.png">`)) failures.push(`${route}: og:image must be /og/og-valentines.png`);
  }
  for (const srcPath of [
    'src/pages/couples-quiz/index.astro',
    'src/pages/fr/quiz-couple-saint-valentin/index.astro',
    'src/pages/es/test-pareja-san-valentin/index.astro',
    'src/components/CouplesQuizTool.astro',
    'src/lib/couplesQuiz/model.ts',
    'src/lib/analytics.ts',
  ]) {
    const src = readFileSync(resolve(srcPath), 'utf8');
    if (/\.innerHTML\s*=|insertAdjacentHTML|outerHTML\s*=|document\.write\(/.test(src)) failures.push(`${srcPath}: text must never be written as HTML`);
    if (/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie/.test(src)) failures.push(`${srcPath}: the quiz must not send or store data`);
  }
}

// 4. Exact H2 order on /valentines-day/ and /christmas/
const valHtml = readFileSync(routeToFile(routesConfig.trilingualRoutes.valentines.en), 'utf8');
const valH2s = [...valHtml.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => stripTags(m[1]));
const expectedValH2s = [
  "Valentine's Day Countdown",
  "When Is Valentine's Day?",
  "What Day Is Valentine's Day 2027?",
  "How Many Weeks Until Valentine's Day?",
  "Valentine's Day 2026 and 2028",
  'Frequently Asked Questions',
  'Sources',
];
if (JSON.stringify(valH2s) !== JSON.stringify(expectedValH2s)) {
  failures.push(`${routesConfig.trilingualRoutes.valentines.en} H2 order mismatch: ${JSON.stringify(valH2s)}`);
}

const xmasHtml = readFileSync(routeToFile(routesConfig.trilingualRoutes.christmas.en), 'utf8');
const xmasH2s = [...xmasHtml.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => stripTags(m[1]));
const expectedXmasH2s = [
  'Christmas Countdown',
  'When Is Christmas?',
  'What Day of the Week Is Christmas?',
  'How Many Weeks Until Christmas?',
  'Frequently Asked Questions',
  'Sources',
];
if (JSON.stringify(xmasH2s) !== JSON.stringify(expectedXmasH2s)) {
  failures.push(`${routesConfig.trilingualRoutes.christmas.en} H2 order mismatch: ${JSON.stringify(xmasH2s)}`);
}

// 5. ES Valentine's must mention Día del Amor y la Amistad
const esValRoute = routesConfig.trilingualRoutes.valentines.es;
const esValHtml = readFileSync(routeToFile(esValRoute), 'utf8');
if (!esValHtml.includes('Día del Amor y la Amistad')) {
  failures.push(`${esValRoute} must include "Día del Amor y la Amistad"`);
}

if (failures.length > 0) {
  console.error('Site validation failed:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(`Site validation passed: ${EXPECTED_SITEMAP_PATHS.length} routes + 404 + sitemap.xml verified.`);
