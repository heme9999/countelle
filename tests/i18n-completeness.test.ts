/**
 * Trilingual round 1 completeness gate (plan §2.2):
 * 1. every dictionary has the same keys / array lengths in en, fr and es, with no empty strings;
 * 2. no FR / ES value is a copy of the English one, except an audited allowlist of proper nouns / formats;
 * 3. the 6 new FR / ES pages show zero denylisted English UI in their header and main content;
 * 4. 3- and 7-day capsule presets never use 14-day wording in any language.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TREE_UI } from '../src/lib/christmasTree/i18n';
import { TREE_PRESETS } from '../src/lib/christmasTree/model';
import { CAPSULE_CREATOR_UI } from '../src/lib/capsule/creatorI18n';
import { CAPSULE_LIBRARY_UI } from '../src/lib/capsule/libraryI18n';
import { CAPSULE_PRESETS, FOURTEEN_DAY_WORDING_BY_LOCALE, presetNotesForDuration } from '../src/lib/capsule/presets';
import { HOME_TOOLS_UI } from '../src/lib/homeToolsI18n';
import { FOLD_CTA_UI } from '../src/lib/foldCtaI18n';
import { CAPSULE_RUNTIME_UI } from '../public/capsule/capsule-i18n.js';
import { englishLeaks, userFacingText } from './helpers/englishLeak';

type Dict = Record<'en' | 'fr' | 'es', unknown>;

/** Tree presets are builders; compare what they produce for one season. */
const treePresetData = Object.fromEntries(
  (['en', 'fr', 'es'] as const).map((l) => [
    l,
    TREE_PRESETS[l].map((p) => {
      const s = p.build(2026);
      return { label: p.label, description: p.description, title: s.title, subtitle: s.subtitle, lines: s.lines, presents: s.presents };
    }),
  ]),
) as Dict;

const DICTIONARIES: Record<string, Dict> = {
  TREE_UI,
  TREE_PRESETS: treePresetData,
  CAPSULE_CREATOR_UI,
  CAPSULE_LIBRARY_UI,
  CAPSULE_PRESETS,
  CAPSULE_RUNTIME_UI: CAPSULE_RUNTIME_UI as unknown as Dict,
  HOME_TOOLS_UI,
  FOLD_CTA_UI,
};

/** Audited values that are legitimately the same in every language (proper nouns, formats, symbols). */
const SHARED_ALLOWLIST = new Set([
  'Countelle',
  'WhatsApp',
  'SMS',
  'PIN',
  'PNG',
  'countelle.com',
  'https://open.spotify.com/…',
  'https://wa.me/',
  ', ',
  ' ',
  '♥',
  'h',
  '2027',
  'Massage',
  'Playlist',
]);
/** Per-locale cognates (single words that are spelled the same), audited — never multi-word English phrases. */
const LOCALE_ALLOWLIST: Record<'fr' | 'es', Set<string>> = {
  fr: new Set(['Capsule', 'Message', 'Date', 'Minutes', 'Notes', 'Traditions']),
  es: new Set(['No', 'Normal']),
};
/** Paths whose value is a route, slug, file name or machine format rather than copy. */
const NON_COPY_PATH = /(^|\.)(href|countdownHref|privacyHref|creatorHref|filename|key|dateFormat)$|\.lines\.\d+$|\.units\./;

type Leaf = { path: string; value: string };
function leaves(value: unknown, path = ''): Leaf[] {
  if (typeof value === 'string') return [{ path, value }];
  if (Array.isArray(value)) return value.flatMap((v, i) => leaves(v, `${path}.${i}`));
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
  return [];
}
function shape(value: unknown): unknown {
  if (typeof value === 'string') return 'string';
  if (typeof value === 'function') return 'function';
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  return typeof value;
}

