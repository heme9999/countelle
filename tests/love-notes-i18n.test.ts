/**
 * Trilingual round 1, chunk 5: native FR / ES love-note libraries, the shared creator component
 * (one script, locale posted to /api/capsules) and the four new FR / ES capsule pages (runs against dist/).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CAPSULE_PRESETS,
  FOURTEEN_DAY_WORDING_BY_LOCALE,
  PRESET_CATEGORIES,
  presetNotesForDuration,
  type PresetKey,
} from '../src/lib/capsule/presets';
import { CAPSULE_CREATOR_UI } from '../src/lib/capsule/creatorI18n';
import { CAPSULE_LIBRARY_UI, libraryDateLabel } from '../src/lib/capsule/libraryI18n';
import { countdownLine, countdownText } from '../src/pages/valentine-love-notes/_creator';
import { englishLeaks, userFacingText } from './helpers/englishLeak';

const dist = resolve('dist');
const file = (route: string) => join(dist, route, 'index.html');
if (!existsSync(file('/fr/capsule-mots-doux-saint-valentin/'))) {
  throw new Error('dist/ is missing: run `npm run build` before the love notes i18n tests (npm run verify does this).');
}
const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const flat = (s: string) => s.replace(/\s+/g, ' ').trim();
const textOf = (html: string) => flat(decode(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')));
const headings = (html: string, tag: string) => [...html.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'gi'))].map((m) => textOf(m[1]!));
const KEYS: PresetKey[] = ['sweet', 'funny', 'long-distance', 'coupons'];

describe('localized love-note presets', () => {
  it('every locale has the same 4 categories × 14 notes, in the same order', () => {
    for (const locale of ['en', 'fr', 'es'] as const) {
      expect(CAPSULE_PRESETS[locale].map((c) => c.key)).toEqual(KEYS);
      for (const c of CAPSULE_PRESETS[locale]) {
        expect(c.notes).toHaveLength(14);
        for (const n of c.notes) {
          expect(n.title.trim()).not.toBe('');
          expect(n.message.trim()).not.toBe('');
          expect(n.message.length).toBeLessThanOrEqual(500);
          expect(n.title.length).toBeLessThanOrEqual(80);
        }
      }
    }
    expect(CAPSULE_PRESETS.en).toBe(PRESET_CATEGORIES);
  });

  it('uses the owner’s category names', () => {
    expect(CAPSULE_PRESETS.fr.map((c) => c.label)).toEqual(['Romantique', 'Complicité & Humour', 'À Distance', 'Bons pour un Rendez-vous']);
    expect(CAPSULE_PRESETS.es.map((c) => c.label)).toEqual(['Romántico', 'Divertido', 'A Distancia', 'Vales para Citas']);
  });

  it('FR / ES notes are written natively: no note equals its English counterpart, no English words, no commercial gift words', () => {
    for (const locale of ['fr', 'es'] as const) {
      CAPSULE_PRESETS[locale].forEach((c, ci) => {
        c.notes.forEach((n, i) => {
          const en = PRESET_CATEGORIES[ci]!.notes[i]!;
          expect(n.message).not.toBe(en.message);
          // Audited loanwords that are the natural word in French / Spanish too.
          if (!['Massage', 'Playlist'].includes(n.title)) expect(n.title).not.toBe(en.title);
          expect(`${n.title} ${n.message}`).not.toMatch(/\b(the|you|and|love|Valentine's|Happy)\b/);
          expect(`${n.title} ${n.message}`).not.toMatch(/\b(cadeaux?|regalos?)\b/i);
        });
      });
    }
  });

  it('3- and 7-day sets have the right length and never mention the 14-day countdown, in every language', () => {
    for (const locale of ['en', 'fr', 'es'] as const) {
      for (const key of KEYS) {
        expect(presetNotesForDuration(key, 14, locale)).toHaveLength(14);
        for (const d of [3, 7] as const) {
          const set = presetNotesForDuration(key, d, locale);
          expect(set).toHaveLength(d);
          for (const n of set) expect(`${n.title} ${n.message}`, `${locale}/${key}/${d}`).not.toMatch(FOURTEEN_DAY_WORDING_BY_LOCALE[locale]);
        }
      }
    }
  });

  it('the 14-day sets do use the 14-day wording the guard looks for (so the guard is meaningful)', () => {
    for (const locale of ['fr', 'es'] as const) {
      const all = CAPSULE_PRESETS[locale].flatMap((c) => c.notes.map((n) => `${n.title} ${n.message}`)).join(' ');
      expect(all).toMatch(FOURTEEN_DAY_WORDING_BY_LOCALE[locale]);
    }
  });

  it('French notes use non-breaking spaces before high punctuation and inside guillemets', () => {
    for (const c of CAPSULE_PRESETS.fr) {
      for (const n of c.notes) {
        expect(n.message).not.toMatch(/ [:;!?»]/);
        expect(n.message).not.toMatch(/« /);
      }
    }
  });
});

describe('creator dictionary', () => {
  it('EN countdown copy in the dictionary matches the original English helper', () => {
    for (const d of [new Date(2027, 0, 1), new Date(2027, 1, 13), new Date(2027, 1, 14), new Date(2027, 1, 20)]) {
      expect(countdownLine(d, CAPSULE_CREATOR_UI.en.rt.countdown)).toBe(countdownText(d));
    }
  });

  it('FR / ES countdown lines are localized', () => {
    expect(countdownLine(new Date(2027, 0, 1), CAPSULE_CREATOR_UI.fr.rt.countdown)).toMatch(/^Plus que 44 jours avant la Saint-Valentin/);
    expect(countdownLine(new Date(2027, 0, 1), CAPSULE_CREATOR_UI.es.rt.countdown)).toMatch(/^Faltan 44 días para San Valentín/);
  });

  it('library date labels read naturally', () => {
    expect(libraryDateLabel('en', 1)).toBe('Monday, February 1');
    expect(libraryDateLabel('fr', 1)).toBe('Lundi 1er février');
    expect(libraryDateLabel('fr', 14)).toBe('Dimanche 14 février');
    expect(libraryDateLabel('es', 12)).toBe('Viernes 12 de febrero');
    expect(CAPSULE_LIBRARY_UI.en.headings.coupons).toBe('Date Night Coupons Love Notes');
  });

  it('the shared creator script posts the page locale and reads all copy from #lc-i18n', () => {
    const src = readFileSync(resolve('src/components/CapsuleCreatorTool.astro'), 'utf8');
    expect(src).toContain('locale: lang,');
    expect(src).toContain("JSON.parse($('lc-i18n').textContent");
    expect(src).toContain('presetNotesForDuration(cat.key as PresetKey, duration(), lang)');
    expect(src).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  });
});

const PAGES = [
  {
    lang: 'fr',
    route: '/fr/capsule-mots-doux-saint-valentin/',
    group: ['/valentine-love-notes/', '/fr/capsule-mots-doux-saint-valentin/', '/es/capsula-mensajes-san-valentin/'],
    title: 'Capsule de Mots Doux — Saint-Valentin 2027 (En ligne, sans impression)',
    h1: 'Capsule de Mots Doux — Saint-Valentin 2027 (En ligne, sans impression)',
    minWords: 600,
  },
  {
    lang: 'es',
    route: '/es/capsula-mensajes-san-valentin/',
    group: ['/valentine-love-notes/', '/fr/capsule-mots-doux-saint-valentin/', '/es/capsula-mensajes-san-valentin/'],
    title: 'Cápsula de Mensajes de Amor — San Valentín 2027 (Online, sin imprimir)',
    h1: 'Cápsula de Mensajes de Amor — San Valentín 2027 (Online, sin imprimir)',
    minWords: 600,
  },
  {
    lang: 'fr',
    route: '/fr/14-jours-de-mots-doux/',
    group: ['/14-days-of-love-notes/', '/fr/14-jours-de-mots-doux/', '/es/14-dias-de-mensajes-de-amor/'],
    title: '14 Jours de Mots Doux — Saint-Valentin 2027 (56 Modèles)',
    h1: '14 Jours de Mots Doux pour la Saint-Valentin 2027',
    minWords: 1000,
  },
  {
    lang: 'es',
    route: '/es/14-dias-de-mensajes-de-amor/',
    group: ['/14-days-of-love-notes/', '/fr/14-jours-de-mots-doux/', '/es/14-dias-de-mensajes-de-amor/'],
    title: '14 Días de Mensajes de Amor — San Valentín 2027 (56 Ideas)',
    h1: '14 Días de Mensajes de Amor para San Valentín 2027',
    minWords: 1000,
  },
] as const;

describe.each(PAGES)('$route', ({ lang, route, group, title, h1, minWords }) => {
  const html = readFileSync(file(route), 'utf8');
  const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)![1]!;
  const header = html.match(/<header[\s\S]*?<\/header>/i)?.[0] ?? '';

  it('has the planned title / h1, html lang, canonical and symmetric hreflang', () => {
    expect(decode(html.match(/<title>([^<]*)<\/title>/)![1]!)).toBe(title);
    expect(headings(html, 'h1')).toEqual([h1]);
    expect(html).toContain(`<html lang="${lang}"`);
    expect(html).toContain(`<link rel="canonical" href="https://countelle.com${route}"`);
    expect(html).not.toMatch(/name="robots"/i);
    const [en, fr, es] = group;
    for (const [hl, href] of [['en', en], ['fr', fr], ['es', es], ['x-default', en]]) {
      expect(html).toContain(`<link rel="alternate" hreflang="${hl}" href="https://countelle.com${href}">`);
    }
  });

  it('shows zero untranslated English UI in <header> and <main>', () => {
    expect(englishLeaks(userFacingText(`${header}\n${main}`))).toEqual([]);
  });

  it('has enough native prose and an FAQ matching its FAQPage JSON-LD', () => {
    expect(textOf(main).split(/\s+/).filter(Boolean).length).toBeGreaterThanOrEqual(minWords);
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]!));
    const faq = schemas.find((s) => s['@type'] === 'FAQPage');
    expect(faq.inLanguage).toBe(lang);
    expect(faq.mainEntity.length).toBe((html.match(/<details\b/g) ?? []).length);
    expect(html).not.toMatch(/adsbygoogle|googlesyndication/i);
  });
});

describe.each([
  ['fr', '/fr/capsule-mots-doux-saint-valentin/'],
  ['es', '/es/capsula-mensajes-san-valentin/'],
] as const)('%s creator page', (lang, route) => {
  const html = readFileSync(file(route), 'utf8');
  const ui = CAPSULE_CREATOR_UI[lang];

  it('renders the shared tool in its language, defaulting to the free 3-day capsule', () => {
    expect(html).toContain(`data-lang="${lang}"`);
    const checked = html.match(/<input[^>]*name="lc-duration"[^>]*>/gi)!.filter((t) => /\schecked\b/.test(t));
    expect(checked).toHaveLength(1);
    expect(checked[0]).toContain('value="3"');
    expect(headings(html, 'h2').slice(0, 4)).toEqual([ui.step1, ui.step2, ui.step3, ui.step4].map(flat));
    const runtime = JSON.parse(html.match(/<script type="application\/json" id="lc-i18n">([\s\S]*?)<\/script>/)![1]!);
    expect(runtime).toEqual(JSON.parse(JSON.stringify(ui.rt)));
    for (const c of CAPSULE_PRESETS[lang].filter((x) => x.key !== 'coupons')) {
      expect(html).toMatch(new RegExp(`data-preset="${c.key}"[^>]*>${c.label.replace(/&/g, '&amp;')}</button>`));
    }
    expect(textOf(html)).toContain(lang === 'fr' ? '9,99 $' : '9,99 US$');
  });
});

describe.each([
  ['fr', '/fr/14-jours-de-mots-doux/', '/fr/capsule-mots-doux-saint-valentin/'],
  ['es', '/es/14-dias-de-mensajes-de-amor/', '/es/capsula-mensajes-san-valentin/'],
] as const)('%s library page', (lang, route, creator) => {
  const html = readFileSync(file(route), 'utf8');
  const text = textOf(html);

  it('lists all 56 notes in static HTML with same-language #preset links (no ?preset=)', () => {
    let found = 0;
    for (const c of CAPSULE_PRESETS[lang]) for (const n of c.notes) if (text.includes(flat(n.message))) found++;
    expect(found).toBe(56);
    for (const key of KEYS) expect(html).toContain(`href="${creator}#preset=${key}&amp;days=14"`);
    expect(html).not.toContain('?preset=');
    expect(html).not.toContain('href="/valentine-love-notes/#preset');
  });
});
