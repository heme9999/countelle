/**
 * 1080×1440 New Year wish poster as a renderer-agnostic scene (gradients + primitives), drawn by the shared
 * renderers in ../christmasTree/render.ts: live SVG preview, build-time static SVG and the Canvas PNG all draw this
 * exact scene, so they always match. User text only ever appears in `text` primitives as plain strings.
 *
 * Look: midnight gradient (#070b19 → #0d152e → #060913), gold star dust and thin firework trails; a glowing
 * champagne-gold "2027" with halo and star glints; title + subtitle; seven wishes on thin gold-bordered marquee
 * cards; three gold badges; the gold signature and a small countelle.com watermark. No seasonal winter imagery.
 */
import { fitText, fontString, type FittedText, type MeasureFn } from '../christmasTree/layout';
import type { GradientDef, Primitive, RenderableScene } from '../christmasTree/scene';
import { CARD_YEAR, formatCardSignature, formatCardSubtitle, normalizeCard, type CardLang, type CardState } from './model';

export { fontString };
export type { MeasureFn };

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1440;
const CX = CARD_WIDTH / 2;

export const YEAR_FONT = { size: 236 };
export const TITLE_FONT = { max: 66, min: 30, width: 940 };
export const SUBTITLE_FONT = { max: 34, min: 18, width: 920 };
export const WISH_FONT = { max: 36, min: 18 };
export const BADGE_FONT = { max: 27, min: 14 };
export const SIGNATURE_FONT = { max: 42, min: 22, width: 900 };

const WISH_AREA = { top: 582, bottom: 1160 };
const WISH_CARD = { x: 140, w: 800, h: 66, gap: 16, pad: 74 };
const BADGE = { y: 1198, w: 262, h: 62, cxs: [252, 540, 828] };
const SIGNATURE_Y = 1342;
const WATERMARK_Y = 1408;
export const CARD_WATERMARK = 'countelle.com';

export interface CardScene extends RenderableScene {
  title: FittedText;
  subtitle: FittedText;
  wishes: FittedText[];
  badges: FittedText[];
  signature: FittedText;
}

const LABEL: Record<CardLang, { card: string; wishes: string; colon: string }> = {
  en: { card: 'New Year wish card', wishes: 'Wishes', colon: ':' },
  fr: { card: 'Carte de vœux du Nouvel An', wishes: 'Vœux', colon: '\u00A0:' },
  es: { card: 'Tarjeta de deseos de Año Nuevo', wishes: 'Deseos', colon: ':' },
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Four-point star glint. */
function glintPath(cx: number, cy: number, s: number): string {
  const q = s * 0.18;
  return `M${r1(cx)} ${r1(cy - s)} Q${r1(cx + q)} ${r1(cy - q)} ${r1(cx + s)} ${r1(cy)} Q${r1(cx + q)} ${r1(cy + q)} ${r1(cx)} ${r1(cy + s)} Q${r1(cx - q)} ${r1(cy + q)} ${r1(cx - s)} ${r1(cy)} Q${r1(cx - q)} ${r1(cy - q)} ${r1(cx)} ${r1(cy - s)} Z`;
}

function roundRectPath(x: number, y: number, w: number, h: number, r: number): string {
  return `M${r1(x + r)} ${r1(y)} L${r1(x + w - r)} ${r1(y)} A${r} ${r} 0 0 1 ${r1(x + w)} ${r1(y + r)} L${r1(x + w)} ${r1(y + h - r)} A${r} ${r} 0 0 1 ${r1(x + w - r)} ${r1(y + h)} L${r1(x + r)} ${r1(y + h)} A${r} ${r} 0 0 1 ${r1(x)} ${r1(y + h - r)} L${r1(x)} ${r1(y + r)} A${r} ${r} 0 0 1 ${r1(x + r)} ${r1(y)} Z`;
}

/** A thin firework burst: curved rays fading outwards with a spark at each tip. */
function firework(items: Primitive[], cx: number, cy: number, radius: number, rays: number, color: string, rand: () => number) {
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + rand() * 0.15;
    const inner = radius * (0.18 + rand() * 0.1);
    const outer = radius * (0.78 + rand() * 0.22);
    const bend = 0.12;
    const x0 = cx + Math.cos(a) * inner;
    const y0 = cy + Math.sin(a) * inner;
    const x1 = cx + Math.cos(a) * outer;
    const y1 = cy + Math.sin(a) * outer + outer * 0.08;
    const mx = cx + Math.cos(a + bend) * ((inner + outer) / 2);
    const my = cy + Math.sin(a + bend) * ((inner + outer) / 2);
    items.push({ k: 'path', d: `M${r1(x0)} ${r1(y0)} Q${r1(mx)} ${r1(my)} ${r1(x1)} ${r1(y1)}`, stroke: color, strokeWidth: 1.6, opacity: 0.42, cls: 'ny-trail', delay: r1(rand() * 3) });
    items.push({ k: 'circle', cx: r1(x1), cy: r1(y1), r: r1(1.8 + rand() * 1.6), fill: color, opacity: 0.75, glow: { color, blur: 8 } });
  }
}

