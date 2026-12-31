/**
 * Request-time refresh of the home-page "Next up" snapshot on /, /fr/ and /es/.
 *
 * The static build bakes the featured holiday (Christmas / New Year's Day / Valentine's Day) into the HTML
 * using the build date (America/New_York). The daily rebuild is a GitHub Actions cron that GitHub routinely
 * starts 5–9 hours late and can skip or disable entirely, so between rebuilds the static HTML can name a holiday
 * that has already passed (e.g. "Christmas Day … 4 days away" served after Dec 25). Browsers correct it with JS,
 * but non-JS crawlers would index the stale text.
 *
 * This rewrite recomputes the same snapshot for *today* in America/New_York on every request and patches only the
 * `data-*` placeholders the build emits (lead sentence, featured note, countdown card, `<html data-festive>`).
 * Title, meta description, h1, body paragraphs, canonical and hreflang are never touched. When the build is
 * already current the output is byte-identical to the static file. Any parse problem falls back to the static page.
 */
import {
  computeCountdown,
  DEFAULT_BUILD_TIMEZONE,
  featuredCardTheme,
  formatPlainDate,
  getBuildReferenceDate,
  resolveFeaturedHoliday,
} from '../../src/lib/countdown';
import { LOCALE_COPY, TRILINGUAL_ROUTES, type Locale } from '../../src/lib/i18n';
import { escapeHtml } from '../../src/lib/capsule/escaping';
import type { PagesContext } from './types';

export interface HomeFeaturedValues {
  key: 'christmas' | 'newYear' | 'valentines';
  name: string;
  href: string;
  date: string;
  daysAway: string;
  note: string;
  badge: string;
  summary: string;
  theme: string;
  days: string;
  festive: 'christmas' | 'valentines';
}

/** Same strings src/pages/{,fr/,es/}index.astro and Countdown.astro (mode="next") render at build time. */
export function homeFeaturedValues(locale: Locale, now: Date = new Date()): HomeFeaturedValues {
  const copy = LOCALE_COPY[locale];
  const ref = getBuildReferenceDate(DEFAULT_BUILD_TIMEZONE, now);
  const featured = resolveFeaturedHoliday(ref);
  const snap = computeCountdown(featured.target, ref);
  const name = copy.featured[featured.key].inline;
  const date = formatPlainDate(featured.target, locale);
  return {
    key: featured.key,
    name,
    href: TRILINGUAL_ROUTES[featured.key][locale],
    date,
    daysAway: copy.daysAwayLabel(snap.calendarDays),
    note: copy.featured.note(name, date),
    badge: `${copy.featured.badgePrefix} · ${copy.featured[featured.key].badge}`,
    summary: snap.isToday ? copy.todayLine(date) : copy.summaryLine(snap.calendarDays, date),
    theme: featuredCardTheme(featured.key),
    days: String(snap.calendarDays),
    festive: featured.key === 'christmas' ? 'christmas' : 'valentines',
  };
}

/** Double-quoted attribute values: Astro leaves apostrophes raw there, so only & < > " are escaped. */
function escapeAttr(input: string): string {
  return input.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch] ?? ch);
}

/** Replace the text content of the first element whose opening tag matches `openTag` (no nested tags inside). */
function setText(html: string, openTag: RegExp, text: string): string {
  const re = new RegExp(`(${openTag.source}[^>]*>)[^<]*(<)`);
  return html.replace(re, (_m, open: string, close: string) => `${open}${escapeHtml(text)}${close}`);
}

/** Pure HTML rewrite (exported for tests). Values are HTML-escaped; replacements always use callbacks. */
export function rewriteHomeHtml(html: string, v: HomeFeaturedValues): string {
  let out = html;
  out = out.replace(/(<html\b[^>]*\bdata-festive=")[^"]*(")/, (_m, a: string, b: string) => `${a}${v.festive}${b}`);
  out = out.replace(/<a href="[^"]*"( data-next-link>)/, (_m, rest: string) => `<a href="${escapeAttr(v.href)}"${rest}`);
  out = setText(out, /<strong data-next-name/, v.name);
  out = setText(out, /<span data-live-next-date/, v.date);
  out = setText(out, /<span data-live-days-away/, v.daysAway);
  out = setText(out, /<span data-featured-note/, v.note);

  // The featured countdown card (Countdown.astro, mode="next") — the only data-mode="next" root on the page.
  const cardRe = /<section class="countdown-card" data-countdown-root data-mode="next"[\s\S]*?<\/section>/;
  out = out.replace(cardRe, (card) => {
    let c = card;
    c = c.replace(/(data-theme=")[^"]*(")/, (_m, a: string, b: string) => `${a}${v.theme}${b}`);
    c = c.replace(/(aria-label=")[^"]*(")/, (_m, a: string, b: string) => `${a}${escapeAttr(v.badge)}${b}`);
    c = c.replace(
      /(<a class="countdown-badge countdown-badge-link" data-countdown-badge href=")[^"]*(")/,
      (_m, a: string, b: string) => `${a}${escapeAttr(v.href)}${b}`,
    );
    c = setText(c, /<(?:span|a) class="countdown-badge[^"]*" data-countdown-badge/, v.badge);
    c = setText(c, /<span class="countdown-target-date" data-countdown-target-date/, v.date);
    c = setText(c, /<span class="countdown-value" data-unit="days"/, v.days);
    for (const unit of ['hours', 'minutes', 'seconds']) {
      c = setText(c, new RegExp(`<span class="countdown-value" data-unit="${unit}"`), '00');
    }
    c = setText(c, /<p class="countdown-summary" data-countdown-summary/, v.summary);
    return c;
  });
  return out;
}

/**
 * The body changes with the New York date even when the static asset does not, so the asset's validators must never
 * reach either side: conditional headers are stripped before ctx.next() (otherwise ASSETS answers a revalidating
 * client with a stale 304 that skips the rewrite) and ETag / Last-Modified are dropped from every response.
 * redirect: 'manual' keeps the asset 308 (/fr -> /fr/) a redirect instead of following it internally.
 */
export async function handleHomeRequest(ctx: PagesContext, locale: Locale, now: Date = new Date()): Promise<Response> {
  const reqHeaders = new Headers(ctx.request.headers);
  for (const h of ['If-None-Match', 'If-Modified-Since', 'If-Match', 'If-Unmodified-Since', 'If-Range']) reqHeaders.delete(h);
  const upstream = await ctx.next(new Request(ctx.request.url, { method: ctx.request.method, headers: reqHeaders, redirect: 'manual' }));
  const headers = new Headers(upstream.headers);
  headers.delete('ETag');
  headers.delete('Last-Modified');
  const type = headers.get('Content-Type') ?? '';
  if (upstream.status !== 200 || !type.includes('text/html')) {
    return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
  }
  const html = await upstream.text();
  let out = html;
  try {
    out = rewriteHomeHtml(html, homeFeaturedValues(locale, now));
  } catch {
    out = html;
  }
  headers.delete('Content-Length');
  return new Response(out, { status: upstream.status, headers });
}
