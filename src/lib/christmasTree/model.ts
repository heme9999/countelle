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
  line: 50,
  present: 14,
} as const;

export type PresetKey = 'warm' | 'partner' | 'humor' | 'custom';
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

export const DEFAULT_PRESET: PresetKey = 'warm';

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
    preset: resolvePresetId(src.preset),
    title: cleanText(src.title, LIMITS.title),
    subtitle: cleanText(src.subtitle, LIMITS.subtitle),
    lines: fixedLength(src.lines, LINE_COUNT, LIMITS.line),
    presents: fixedLength(src.presents, PRESENT_COUNT, LIMITS.present),
    order: src.order === 'keep' ? 'keep' : 'length',
  };
}
