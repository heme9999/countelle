/**
 * Trilingual round 1 completeness gate (plan §2.2):
 * 1. every dictionary has the same keys / array lengths in en, fr and es, with no empty strings;
 * 2. no FR / ES value is a copy of the English one, except an audited allowlist of proper nouns / formats;
 * 3. every built /fr/* and /es/* page shows zero English UI anywhere in the rendered document (<title>, header, main,
 *    footer, and placeholder / aria-label / title / alt / value attributes): the denylist + every English footer / nav
 *    label + a generic English function-word scan, with a small allowlist of brand and proper nouns;
 * 4. 3- and 7-day capsule presets never use 14-day wording in any language.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TREE_UI } from '../src/lib/christmasTree/i18n';
import { TREE_PRESETS } from '../src/lib/christmasTree/model';
import { CARD_UI } from '../src/lib/newYearCard/i18n';
import { CARD_DEFAULT_SIGNATURE, CARD_DEFAULT_TEXT, CARD_PRESETS } from '../src/lib/newYearCard/model';
import { CAPSULE_CREATOR_UI } from '../src/lib/capsule/creatorI18n';
import { CAPSULE_LIBRARY_UI } from '../src/lib/capsule/libraryI18n';
import { CAPSULE_PRESETS, FOURTEEN_DAY_WORDING_BY_LOCALE, presetNotesForDuration } from '../src/lib/capsule/presets';
import { HOME_TOOLS_UI } from '../src/lib/homeToolsI18n';
import { FOLD_CTA_UI } from '../src/lib/foldCtaI18n';
import { CAPSULE_RUNTIME_UI } from '../public/capsule/capsule-i18n.js';
import { englishLeaks, userFacingText } from './helpers/englishLeak';
import { FOOTER_COUNTDOWN_LABELS, FOOTER_GUIDE_LABELS } from '../src/lib/footerI18n';
import { LOCALE_COPY } from '../src/lib/i18n';
import { QUIZ_QUESTIONS, QUIZ_UI } from '../src/lib/couplesQuiz/model';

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
  CARD_UI,
  CARD_PRESETS: CARD_PRESETS as unknown as Dict,
  CARD_DEFAULT_TEXT,
  CARD_DEFAULT_SIGNATURE,
  QUIZ_UI: QUIZ_UI as unknown as Dict,
  QUIZ_QUESTIONS: QUIZ_QUESTIONS as unknown as Dict,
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
  '/fr/carte-de-voeux-2027/',
  '/es/tarjeta-ano-nuevo-2027/',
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
    for (const m of main.matchAll(/<script type="application\/json" id="(?:xt|lc|ny)-i18n">([\s\S]*?)<\/script>/g)) {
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

/** Every built page under dist/fr and dist/es (index.html files), as routes. */
function localizedRoutes(): string[] {
  const out: string[] = [];
  const walk = (dir: string, route: string) => {
    for (const name of readdirSync(dir)) {
      if (statSync(join(dir, name)).isDirectory()) walk(join(dir, name), `${route}${name}/`);
      else if (name === 'index.html') out.push(route);
    }
  };
  walk(join(dist, 'fr'), '/fr/');
  walk(join(dist, 'es'), '/es/');
  return out.sort();
}

/** Brand names, proper nouns and codes that legitimately appear in English on FR / ES pages (audited). */
const PROPER_NOUNS = [
  'IAB Transparency and Consent Framework',
  'Your Online Choices',
  'Cloudflare Web Analytics',
  'Google AdSense',
  'Countelle',
  'WhatsApp',
  'Halloween',
  'Juneteenth',
];
/** The English footer / nav labels (and a generic set of English-only function words) must never show on FR / ES. */
const ENGLISH_LABELS = [
  ...Object.values(FOOTER_COUNTDOWN_LABELS).map((l) => l.en),
  ...Object.values(FOOTER_GUIDE_LABELS).map((l) => l.en),
  ...Object.values(LOCALE_COPY.en).filter((v): v is string => typeof v === 'string' && /^[A-Z][A-Za-z' .&]+$/.test(v)),
].filter((l) => !PROPER_NOUNS.includes(l) && !['FAQ', 'Contact', 'en'].includes(l)); // FR / ES spell these the same
const ENGLISH_WORD_RE =
  /(?<![A-Za-zÀ-ÿ'’-])(the|and|of|your|you|with|for|how|are|is|this|that|my|our|from|will|day|days|holidays?|link|share|copy|download|create|free|home|about|policy|privacy|terms|skip|content)(?![A-Za-zÀ-ÿ'’-])/gi;

/** <title> + whole <body> (header, main, footer) as visible text + user-facing attribute values, proper nouns removed. */
function documentText(html: string): string {
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)![1]!;
  const values = [...body.replace(/<script[\s\S]*?<\/script>/gi, ' ').matchAll(/\svalue="([^"]*)"/g)].map((m) => m[1]!);
  let text = userFacingText(`<p>${title}</p>\n${body}\n${values.join(' \n ')}`);
  for (const noun of PROPER_NOUNS) text = text.split(noun).join(' ');
  return text;
}

describe('built FR / ES pages: zero English UI in the whole rendered document (header + main + footer + attributes)', () => {
  const routes = localizedRoutes();
  it('finds every FR / ES page', () => {
    expect(routes.length).toBeGreaterThanOrEqual(20);
  });

  it.each(routes)('%s', (route) => {
    const html = readFileSync(join(dist, route, 'index.html'), 'utf8');
    const text = documentText(html);
    expect(englishLeaks(text), 'denylisted English UI').toEqual([]);
    const labelLeaks = ENGLISH_LABELS.filter((l) =>
      new RegExp(`(^|[^A-Za-zÀ-ÿ])${l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^A-Za-zÀ-ÿ])`).test(text),
    );
    expect(labelLeaks, 'English footer / nav labels').toEqual([]);
    const words = [...text.matchAll(ENGLISH_WORD_RE)].map((m) => text.slice(Math.max(0, m.index! - 30), m.index! + 30));
    expect(words, 'English words in context').toEqual([]);
  });

  it('the footer of every FR / ES page still links all of its own-language pages', () => {
    for (const route of routes) {
      const footer = readFileSync(join(dist, route, 'index.html'), 'utf8').match(/<footer[\s\S]*?<\/footer>/)![0];
      const own = routes.filter((r) => r.startsWith(route.slice(0, 4)));
      for (const r of own) expect(footer, `${route} → ${r}`).toContain(`href="${r}"`);
    }
  });
});
