/**
 * Text Christmas tree generator (/christmas-tree/) — data model, presets, and text normalization.
 * Everything here is pure and runs in Astro (build), the browser, and vitest.
 * Nothing is ever sent to a server: the whole tree lives in the URL hash (see hash.ts).
 */

export const TREE_SCHEMA_VERSION = 1 as const;
export const LINE_COUNT = 9;
export const PRESENT_COUNT = 3;

/** Per-field caps, in user-perceived characters (grapheme clusters). */
export const LIMITS = {
  title: 40,
  subtitle: 48,
  line: 44,
  present: 14,
} as const;

export type PresetKey = 'corporate' | 'warm' | 'tech' | 'custom';
export type LineOrder = 'length' | 'keep';

export interface TreeState {
  preset: PresetKey;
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

/** The Christmas season year: January still belongs to the previous December. */
export function christmasSeasonYear(now: Date = new Date()): number {
  return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
}

export const PRESETS: readonly PresetDefinition[] = [
  {
    key: 'corporate',
    label: 'Corporate Survival',
    description:
      'Nine office catchphrases, from a one-word "Yes" to "Looking forward to circling back next year", with Bonus, PTO and On-Time Exit waiting under the tree.',
    build: (year) => ({
      preset: 'corporate',
      title: 'Corporate Holiday Tree',
      subtitle: `Merry Christmas ${year}`,
      lines: [
        'Yes',
        'Noted',
        'Quick sync?',
        'Per my last email',
        "Let's take this offline",
        'Can we put a pin in it?',
        'Circling back on this one',
        "Let's align before the holidays",
        'Looking forward to circling back next year',
      ],
      presents: ['Bonus', 'PTO', 'On-Time Exit'],
      order: 'length',
    }),
  },
  {
    key: 'warm',
    label: 'Warm Wishes',
    description:
      'Gentle Christmas wishes for family, a partner or old friends — joy, peace and a seat at the table — with Hugs, Cookies and Time Together as the presents.',
    build: (year) => ({
      preset: 'warm',
      title: 'Our Family Christmas Tree',
      subtitle: `With love, Christmas ${year}`,
      lines: [
        'Joy',
        'Peace',
        'Hot cocoa',
        'Home for the holidays',
        'Thank you for this year',
        'Laughter around the table',
        'May your days be merry and bright',
        'Wishing you warmth, rest and good news',
        'Every wish on this tree is for you, all year',
      ],
      presents: ['Hugs', 'Cookies', 'Time Together'],
      order: 'length',
    }),
  },
  {
    key: 'tech',
    label: 'Tech & Dev',
    description:
      'Developer one-liners from "LGTM" and "Works locally" down to "No Friday deployments, please", with Zero Bugs, No On-Call and Green CI as the presents.',
    build: (year) => ({
      preset: 'tech',
      title: 'Dev Team Holiday Tree',
      subtitle: `Merry Christmas ${year}`,
      lines: [
        'LGTM',
        'Ship it',
        'Works locally',
        "It's a feature",
        'Rebase and pray',
        'Just one more commit',
        'Did you clear the cache?',
        'Merge conflicts resolved',
        'No Friday deployments, please',
      ],
      presents: ['Zero Bugs', 'No On-Call', 'Green CI'],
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

export const DEFAULT_PRESET: PresetKey = 'corporate';

export function isPresetKey(v: unknown): v is PresetKey {
  return typeof v === 'string' && PRESETS.some((p) => p.key === v);
}

export function getPreset(key: PresetKey): PresetDefinition {
  return PRESETS.find((p) => p.key === key) ?? PRESETS[0]!;
}

export function buildPreset(key: PresetKey, year: number = christmasSeasonYear()): TreeState {
  return getPreset(key).build(year);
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
    preset: isPresetKey(src.preset) ? src.preset : 'custom',
    title: cleanText(src.title, LIMITS.title),
    subtitle: cleanText(src.subtitle, LIMITS.subtitle),
    lines: fixedLength(src.lines, LINE_COUNT, LIMITS.line),
    presents: fixedLength(src.presents, PRESENT_COUNT, LIMITS.present),
    order: src.order === 'keep' ? 'keep' : 'length',
  };
}