describe.each(Object.entries(DICTIONARIES))('%s', (name, dict) => {
  it('fr and es have exactly the same keys and array lengths as en', () => {
    expect(shape(dict.fr), `${name}.fr`).toEqual(shape(dict.en));
    expect(shape(dict.es), `${name}.es`).toEqual(shape(dict.en));
  });

  it('has no empty strings (except the blank Custom tree preset and e-mail line breaks)', () => {
    for (const locale of ['en', 'fr', 'es'] as const) {
      for (const { path, value } of leaves(dict[locale])) {
        if (/\.(lines|presents)\.\d+$/.test(path) && path.startsWith('.5.')) continue; // the blank "Custom" tree preset
        if (/\.lines\.\d+$/.test(path)) continue;
        if (/backupBody\.\d+$/.test(path)) continue; // blank lines between e-mail paragraphs
        if (path.endsWith('sep') || path.endsWith('reasonSep')) continue;
        expect(value.trim(), `${name}.${locale}.${path}`).not.toBe('');
      }
    }
  });

  it('no FR / ES copy is identical to the English value (audited allowlist only)', () => {
    const en = new Map(leaves(dict.en).map((l) => [l.path, l.value]));
    const offenders: string[] = [];
    for (const locale of ['fr', 'es'] as const) {
      for (const { path, value } of leaves(dict[locale])) {
        if (en.get(path) !== value || NON_COPY_PATH.test(path)) continue;
        if (SHARED_ALLOWLIST.has(value) || LOCALE_ALLOWLIST[locale].has(value)) continue;
        if (!/[A-Za-z]{2}/.test(value)) continue; // numbers, punctuation, emoji
        offenders.push(`${locale}.${path} = ${JSON.stringify(value)}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe('capsule 3/7-day presets never mention the 14-day countdown', () => {
  it.each(['en', 'fr', 'es'] as const)('%s', (locale) => {
    for (const c of CAPSULE_PRESETS[locale]) {
      for (const d of [3, 7] as const) {
        for (const n of presetNotesForDuration(c.key, d, locale)) {
          expect(`${n.title} ${n.message}`).not.toMatch(FOURTEEN_DAY_WORDING_BY_LOCALE[locale]);
        }
      }
    }
  });
});

const dist = resolve('dist');
const NEW_PAGES = [
  '/fr/sapin-de-noel-texte/',
  '/es/arbol-de-navidad-texto/',
  '/fr/capsule-mots-doux-saint-valentin/',
  '/es/capsula-mensajes-san-valentin/',
  '/fr/14-jours-de-mots-doux/',
  '/es/14-dias-de-mensajes-de-amor/',
];
const CTA_PAGES = ['/fr/', '/es/', '/fr/noel/', '/es/navidad/', '/fr/saint-valentin/', '/es/dia-de-san-valentin/'];

describe('built FR / ES pages: zero untranslated English UI', () => {
  if (!existsSync(join(dist, 'fr', 'sapin-de-noel-texte', 'index.html'))) {
    throw new Error('dist/ is missing: run `npm run build` before the i18n completeness tests (npm run verify does this).');
  }
  it.each(NEW_PAGES)('%s (header + main, incl. placeholders, aria-labels and the runtime JSON)', (route) => {
    const html = readFileSync(join(dist, route, 'index.html'), 'utf8');
    const header = html.match(/<header[\s\S]*?<\/header>/i)?.[0] ?? '';
    const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)![1]!;
    expect(englishLeaks(userFacingText(`${header}\n${main}`))).toEqual([]);
    // Runtime strings shipped as JSON for the client script are user-facing too.
    for (const m of main.matchAll(/<script type="application\/json" id="(?:xt|lc)-i18n">([\s\S]*?)<\/script>/g)) {
      const runtime = leaves(JSON.parse(m[1]!)).map((l) => l.value).join(' \n ');
      expect(englishLeaks(runtime), `${route} runtime JSON`).toEqual([]);
    }
  });

  it.each(CTA_PAGES)('%s CTA block is fully localized', (route) => {
    const html = readFileSync(join(dist, route, 'index.html'), 'utf8');
    const block = html.match(/<(?:aside|nav)[^>]*data-fold-(?:cta|dual)[\s\S]*?<\/(?:aside|nav)>/)![0];
    expect(englishLeaks(userFacingText(block))).toEqual([]);
  });
});
