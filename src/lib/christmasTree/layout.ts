/**
 * Pure layout for the text Christmas tree: poster geometry, the 9 tier widths, line ordering,
 * and text fitting (auto-shrink, then ellipsis) against an injectable text-measure function.
 * The browser passes a Canvas `measureText` based measure; tests pass a deterministic mock.
 */
import { LIMITS, LINE_COUNT, graphemes, type LineOrder } from './model';

export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1440;
export const CENTER_X = POSTER_WIDTH / 2;

export type FontRole = 'title' | 'subtitle' | 'line' | 'present' | 'brand' | 'signature' | 'year';

const SERIF = 'Georgia, "Times New Roman", "Songti SC", "Noto Serif CJK SC", "Hiragino Mincho ProN", serif';
const SANS =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans", "Noto Sans CJK SC", "Noto Sans JP", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';

export const FONTS: Record<FontRole, { style: 'normal' | 'italic'; weight: number; family: string }> = {
  title: { style: 'normal', weight: 700, family: SERIF },
  subtitle: { style: 'italic', weight: 400, family: SERIF },
  line: { style: 'normal', weight: 600, family: SANS },
  present: { style: 'normal', weight: 700, family: SANS },
  brand: { style: 'normal', weight: 500, family: SANS },
  signature: { style: 'italic', weight: 600, family: SERIF },
  /** Big lining-figure year on the New Year wish card (Georgia's old-style 7 would drop below the baseline). */
  year: { style: 'normal', weight: 700, family: 'Didot, "Bodoni 72", "Bodoni MT", "Times New Roman", Times, serif' },
};

/** CSS / Canvas font shorthand for a role at a pixel size. */
export function fontString(role: FontRole, size: number): string {
  const f = FONTS[role];
  return `${f.style === 'italic' ? 'italic ' : ''}${f.weight} ${size}px ${f.family}`;
}

/** Returns the rendered width (px) of `text` at `size` px in the given font role. */
export type MeasureFn = (text: string, size: number, role: FontRole) => number;

const WIDE_RE = /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]|\p{Extended_Pictographic}/u;

/**
 * Deterministic width estimate (used for build-time SVG and as the sorting fallback):
 * CJK / full-width / emoji ≈ 1em, everything else ≈ 0.56em (0.6em for the serif title).
 */
export const estimateMeasure: MeasureFn = (text, size, role) => {
  const narrow = role === 'title' || role === 'signature' ? 0.6 : 0.56;
  let em = 0;
  for (const g of graphemes(text)) em += WIDE_RE.test(g) ? 1 : g === ' ' ? 0.28 : narrow;
  return em * size;
};

export interface Tier {
  index: number;
  yTop: number;
  yBottom: number;
  /** Width of the green band at its top and bottom edge. */
  topWidth: number;
  bottomWidth: number;
  /** Text baseline. */
  baseline: number;
  /** Max text width: the band's mean width minus room for the fairy lights on both sides. */
  textWidth: number;
}

export const CROWN_TOP = 376;
export const CROWN_BOTTOM = 1060;
const TOP_BAND_WIDTH = 150;
const BAND_STEP = 88;
const BAND_FLARE = 120;
const SIDE_PAD = 46;

export const LINE_FONT = { max: 44, min: 18 };
export const TITLE_FONT = { max: 84, min: 34, width: 960 };
export const SUBTITLE_FONT = { max: 38, min: 20, width: 900 };
export const PRESENT_FONT = { max: 32, min: 14 };
/** Gold signature line centered under the presents. */
export const SIGNATURE_FONT = { max: 40, min: 22, width: 920 };
export const SIGNATURE_Y = 1358;
/** Low-contrast brand watermark at the very bottom edge (≈ 21 px below the signature in the ~440 px web preview). */
export const WATERMARK_Y = 1412;
export const WATERMARK_SIZE = 26;
export const WATERMARK_TEXT = 'countelle.com';

export function buildTiers(count: number = LINE_COUNT): Tier[] {
  const h = (CROWN_BOTTOM - CROWN_TOP) / count;
  return Array.from({ length: count }, (_, i) => {
    const topWidth = TOP_BAND_WIDTH + i * BAND_STEP;
    const bottomWidth = topWidth + BAND_FLARE;
    const yTop = CROWN_TOP + i * h;
    return {
      index: i,
      yTop,
      yBottom: yTop + h,
      topWidth,
      bottomWidth,
      baseline: yTop + h * 0.66,
      textWidth: (topWidth + bottomWidth) / 2 - SIDE_PAD * 2,
    };
  });
}