export function buildCardScene(input: CardState, measure: MeasureFn): CardScene {
  const state = normalizeCard(input);
  const items: Primitive[] = [];
  const gradients: GradientDef[] = [
    { id: 'ny-bg', type: 'linear', coords: [0, 0, 0, CARD_HEIGHT], stops: [[0, '#070b19'], [0.5, '#0d152e'], [1, '#060913']] },
    { id: 'ny-halo', type: 'radial', coords: [CX, 270, 420], stops: [[0, 'rgba(247,215,140,0.30)'], [0.55, 'rgba(247,215,140,0.08)'], [1, 'rgba(247,215,140,0)']] },
    { id: 'ny-year', type: 'linear', coords: [0, 130, 0, 330], stops: [[0, '#fff6d8'], [0.45, '#f3d48a'], [0.8, '#d9a948'], [1, '#b8862b']] },
    { id: 'ny-badge', type: 'linear', coords: [0, BADGE.y, 0, BADGE.y + BADGE.h], stops: [[0, '#f8dd94'], [1, '#c99a3a']] },
    { id: 'ny-sig', type: 'linear', coords: [0, SIGNATURE_Y - 36, 0, SIGNATURE_Y + 6], stops: [[0, '#fff2c6'], [0.5, '#f0cf73'], [1, '#d4a23a']] },
  ];

  // Background + gold star dust.
  items.push({ k: 'rect', x: 0, y: 0, w: CARD_WIDTH, h: CARD_HEIGHT, fill: { gradient: 'ny-bg' } });
  const rand = mulberry32(20270101);
  for (let i = 0; i < 150; i++) {
    const gold = i % 3 !== 0;
    items.push({
      k: 'circle',
      cx: r1(rand() * CARD_WIDTH),
      cy: r1(rand() * CARD_HEIGHT),
      r: r1(0.7 + rand() * (gold ? 1.9 : 1.3)),
      fill: gold ? '#f3d48a' : '#fff8e8',
      opacity: r1(0.22 + rand() * 0.6),
      ...(i % 5 === 0 ? { cls: 'ny-spark' as const, delay: r1(rand() * 4) } : {}),
    });
  }

  // Thin firework trails in the corners, clear of the text.
  firework(items, 150, 170, 120, 16, '#f3d48a', rand);
  firework(items, 935, 135, 100, 14, '#fbe7b5', rand);
  firework(items, 110, 1210, 80, 12, '#e8c46e', rand);
  firework(items, 975, 1235, 90, 12, '#f3d48a', rand);

  // Big glowing "2027" with halo and star glints.
  items.push({ k: 'circle', cx: CX, cy: 270, r: 420, fill: { gradient: 'ny-halo' } });
  items.push({ k: 'text', x: CX, y: 340, text: String(CARD_YEAR), size: YEAR_FONT.size, role: 'year', fill: { gradient: 'ny-year' }, glow: { color: 'rgba(247,210,120,0.65)', blur: 34 } });
  for (const [x, y, s, d] of [
    [282, 150, 26, 0],
    [800, 128, 20, 1.1],
    [846, 318, 15, 2.2],
    [236, 330, 12, 0.6],
    [560, 92, 14, 1.7],
  ] as const) {
    items.push({ k: 'path', d: glintPath(x, y, s), fill: '#fff6d8', glow: { color: 'rgba(255,236,180,0.9)', blur: 14 }, cls: 'ny-spark', delay: d });
  }

  // Title + subtitle.
  const title = fitText(state.title, TITLE_FONT.width, measure, 'title', TITLE_FONT);
  const subtitle = fitText(formatCardSubtitle(state.to, state.subtitle, state.lang), SUBTITLE_FONT.width, measure, 'subtitle', SUBTITLE_FONT);
  if (title.text) items.push({ k: 'text', x: CX, y: 452, text: title.text, size: title.size, role: 'title', fill: '#fff4d6', glow: { color: 'rgba(243,212,138,0.35)', blur: 12 } });
  if (subtitle.text) items.push({ k: 'text', x: CX, y: 508, text: subtitle.text, size: subtitle.size, role: 'subtitle', fill: '#e9d9b2' });

  // Divider: gold hairline with a center glint.
  items.push({ k: 'path', d: `M${CX - 220} 546 L${CX - 26} 546 M${CX + 26} 546 L${CX + 220} 546`, stroke: 'rgba(243,212,138,0.55)', strokeWidth: 1.5 });
  items.push({ k: 'path', d: glintPath(CX, 546, 11), fill: '#f3d48a' });

  // Seven wishes on glowing marquee cards (empty wishes are skipped; the rest stay vertically centered).
  const filled = state.wishes.filter((w) => w);
  const blockH = filled.length * WISH_CARD.h + Math.max(0, filled.length - 1) * WISH_CARD.gap;
  let y = WISH_AREA.top + (WISH_AREA.bottom - WISH_AREA.top - blockH) / 2;
  const wishes: FittedText[] = [];
  for (const wish of filled) {
    const fit = fitText(wish, WISH_CARD.w - WISH_CARD.pad * 2, measure, 'line', WISH_FONT);
    wishes.push(fit);
    const d = roundRectPath(WISH_CARD.x, y, WISH_CARD.w, WISH_CARD.h, WISH_CARD.h / 2);
    items.push({ k: 'path', d, fill: 'rgba(13,21,46,0.72)', stroke: 'rgba(243,212,138,0.16)', strokeWidth: 7 });
    items.push({ k: 'path', d, stroke: 'rgba(243,212,138,0.85)', strokeWidth: 1.6 });
    const midY = y + WISH_CARD.h / 2;
    items.push({ k: 'path', d: glintPath(WISH_CARD.x + 36, midY, 9), fill: '#f3d48a', opacity: 0.9 });
    items.push({ k: 'path', d: glintPath(WISH_CARD.x + WISH_CARD.w - 36, midY, 9), fill: '#f3d48a', opacity: 0.9 });
    items.push({ k: 'text', x: CX, y: r1(midY + fit.size * 0.36), text: fit.text, size: fit.size, role: 'line', fill: '#fff8e7' });
    y += WISH_CARD.h + WISH_CARD.gap;
  }

  // Three gold badges.
  const badges: FittedText[] = [];
  state.badges.forEach((label, i) => {
    const fit = fitText(label, BADGE.w - 34, measure, 'present', BADGE_FONT);
    badges.push(fit);
    if (!fit.text) return;
    const bx = BADGE.cxs[i]! - BADGE.w / 2;
    items.push({ k: 'rect', x: bx, y: BADGE.y, w: BADGE.w, h: BADGE.h, r: BADGE.h / 2, fill: { gradient: 'ny-badge' }, glow: { color: 'rgba(243,212,138,0.45)', blur: 16 } });
    items.push({ k: 'text', x: BADGE.cxs[i]!, y: r1(BADGE.y + BADGE.h / 2 + fit.size * 0.36), text: fit.text, size: fit.size, role: 'present', fill: '#1d1405' });
  });

  // Signature + watermark.
  const signature = fitText(formatCardSignature(state.from, state.lang), SIGNATURE_FONT.width, measure, 'signature', SIGNATURE_FONT);
  items.push({ k: 'text', x: CX, y: SIGNATURE_Y, text: signature.text, size: signature.size, role: 'signature', fill: { gradient: 'ny-sig' }, glow: { color: 'rgba(240,200,100,0.4)', blur: 12 } });
  items.push({ k: 'text', x: CX, y: WATERMARK_Y, text: CARD_WATERMARK, size: 24, role: 'brand', fill: '#cbd5e1', opacity: 0.5 });

  const l = LABEL[state.lang];
  const label = [`${l.card} ${CARD_YEAR}`, title.text, subtitle.text, filled.length ? `${l.wishes}${l.colon} ${filled.join(', ')}` : '', badges.map((b) => b.text).filter(Boolean).join(', '), signature.text]
    .filter(Boolean)
    .join('. ');
  return { width: CARD_WIDTH, height: CARD_HEIGHT, gradients, items, label, title, subtitle, wishes, badges, signature };
}

