/**
 * Text Christmas tree generator (/christmas-tree/, /fr/sapin-de-noel-texte/, /es/arbol-de-navidad-texto/) —
 * data model, presets, To/From signature formatting, and text normalization.
 * Everything here is pure and runs in Astro (build), the browser, Pages Functions (OG image) and vitest.
 * Nothing is ever stored on a server: the whole tree lives in the share link (see hash.ts).
 */
import { TREE_PRESETS_ES, TREE_PRESETS_FR } from './presets';

export type TreeLang = 'en' | 'fr' | 'es';
export const TREE_LANGS: readonly TreeLang[] = ['en', 'fr', 'es'];
export function normalizeLang(v: unknown): TreeLang {
  return v === 'fr' || v === 'es' ? v : 'en';
}

export const TREE_SCHEMA_VERSION = 1 as const;
export const LINE_COUNT = 9;
export const PRESENT_COUNT = 3;

/** Per-field caps, in user-perceived characters (grapheme clusters). */
export const LIMITS = {
  title: 40,
  subtitle: 48,
  line: 50,
  present: 14,
  to: 24,
  from: 24,
} as const;

export type PresetKey = 'warm' | 'partner' | 'family' | 'humor' | 'newyear' | 'custom';
export type LineOrder = 'length' | 'keep';

export interface TreeState {
  preset: PresetKey;
  /** Language of the signature / "For" prefix (and of the preset text). Missing in old links → 'en'. */
  lang: TreeLang;
  /** Optional recipient, shown as `For {to} · {subtitle}`. Never written into `subtitle` itself. */
  to: string;
  /** Optional sender, shown as the gold signature under the presents. */
  from: string;
  title: string;
  subtitle: string;
  /** Exactly LINE_COUNT entries (may be empty strings). */
  lines: string[];
  /** Exactly PRESENT_COUNT entries (may be empty strings). */
  presents: string[];
  /** 'length' sorts lines short → long so they form a triangle; 'keep' uses the user's order top → bottom. */
  order: LineOrder;
}

export interface PresetDefinition {
  key: PresetKey;
  label: string;
  /** One-sentence description shown in the static HTML and on the preset button. */
  description: string;
  build: (year: number) => TreeState;
}

/** Preset text as authored per locale (lang/to/from are filled in by buildPreset). */
export interface LocalizedPresetDefinition {
  key: PresetKey;
  label: string;
  description: string;
  build: (year: number) => Omit<TreeState, 'lang' | 'to' | 'from'>;
}

/** The Christmas season year: January still belongs to the previous December. */
export function christmasSeasonYear(now: Date = new Date()): number {
  return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
}