/**
 * Order lines for the crown. 'length' = stable sort short → long by measured width (so the text forms a
 * triangle; ties keep the user's order); 'keep' = the user's order top → bottom.
 */
export function orderLines(lines: readonly string[], order: LineOrder, measure: MeasureFn = estimateMeasure): string[] {
  if (order === 'keep') return [...lines];
  return lines
    .map((text, i) => ({ text, i, w: text ? measure(text, 100, 'line') : 0 }))
    .sort((a, b) => a.w - b.w || a.i - b.i)
    .map((x) => x.text);
}

export interface FittedText {
  text: string;
  size: number;
  width: number;
  truncated: boolean;
}

/**
 * Largest font size in [min, max] at which `text` fits `maxWidth`. If it does not fit even at `min`,
 * graphemes are dropped from the end and an ellipsis appended until it does. Never exceeds maxWidth.
 */
export function fitText(
  text: string,
  maxWidth: number,
  measure: MeasureFn,
  role: FontRole,
  bounds: { max: number; min: number },
): FittedText {
  if (!text) return { text: '', size: bounds.max, width: 0, truncated: false };
  let size = bounds.max;
  let width = measure(text, size, role);
  if (width > maxWidth) {
    // Width scales ~linearly with size: jump close, then step down to absorb rounding / kerning.
    size = Math.max(bounds.min, Math.floor((bounds.max * maxWidth) / width));
    width = measure(text, size, role);
    while (width > maxWidth && size > bounds.min) {
      size -= 1;
      width = measure(text, size, role);
    }
  }
  if (width <= maxWidth) return { text, size, width, truncated: false };
  const g = graphemes(text);
  for (let n = g.length - 1; n > 0; n--) {
    const candidate = `${g.slice(0, n).join('').trimEnd()}…`;
    const w = measure(candidate, size, role);
    if (w <= maxWidth) return { text: candidate, size, width: w, truncated: true };
  }
  return { text: '…', size, width: measure('…', size, role), truncated: true };
}

export interface CrownLine extends FittedText {
  tier: Tier;
  source: string;
}

/** Full crown layout: ordered lines, each fitted to its own tier width. */
export function layoutCrown(lines: readonly string[], order: LineOrder, measure: MeasureFn): CrownLine[] {
  const tiers = buildTiers(LINE_COUNT);
  const ordered = orderLines(lines, order, measure);
  return tiers.map((tier, i) => {
    const source = ordered[i] ?? '';
    return { ...fitText(source, tier.textWidth, measure, 'line', LINE_FONT), tier, source };
  });
}

export interface PresentBox {
  cx: number;
  width: number;
  height: number;
  top: number;
  bottom: number;
  body: string;
  shade: string;
  /** Label tag area. */
  tag: { x: number; y: number; w: number; h: number };
  label: FittedText;
  labelBaseline: number;
}

/** Ground line under the presents (lifted from 1300 so the signature fits between presents and watermark). */
export const GROUND_Y = 1276;

export function layoutPresents(labels: readonly string[], measure: MeasureFn): PresentBox[] {
  const specs = [
    { cx: 292, width: 220, height: 132, body: '#c0392b', shade: '#7f1d1d' },
    { cx: 540, width: 244, height: 158, body: '#1f7a57', shade: '#0f4a35' },
    { cx: 788, width: 220, height: 122, body: '#2f55a4', shade: '#1b3168' },
  ];
  return specs.map((s, i) => {
    const top = GROUND_Y - s.height;
    const tagH = 46;
    const tag = { x: s.cx - (s.width - 22) / 2, y: GROUND_Y - tagH - 16, w: s.width - 22, h: tagH };
    const label = fitText(labels[i] ?? '', tag.w - 16, measure, 'present', PRESENT_FONT);
    return { ...s, top, bottom: GROUND_Y, tag, label, labelBaseline: tag.y + tag.h / 2 + label.size * 0.36 };
  });
}

/**
 * Soft, reference-only character counters in the editor ("18/36"). Tier i comfortably holds about
 * textWidth / (0.56em × 28px) characters of the line font before it starts shrinking; presents about 12 at ~22px.
 * Nothing truncates at these numbers: the hard caps stay LIMITS.line / LIMITS.present (maxlength) and fitText's
 * shrink-then-ellipsis protects the poster layout.
 */
export const RECOMMENDED_LINE_LENGTHS: readonly number[] = buildTiers(LINE_COUNT).map((t) => Math.min(LIMITS.line, Math.round(t.textWidth / (0.56 * 28))));
export const RECOMMENDED_PRESENT_LENGTH = 12;
