import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { KEY, KEY_LOCATION, changedUrls, parseSitemap } from '../scripts/indexnow-submit.mjs';

const XML = `<urlset><url><loc>https://countelle.com/</loc><lastmod>2026-12-26</lastmod></url>
<url><loc>https://countelle.com/faq/</loc><lastmod>2026-12-09</lastmod></url>
<url><loc>https://countelle.com/fr/</loc><lastmod>2026-12-26</lastmod></url></urlset>`;

describe('IndexNow submitter', () => {
  it('serves the key file from public/ with exactly the key', () => {
    const file = `public/${KEY}.txt`;
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file, 'utf8')).toBe(KEY);
    expect(KEY).toMatch(/^[a-f0-9]{32}$/);
    expect(KEY_LOCATION).toBe(`https://countelle.com/${KEY}.txt`);
  });

  it('submits everything on the first run', () => {
    expect(changedUrls(parseSitemap(XML), null)).toHaveLength(3);
  });

  it('submits only new URLs and changed lastmods afterwards', () => {
    const prev = { 'https://countelle.com/': '2026-12-09', 'https://countelle.com/faq/': '2026-12-09' };
    expect(changedUrls(parseSitemap(XML), prev)).toEqual(['https://countelle.com/', 'https://countelle.com/fr/']);
    expect(changedUrls(parseSitemap(XML), parseSitemap(XML))).toEqual([]);
  });
});