const PRESETS_EN_RAW: readonly LocalizedPresetDefinition[] = [
  {
    key: 'warm',
    label: 'Warm Wishes',
    description:
      'Gentle Christmas wishes for family and friends, from a one-word "Joy" to "Every wish on this tree is for you, all year", with Hugs, Good Health and Time Together waiting under the tree.',
    build: (year) => ({
      preset: 'warm',
      title: `Merry Christmas ${year}`,
      subtitle: 'Wishing you warmth, peace & joy',
      lines: [
        'Joy',
        'Peace',
        'Hot cocoa',
        'Warmth and light',
        'Thank you for this year',
        'Laughter around the table',
        'May your days be merry and bright',
        'Wishing you rest, love and good news',
        'Every wish on this tree is for you, all year',
      ],
      presents: ['Hugs', 'Good Health', 'Time Together'],
      order: 'length',
    }),
  },
  {
    key: 'partner',
    label: 'For My Partner',
    // Static-page copy: deliberately avoids the word the site-wide commercial-word check bans;
    // the preset data below keeps the owner's exact wording.
    description:
      'A love note in tree form for your other half, from a simple "You" and "Us" to "All I want under the tree this year is you", with Date Night, Road Trip and Forever as the presents.',
    build: () => ({
      preset: 'partner',
      title: 'My Favorite Gift Is You',
      subtitle: 'Merry Christmas, my love',
      lines: [
        'You',
        'Us',
        'Cozy nights',
        'Every laugh we share',
        'Thank you for being my home',
        'More adventures in the new year',
        'Every memory we made this year',
        'You make ordinary days feel magical',
        'All I want under the tree this year is you',
      ],
      presents: ['Date Night', 'Road Trip', 'Forever'],
      order: 'length',
    }),
  },
  {
    key: 'family',
    label: 'Family & Home',
    description:
      'A cozy tree for the whole household, from "Love" and "Family" to "Wishing our whole family a bright new year", with Family, Traditions and New Memories under the branches.',
    build: () => ({
      preset: 'family',
      title: 'Home for the Holidays',
      subtitle: 'Grateful for our family',
      lines: [
        'Love',
        'Family',
        'Cozy fireside',
        'Cookies by the tree',
        'Grateful for every moment',
        "Memories we'll keep forever",
        'Nothing beats being together again',
        'Thankful for the love under this roof',
        'Wishing our whole family a bright new year',
      ],
      presents: ['Family', 'Traditions', 'New Memories'],
      order: 'length',
    }),
  },
  {
    key: 'humor',
    label: 'Holiday Humor',
    description:
      'Light-hearted December truths, from "Nap" and "Cookies" to "All I want for Christmas is eight hours of sleep", with Sleep, Leftovers and Zero Stress as the presents.',
    build: () => ({
      preset: 'humor',
      title: 'Surviving December',
      subtitle: 'Powered by cocoa & holiday spirit',
      lines: [
        'Nap',
        'Cookies',
        'No plans',
        'Cozy socks on',
        'Out of office mode',
        'Batteries not included',
        "Calories don't count in December",
        "Still haven't wrapped a single gift",
        'All I want for Christmas is eight hours of sleep',
      ],
      presents: ['Sleep', 'Leftovers', 'Zero Stress'],
      order: 'length',
    }),
  },
  {
    key: 'newyear',
    label: '2027 New Year',
    description:
      'Hopeful wishes for the year ahead, from "Hope" and "Health" to "May 2027 bring your happiest chapter yet", with Good Luck, Peace of Mind and Big Wins as the presents.',
    build: () => ({
      preset: 'newyear',
      title: 'Hello 2027',
      subtitle: "Everything I'm wishing for you",
      lines: [
        'Hope',
        'Health',
        'Fresh start',
        'Big dreams ahead',
        'Good energy only',
        'New places to explore',
        'Courage to chase what matters',
        'Surrounded by people who love you',
        'May 2027 bring your happiest chapter yet',
      ],
      presents: ['Good Luck', 'Peace of Mind', 'Big Wins'],
      order: 'length',
    }),
  },
  {
    key: 'custom',
    label: 'Custom',
    description:
      'A blank tree: write your own title, subtitle, nine lines and three present labels, then choose whether lines are sorted short to long or kept in your order.',
    build: (year) => ({
      preset: 'custom',
      title: 'My Christmas Tree',
      subtitle: `Merry Christmas ${year}`,
      lines: Array.from({ length: LINE_COUNT }, () => ''),
      presents: Array.from({ length: PRESENT_COUNT }, () => ''),
      order: 'length',
    }),
  },
];

function withLang(defs: readonly LocalizedPresetDefinition[], lang: TreeLang): PresetDefinition[] {
  return defs.map((d) => ({ ...d, build: (year: number) => ({ ...d.build(year), lang, to: '', from: '' }) }));
}

/** English presets (button order). */
export const PRESETS: readonly PresetDefinition[] = withLang(PRESETS_EN_RAW, 'en');

/** Presets per page language. Keys and order are identical in every language. */
export const TREE_PRESETS: Readonly<Record<TreeLang, readonly PresetDefinition[]>> = {
  en: PRESETS,
  fr: withLang(TREE_PRESETS_FR, 'fr'),
  es: withLang(TREE_PRESETS_ES, 'es'),
};

