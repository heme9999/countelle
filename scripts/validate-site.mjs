import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const distRoot = resolve('dist');
const routesConfig = JSON.parse(readFileSync(resolve('src/data/routes.json'), 'utf8'));

const SITE_ORIGIN = routesConfig.siteOrigin;
const EXPECTED_SITEMAP_PATHS = routesConfig.sitemapPaths;
const TRILINGUAL_GROUPS = Object.values(routesConfig.trilingualRoutes);
const HOME_PAGES = Object.values(routesConfig.trilingualRoutes.home);
const HOLIDAYS_2027_ROUTE = routesConfig.enOnlyRoutes.holidays2027;
const COUNTDOWN_PAGES = [
  ...Object.values(routesConfig.trilingualRoutes.valentines),
  ...Object.values(routesConfig.trilingualRoutes.christmas),
];
const CHRISTMAS_PAGES = Object.values(routesConfig.trilingualRoutes.christmas);

const failures = [];

function routeToFile(route) {
  return route === '/' ? join(distRoot, 'index.html') : join(distRoot, route, 'index.html');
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
  'favicon.ico',
  'favicon.svg',
  'apple-touch-icon.png',
  'og/og-default.png',
  'og/og-valentines.png',
  'og/og-christmas.png',
]) {
  const fullPath = join(distRoot, asset);
  if (!existsSync(fullPath) || statSync(fullPath).size === 0) {
    failures.push(`Missing or empty required static asset: dist/${asset}`);
  }
}

// 1. Sitemap check (exact 10 URLs)
const sitemapPath = join(distRoot, 'sitemap.xml');
if (!existsSync(sitemapPath)) {
  failures.push('Missing dist/sitemap.xml');
} else {
  const sitemapXml = readFileSync(sitemapPath, 'utf8');
  const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const expectedLocs = EXPECTED_SITEMAP_PATHS.map((p) => `${SITE_ORIGIN}${p}`);
  if (locs.length !== 10) {
    failures.push(`sitemap.xml must contain exactly 10 URLs, found ${locs.length}`);
  }
  for (const expected of expectedLocs) {
    if (!locs.includes(expected)) {
      failures.push(`sitemap.xml missing expected URL: ${expected}`);
    }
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
    if (titles.has(title)) failures.push(`${route}: duplicate <title> with ${titles.get(title)}`);
    titles.set(title, route);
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

  // No AdSense or GA4
  if (/googlesyndication|adsbygoogle|gtag\(|googletagmanager/i.test(html)) {
    failures.push(`${route}: forbidden AdSense or GA4 snippet detected`);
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

  // hreflang checks
  const headHtml = html.match(/<head>([\s\S]*?)<\/head>/i)?.[1] ?? '';
  const altLinks = [...headHtml.matchAll(/<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"/gi)].map(
    (m) => ({ hreflang: m[1], href: m[2] }),
  );
  if (route === HOLIDAYS_2027_ROUTE) {
    if (altLinks.length !== 0) {
      failures.push(`${HOLIDAYS_2027_ROUTE} must be EN-only with zero hreflang alternates, found ${altLinks.length}`);
    }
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
  }

  // Structured data checks
  const schemas = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map((m) =>
    JSON.parse(m[1]),
  );
  if (HOME_PAGES.includes(route)) {
    const website = schemas.find((s) => s['@type'] === 'WebSite');
    const org = schemas.find((s) => s['@type'] === 'Organization');
    if (!website || website.publisher?.['@type'] !== 'Organization') {
      failures.push(`${route}: WebSite JSON-LD must include Organization publisher`);
    }
    if (!org) {
      failures.push(`${route}: missing Organization JSON-LD`);
    }
  } else {
    const webApp = schemas.find((s) => s['@type'] === 'WebApplication');
    if (!webApp || webApp.publisher?.['@type'] !== 'Organization') {
      failures.push(`${route}: WebApplication JSON-LD must include Organization publisher`);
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
  }

  // Countdown page specific checks
  if (COUNTDOWN_PAGES.includes(route)) {
    const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
    if (!mainMatch) {
      failures.push(`${route}: missing <main>`);
    } else {
      const words = stripTags(mainMatch[1]).split(/\s+/).filter(Boolean).length;
      if (words < 600) {
        failures.push(`${route}: <main> word count ${words} is below 600`);
      }
    }

    // No hardcoded stale day counts
    if (/\b(70|19)\s+(days|jours|días)\b/i.test(html)) {
      failures.push(`${route}: hardcoded day count detected in static HTML`);
    }
  }

  // Rolling Christmas rule: no static 2026 in <main>
  if (CHRISTMAS_PAGES.includes(route)) {
    const mainHtml = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
    if (/\b2026\b/.test(mainHtml)) {
      failures.push(`${route}: static "2026" found in <main>; Christmas page must never hardcode 2026`);
    }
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