/** Every string drawn on the poster (tests use this to keep the poster free of seasonal winter-holiday words). */
export function posterTexts(scene: Pick<CardScene, 'items'>): string[] {
  return scene.items.flatMap((it) => (it.k === 'text' ? [it.text] : []));
}

/** Editor field ids (without the `ny-` prefix) that a tap on the poster can focus. */
export type PosterField = 'title' | 'subtitle' | 'to' | 'from' | `wish-${number}` | `badge-${number}`;

/**
 * Tap-to-edit: which editor field sits under poster point (x, y), in poster units (0..1080 × 0..1440). Uses the same
 * layout constants as buildCardScene, including the vertically centered wish cards (empty wishes are skipped), so a tap
 * on a wish card always opens that wish. Areas between cards resolve to the nearest card.
 */
export function posterFieldAt(input: CardState, x: number, y: number): PosterField {
  const state = normalizeCard(input);
  if (y < 480) return 'title';
  if (y < 562) return state.to && x < CX ? 'to' : 'subtitle';
  if (y < BADGE.y - 20) {
    const filled = state.wishes.map((w, i) => (w ? i : -1)).filter((i) => i >= 0);
    if (!filled.length) return 'wish-0';
    const blockH = filled.length * WISH_CARD.h + (filled.length - 1) * WISH_CARD.gap;
    const top = WISH_AREA.top + (WISH_AREA.bottom - WISH_AREA.top - blockH) / 2;
    const slot = Math.floor((y - top + WISH_CARD.gap / 2) / (WISH_CARD.h + WISH_CARD.gap));
    return `wish-${filled[Math.min(filled.length - 1, Math.max(0, slot))]!}`;
  }
  if (y < SIGNATURE_Y - 50) {
    const col = x < (BADGE.cxs[0]! + BADGE.cxs[1]!) / 2 ? 0 : x < (BADGE.cxs[1]! + BADGE.cxs[2]!) / 2 ? 1 : 2;
    return `badge-${col}`;
  }
  return 'from';
}