/**
 * Preset ids used by earlier versions of the page (still present in shared #tree= links).
 * A shared link always carries its own title/lines/presents, so a retired id only affects which
 * preset button is highlighted after "Edit a copy": it maps to Custom, and the text renders unchanged.
 */
export const LEGACY_PRESET_IDS: Readonly<Record<string, PresetKey>> = {
  corporate: 'custom',
  tech: 'custom',
};

/** Map any wire preset id (current, retired, or garbage) onto a current PresetKey. */
export function resolvePresetId(v: unknown): PresetKey {
  if (isPresetKey(v)) return v;
  if (typeof v === 'string' && Object.prototype.hasOwnProperty.call(LEGACY_PRESET_IDS, v)) return LEGACY_PRESET_IDS[v]!;
  return 'custom';
}

export const DEFAULT_PRESET: PresetKey = 'newyear';

export function isPresetKey(v: unknown): v is PresetKey {
  return typeof v === 'string' && PRESETS.some((p) => p.key === v);
}

export function getPreset(key: PresetKey, lang: TreeLang = 'en'): PresetDefinition {
  const list = TREE_PRESETS[lang];
  return list.find((p) => p.key === key) ?? list[0]!;
}

export function buildPreset(key: PresetKey, year: number = christmasSeasonYear(), lang: TreeLang = 'en'): TreeState {
  return getPreset(key, lang).build(year);
}

// C0/C1 control characters and bidi embedding/override/isolate controls (prevents spoofed text direction).
const STRIP_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F‪-‮⁦-⁩]/g;

/** Split into grapheme clusters so we never cut an emoji (e.g. 👨‍👩‍👧) or a combining mark in half. */
export function graphemes(text: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter;
  if (Seg) return Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(text), (s) => s.segment);
  return Array.from(text);
}

/** Plain-text normalization for every user field: strip controls, flatten whitespace, trim, cap length. */
export function cleanText(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  const flat = value.replace(/[\t\r\n]+/g, ' ').replace(STRIP_RE, '').replace(/\s{2,}/g, ' ').trim();
  const g = graphemes(flat);
  return g.length > max ? g.slice(0, max).join('').trim() : flat;
}

function fixedLength(values: unknown, count: number, max: number): string[] {
  const arr = Array.isArray(values) ? values : [];
  return Array.from({ length: count }, (_, i) => cleanText(arr[i], max));
}

/** Coerce anything (form values, decoded JSON) into a safe, fully-populated TreeState. */
export function normalizeTree(input: Partial<TreeState> | null | undefined): TreeState {
  const src = input ?? {};
  return {
    preset: resolvePresetId(src.preset),
    lang: normalizeLang(src.lang),
    to: cleanRecipient(src.to),
    from: cleanSender(src.from),
    title: cleanText(src.title, LIMITS.title),
    subtitle: cleanText(src.subtitle, LIMITS.subtitle),
    lines: fixedLength(src.lines, LINE_COUNT, LIMITS.line),
    presents: fixedLength(src.presents, PRESENT_COUNT, LIMITS.present),
    order: src.order === 'keep' ? 'keep' : 'length',
  };
}

// ---------------------------------------------------------------------------------------------
// To / From signature (pure helpers shared by the SVG preview, the Canvas PNG and the OG image).
// ---------------------------------------------------------------------------------------------

/** Recipient: plain text, a typed leading "For / Pour / Para" dropped (the prefix is added on render), capped. */
export function cleanRecipient(raw: unknown): string {
  const flat = cleanText(raw, 200).replace(/^(?:for|pour|para)\s+/i, '');
  return cleanText(flat, LIMITS.to);
}

