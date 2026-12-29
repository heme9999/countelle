#!/usr/bin/env node
/**
 * IndexNow submission for countelle.com (run weekly by .github/workflows/indexnow.yml, or by hand).
 *
 * Reads the LIVE sitemap, compares each URL's <lastmod> with the state saved by the previous successful run, and
 * submits only URLs that are new or whose lastmod changed. With no previous state (first run, or the saved state
 * expired) or with --all, every sitemap URL is submitted. The new state is written only after IndexNow accepts the
 * batch, so a failed run is retried in full next time.
 *
 * Sitemap <lastmod> comes from src/data/sitemapLastmod.ts, which is edited by hand on real content changes; the
 * daily countdown rebuild never changes it, so this never resubmits pages just because a countdown number moved.
 *
 * Usage: node scripts/indexnow-submit.mjs --state-in <file> --state-out <file> [--all] [--dry-run]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

export const SITE = 'https://countelle.com';
export const HOST = 'countelle.com';
export const KEY = '4fc909cbc47b0b593c5b5a7f05356312';
export const KEY_LOCATION = `${SITE}/${KEY}.txt`;
export const ENDPOINT = 'https://api.indexnow.org/indexnow';

/** Parse <url><loc>…</loc><lastmod>…</lastmod></url> entries into { [loc]: lastmod }. */
export function parseSitemap(xml) {
  const out = {};
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = m[1].match(/<loc>\s*([^<\s]+)\s*<\/loc>/)?.[1];
    const lastmod = m[1].match(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/)?.[1] ?? '';
    if (loc) out[loc] = lastmod;
  }
  return out;
}

/** URLs to submit: all of `current` when there is no previous state, else new URLs and changed lastmods. */
export function changedUrls(current, previous) {
  const locs = Object.keys(current).filter((loc) => loc.startsWith(`${SITE}/`));
  if (!previous || Object.keys(previous).length === 0) return locs;
  return locs.filter((loc) => previous[loc] !== current[loc]);
}

function arg(name) {
  const i = process.argv.indexOf(name);
  return i === -1 ? undefined : process.argv[i + 1];
}

async function main() {
  const stateIn = arg('--state-in');
  const stateOut = arg('--state-out') ?? 'indexnow-state.json';
  const all = process.argv.includes('--all');
  const dryRun = process.argv.includes('--dry-run');

  const res = await fetch(`${SITE}/sitemap.xml`, { headers: { 'User-Agent': 'countelle-indexnow/1.0' } });
  if (!res.ok) throw new Error(`sitemap.xml HTTP ${res.status}`);
  const current = parseSitemap(await res.text());
  const count = Object.keys(current).length;
  if (count === 0) throw new Error('sitemap.xml has no URLs');

  let previous = null;
  if (!all && stateIn && existsSync(stateIn)) {
    previous = JSON.parse(readFileSync(stateIn, 'utf8')).lastmod ?? null;
  }
  const urls = changedUrls(current, previous);
  console.log(`Sitemap URLs: ${count}. Previous state: ${previous ? 'yes' : 'none'}${all ? ' (--all)' : ''}. To submit: ${urls.length}.`);
  for (const u of urls) console.log(`  ${u}  (lastmod ${current[u]})`);

  if (urls.length > 0 && !dryRun) {
    const keyRes = await fetch(KEY_LOCATION);
    const keyBody = keyRes.ok ? (await keyRes.text()).trim() : '';
    if (keyBody !== KEY) throw new Error(`Key file ${KEY_LOCATION} is not live (HTTP ${keyRes.status}); not submitting.`);

    const submit = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList: urls }),
    });
    const body = await submit.text();
    console.log(`IndexNow response: HTTP ${submit.status} ${body.slice(0, 300)}`);
    if (submit.status !== 200 && submit.status !== 202) throw new Error(`IndexNow rejected the batch (HTTP ${submit.status}).`);
  }

  if (dryRun) {
    console.log('Dry run: nothing submitted, state not written.');
    return;
  }
  writeFileSync(stateOut, `${JSON.stringify({ submittedAt: new Date().toISOString(), lastmod: current }, null, 2)}\n`);
  console.log(`State written to ${stateOut}.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err.message ?? err);
    process.exit(1);
  });
}