/** Sender: plain text, a typed leading "From / De la part de / De parte de" dropped, capped. */
export function cleanSender(raw: unknown): string {
  const flat = cleanText(raw, 200).replace(/^(?:from\s+|de la part d['’]\s*|de la part de\s+|de parte de\s+)/i, '');
  return cleanText(flat, LIMITS.from);
}

const TO_PREFIX: Record<TreeLang, string> = { en: 'For', fr: 'Pour', es: 'Para' };

/** `For {to} · {subtitle}` (FR `Pour`, ES `Para`); just the subtitle without a recipient. */
export function formatDisplaySubtitle(to: string, subtitle: string, lang: TreeLang): string {
  const name = cleanRecipient(to);
  if (!name) return subtitle;
  const prefix = TO_PREFIX[normalizeLang(lang)];
  return subtitle ? `${prefix} ${name} · ${subtitle}` : `${prefix} ${name}`;
}

/** First names starting with an aspirated h (no elision: « de Henri »). Everything else with h is mute (« d'Hugo »). */
const FR_ASPIRATE_H_FIRST_WORDS = new Set(['henri', 'henriette', 'henry', 'hermann', 'hilda', 'huguette', 'hamza', 'hassan', 'hatim', 'hicham', 'houda']);

/** French « de » elides to « d' » before a vowel sound or a mute h (Alex → d'Alex, Hugo → d'Hugo, Yves → d'Yves; Marie, Henri, Yann → de). */
export function shouldElideFrenchDe(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return false;
  // Semi-vowel y before a vowel (Yann, Yanis, Youssef) is a consonant sound: « de Yann ». Y + consonant (Yves): « d'Yves ».
  if (/^[yÿ][aeiouyàâäæéèêëîïôöœùûü]/i.test(trimmed)) return false;
  const firstWord = trimmed.split(/[\s'’-]+/)[0]!.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const first = firstWord[0] ?? '';
  if (first === 'h') return !FR_ASPIRATE_H_FIRST_WORDS.has(firstWord);
  return /^[aeiouy]/.test(first) || /^[æœ]/i.test(trimmed);
}

/** Default line under the presents when there is no sender. */
export const DEFAULT_SIGNATURE: Record<TreeLang, string> = {
  en: 'Warmest Holiday Wishes',
  fr: 'Meilleurs vœux de Noël',
  es: 'Con los mejores deseos',
};

/** `— From {from} —` / `— De la part de {from} —` (elided: `— De la part d'Alex —`) / `— De parte de {from} —`. */
export function formatSignature(from: string, lang: TreeLang): string {
  const l = normalizeLang(lang);
  const name = cleanSender(from);
  if (!name) return DEFAULT_SIGNATURE[l];
  if (l === 'fr') return shouldElideFrenchDe(name) ? `— De la part d'${name} —` : `— De la part de ${name} —`;
  if (l === 'es') return `— De parte de ${name} —`;
  return `— From ${name} —`;
}

/** The presets 🎲 Random Preset cycles through, in button order (Custom is never picked). */
export const RANDOM_CYCLE: readonly PresetKey[] = PRESETS.filter((p) => p.key !== 'custom').map((p) => p.key);

/** Next preset in the cycle after `current` (never `current` itself); from Custom it starts at the first preset. */
export function nextPresetKey(current: PresetKey): PresetKey {
  const i = RANDOM_CYCLE.indexOf(current);
  return RANDOM_CYCLE[(i + 1) % RANDOM_CYCLE.length]!;
}

/**
 * True when the tree lines no longer match the lines of the preset they came from (typed by hand,
 * or an edited copy of a shared tree). Random Preset asks before replacing such lines.
 */
export function linesEdited(state: Pick<TreeState, 'preset' | 'lines'> & { lang?: TreeLang }, year: number = christmasSeasonYear()): boolean {
  const base = buildPreset(state.preset, year, normalizeLang(state.lang)).lines;
  return state.lines.some((l, i) => cleanText(l, LIMITS.line) !== (base[i] ?? ''));
}

export const RANDOM_CONFIRM_MESSAGE = 'Replace your current tree text with this preset?';
