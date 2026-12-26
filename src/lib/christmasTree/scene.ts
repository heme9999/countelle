/**
 * Builds a renderer-agnostic scene (gradients + draw primitives in 1080×1440 poster space) from a TreeState.
 * The on-page SVG preview and the downloadable Canvas PNG both draw this exact scene, so they always match.
 * User text only ever appears in `text` primitives as plain strings.
 */
import {
  CENTER_X,
  GROUND_Y,
  POSTER_HEIGHT,
  POSTER_WIDTH,
  SIGNATURE_FONT,
  SIGNATURE_Y,
  SUBTITLE_FONT,
  WATERMARK_SIZE,
  WATERMARK_TEXT,
  WATERMARK_Y,
  TITLE_FONT,
  fitText,
  layoutCrown,
  layoutPresents,
  type CrownLine,
  type FontRole,
  type MeasureFn,
  type PresentBox,
} from './layout';
import { formatDisplaySubtitle, formatSignature, normalizeTree, type TreeLang, type TreeState } from './model';

export interface GradientDef {
  id: string;
  type: 'linear' | 'radial';
  /** linear: x1,y1,x2,y2; radial: cx,cy,r — all in poster pixels. */
  coords: number[];
  stops: [number, string][];
}

export interface Glow {
  color: string;
  blur: number;
}

interface Base {
  opacity?: number;
  glow?: Glow;
  /** Animation class for the web preview only (ignored by Canvas). */
  cls?: 'xt-light' | 'xt-twinkle' | 'xt-star' | 'ny-spark' | 'ny-trail';
  delay?: number;
}

export type Paint = string | { gradient: string };

export type Primitive =
  | (Base & { k: 'rect'; x: number; y: number; w: number; h: number; r?: number; fill: Paint })
  | (Base & { k: 'circle'; cx: number; cy: number; r: number; fill: Paint })
  | (Base & { k: 'ellipse'; cx: number; cy: number; rx: number; ry: number; fill: Paint })
  | (Base & { k: 'path'; d: string; fill?: Paint; stroke?: string; strokeWidth?: number; dash?: number[] })
  | (Base & { k: 'text'; x: number; y: number; text: string; size: number; role: FontRole; fill: Paint });

export interface Scene {
  width: number;
  height: number;
  gradients: GradientDef[];
  items: Primitive[];
  /** Accessible description of the tree. */
  label: string;
  crown: CrownLine[];
  presents: PresentBox[];
  title: { text: string; size: number; width: number };
  subtitle: { text: string; size: number; width: number };
  signature: { text: string; size: number; width: number };
}

/** The part of a scene the renderers draw (the New Year card scene reuses render.ts through this). */
export type RenderableScene = Pick<Scene, 'width' | 'height' | 'gradients' | 'items' | 'label'>;

/** Accessible-label wording per tree language (the SVG's aria-label is read aloud on FR/ES pages too). */
const LABEL_COPY: Record<TreeLang, { tree: string; presents: string; colon: string }> = {
  en: { tree: 'Text Christmas tree', presents: 'Presents', colon: ':' },
  fr: { tree: 'Sapin de Noël en texte', presents: 'Au pied du sapin', colon: '\u00A0:' },
  es: { tree: 'Árbol de Navidad de texto', presents: 'Bajo el árbol', colon: ':' },
};

/** Small deterministic PRNG so stars/snow are identical in the preview and the PNG. */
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

function starPath(cx: number, cy: number, outer: number, inner: number, points = 5): string {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    pts.push(`${r1(cx + rad * Math.cos(a))} ${r1(cy + rad * Math.sin(a))}`);
  }
  return `M${pts.join(' L')} Z`;
}

function sparklePath(cx: number, cy: number, s: number): string {
  const q = s * 0.22;
  return `M${cx} ${cy - s} Q${cx + q} ${cy - q} ${cx + s} ${cy} Q${cx + q} ${cy + q} ${cx} ${cy + s} Q${cx - q} ${cy + q} ${cx - s} ${cy} Q${cx - q} ${cy - q} ${cx} ${cy - s} Z`;
}

function bellPath(cx: number, top: number, s: number): string {
  const w = s * 0.62;
  const h = s;
  return `M${cx} ${top} C${cx + w * 0.55} ${top} ${cx + w * 0.62} ${top + h * 0.45} ${cx + w * 0.7} ${top + h * 0.78} L${cx + w} ${top + h} L${cx - w} ${top + h} L${cx - w * 0.7} ${top + h * 0.78} C${cx - w * 0.62} ${top + h * 0.45} ${cx - w * 0.55} ${top} ${cx} ${top} Z`;
}

const LIGHT_COLORS = ['#ffd27a', '#ff8a65', '#fff1b8', '#ff6b7a', '#ffe08a', '#9ee6c6'];

export function buildScene(input: TreeState, measure: MeasureFn): Scene {
  const state = normalizeTree(input);
  const items: Primitive[] = [];
  const gradients: GradientDef[] = [
    { id: 'xt-bg', type: 'radial', coords: [540, 640, 980], stops: [[0, '#0d2b26'], [0.62, '#0a211d'], [1, '#071917']] },
    { id: 'xt-halo', type: 'radial', coords: [540, 720, 560], stops: [[0, 'rgba(255,214,130,0.16)'], [1, 'rgba(255,214,130,0)']] },
    { id: 'xt-gold', type: 'linear', coords: [0, 80, 0, 170], stops: [[0, '#fff4c9'], [0.45, '#f0cf73'], [1, '#b8862b']] },
    { id: 'xt-star', type: 'linear', coords: [0, 240, 0, 340], stops: [[0, '#fff6cf'], [0.5, '#ffd45e'], [1, '#d99a1e']] },
    { id: 'xt-trunk', type: 'linear', coords: [485, 0, 595, 0], stops: [[0, '#4a2c16'], [0.5, '#7a4d27'], [1, '#3b2211']] },
    { id: 'xt-ribbon', type: 'linear', coords: [0, 1116, 0, 1276], stops: [[0, '#ffe7a0'], [1, '#d4a23a']] },
    { id: 'xt-sig-gold', type: 'linear', coords: [0, 1326, 0, 1366], stops: [[0, '#fff2c6'], [0.5, '#f0cf73'], [1, '#d4a23a']] },
  ];

  // Background, stars, snow.
  items.push({ k: 'rect', x: 0, y: 0, w: POSTER_WIDTH, h: POSTER_HEIGHT, fill: { gradient: 'xt-bg' } });
  const rand = mulberry32(20261225);
  for (let i = 0; i < 70; i++) {
    const cx = r1(rand() * POSTER_WIDTH);
    const cy = r1(rand() * POSTER_HEIGHT);
    const star = i < 34;
    items.push({
      k: 'circle',
      cx,
      cy,
      r: r1(star ? 1 + rand() * 1.6 : 2 + rand() * 2.6),
      fill: star ? '#fff7dc' : '#ffffff',
      opacity: r1(star ? 0.45 + rand() * 0.5 : 0.18 + rand() * 0.35),
      ...(star && i % 3 === 0 ? { cls: 'xt-twinkle' as const, delay: r1(rand() * 3) } : {}),
    });
  }
  items.push({ k: 'circle', cx: 540, cy: 720, r: 560, fill: { gradient: 'xt-halo' } });

  // Title + subtitle.
  const title = fitText(state.title, TITLE_FONT.width, measure, 'title', TITLE_FONT);
  const subtitle = fitText(formatDisplaySubtitle(state.to, state.subtitle, state.lang), SUBTITLE_FONT.width, measure, 'subtitle', SUBTITLE_FONT);
  if (title.text) {
    items.push({ k: 'text', x: CENTER_X, y: 158, text: title.text, size: title.size, role: 'title', fill: { gradient: 'xt-gold' }, glow: { color: 'rgba(240,200,100,0.45)', blur: 18 } });
  }
  if (subtitle.text) {
    items.push({ k: 'text', x: CENTER_X, y: 216, text: subtitle.text, size: subtitle.size, role: 'subtitle', fill: '#f4e4b6' });
  }

  // Crown: draw bands bottom → top so each upper band's flared hem overlaps the band below.
  const crown = layoutCrown(state.lines, state.order, measure);
  for (let i = crown.length - 1; i >= 0; i--) {
    const t = crown[i]!.tier;
    const lt = CENTER_X - t.topWidth / 2;
    const rt = CENTER_X + t.topWidth / 2;
    const lb = CENTER_X - t.bottomWidth / 2;
    const rb = CENTER_X + t.bottomWidth / 2;
    const d = `M${r1(lt)} ${r1(t.yTop)} L${r1(rt)} ${r1(t.yTop)} L${r1(rb)} ${r1(t.yBottom)} Q${CENTER_X} ${r1(t.yBottom + 10)} ${r1(lb)} ${r1(t.yBottom)} Z`;
    gradients.push({ id: `xt-band-${i}`, type: 'linear', coords: [0, r1(t.yTop), 0, r1(t.yBottom + 10)], stops: [[0, i % 2 ? '#24704f' : '#2a7d5c'], [1, '#0e3f30']] });
    items.push({ k: 'path', d, fill: { gradient: `xt-band-${i}` }, stroke: 'rgba(190,255,220,0.10)', strokeWidth: 1.5 });
  }

  // Dashed light strings arcing between tiers, with bulbs along each arc.
  let lightIdx = 0;
  for (const i of [1, 3, 5, 7]) {
    const t = crown[i]!.tier;
    const half = t.bottomWidth / 2 - 10;
    const x0 = CENTER_X - half;
    const x1 = CENTER_X + half;
    const y0 = t.yBottom - 14;
    const cy = t.yBottom + 18;
    items.push({ k: 'path', d: `M${r1(x0)} ${r1(y0)} Q${CENTER_X} ${r1(cy)} ${r1(x1)} ${r1(y0)}`, stroke: 'rgba(255,226,160,0.6)', strokeWidth: 2.5, dash: [2, 11] });
    for (const u of [0.12, 0.3, 0.5, 0.7, 0.88]) {
      const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * CENTER_X + u * u * x1;
      const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y0;
      const color = LIGHT_COLORS[lightIdx % LIGHT_COLORS.length]!;
      items.push({ k: 'circle', cx: r1(x), cy: r1(y), r: 4.5, fill: color, glow: { color, blur: 12 }, cls: 'xt-light', delay: r1((lightIdx * 0.37) % 2.4) });
      lightIdx++;
    }
  }

  // Fairy lights at the tips of every band.
  for (const line of crown) {
    const t = line.tier;
    for (const side of [-1, 1]) {
      const color = LIGHT_COLORS[lightIdx % LIGHT_COLORS.length]!;
      items.push({ k: 'circle', cx: r1(CENTER_X + side * (t.bottomWidth / 2 - 12)), cy: r1(t.yBottom - 5), r: 7, fill: color, glow: { color, blur: 16 }, cls: 'xt-light', delay: r1((lightIdx * 0.53) % 2.4) });
      lightIdx++;
    }
  }

  // Hanging bells, an envelope, a coffee cup, and sparkles at the band tips.
  const tip = (i: number, side: -1 | 1) => {
    const t = crown[i]!.tier;
    return { x: CENTER_X + side * (t.bottomWidth / 2 + 4), y: t.yBottom + 2 };
  };
  for (const [i, side] of [[2, -1], [6, 1]] as const) {
    const p = tip(i, side);
    items.push({ k: 'path', d: `M${r1(p.x)} ${r1(p.y - 8)} L${r1(p.x)} ${r1(p.y + 4)}`, stroke: '#e9c46a', strokeWidth: 2 });
    items.push({ k: 'path', d: bellPath(r1(p.x), r1(p.y + 4), 26), fill: { gradient: 'xt-star' }, glow: { color: 'rgba(255,210,110,0.5)', blur: 10 } });
    items.push({ k: 'circle', cx: r1(p.x), cy: r1(p.y + 32), r: 4, fill: '#d99a1e' });
  }
  {
    const p = tip(4, 1);
    const x = r1(p.x - 16);
    const y = r1(p.y + 6);
    items.push({ k: 'rect', x, y, w: 32, h: 22, r: 3, fill: '#fff4dc', glow: { color: 'rgba(255,240,200,0.45)', blur: 8 } });
    items.push({ k: 'path', d: `M${x} ${y} L${r1(x + 16)} ${r1(y + 12)} L${r1(x + 32)} ${y}`, stroke: '#c0392b', strokeWidth: 2 });
  }
  {
    const p = tip(5, -1);
    const x = r1(p.x - 12);
    const y = r1(p.y + 6);
    items.push({ k: 'path', d: `M${x} ${y} L${r1(x + 22)} ${y} L${r1(x + 19)} ${r1(y + 22)} L${r1(x + 3)} ${r1(y + 22)} Z`, fill: '#fff4dc', glow: { color: 'rgba(255,240,200,0.45)', blur: 8 } });
    items.push({ k: 'path', d: `M${r1(x + 22)} ${r1(y + 5)} q8 0 8 6 q0 6 -9 6`, stroke: '#fff4dc', strokeWidth: 3 });
    items.push({ k: 'path', d: `M${r1(x + 7)} ${r1(y - 4)} q-3 -5 0 -10 M${r1(x + 14)} ${r1(y - 4)} q-3 -5 0 -10`, stroke: 'rgba(255,244,220,0.6)', strokeWidth: 2 });
  }
  for (const [i, side, s] of [[0, 1, 12], [3, -1, 14], [7, -1, 13], [8, 1, 15], [1, -1, 10]] as const) {
    const t = crown[i]!.tier;
    items.push({ k: 'path', d: sparklePath(r1(CENTER_X + side * (t.bottomWidth / 2 + 34)), r1(t.yTop + 18), s), fill: '#fff3c4', glow: { color: 'rgba(255,240,190,0.8)', blur: 10 }, cls: 'xt-twinkle', delay: r1(i * 0.4) });
  }

  // Crown text (plain strings only).
  for (const line of crown) {
    if (!line.text) continue;
    items.push({ k: 'text', x: CENTER_X, y: r1(line.tier.baseline), text: line.text, size: line.size, role: 'line', fill: '#fff8e7', glow: { color: 'rgba(255,222,160,0.35)', blur: 8 } });
  }

  // Star and bow at the top.
  items.push({ k: 'path', d: starPath(CENTER_X, 290, 50, 21), fill: { gradient: 'xt-star' }, glow: { color: 'rgba(255,214,94,0.85)', blur: 30 }, cls: 'xt-star' });
  items.push({ k: 'path', d: `M540 352 C510 324 486 356 540 354 Z M540 352 C570 324 594 356 540 354 Z`, fill: { gradient: 'xt-star' }, stroke: '#b8862b', strokeWidth: 1.5 });
  items.push({ k: 'path', d: `M537 354 L526 374 L533 372 L537 380 L540 356 Z M543 354 L554 374 L547 372 L543 380 L540 356 Z`, fill: '#d99a1e' });
  items.push({ k: 'circle', cx: 540, cy: 353, r: 5.5, fill: '#f0cf73' });

  // Trunk.
  items.push({ k: 'rect', x: 485, y: 1060, w: 110, h: 84, r: 6, fill: { gradient: 'xt-trunk' } });

  // Snowy ground and presents.
  items.push({ k: 'ellipse', cx: 540, cy: GROUND_Y + 6, rx: 470, ry: 34, fill: 'rgba(255,255,255,0.08)' });
  const presents = layoutPresents(state.presents, measure);
  for (const b of presents) {
    const left = b.cx - b.width / 2;
    items.push({ k: 'ellipse', cx: b.cx, cy: GROUND_Y + 4, rx: b.width / 2 + 8, ry: 10, fill: 'rgba(0,0,0,0.35)' });
    items.push({ k: 'rect', x: left, y: b.top + 22, w: b.width, h: b.height - 22, r: 6, fill: b.body });
    items.push({ k: 'rect', x: left - 8, y: b.top, w: b.width + 16, h: 28, r: 6, fill: b.shade });
    items.push({ k: 'rect', x: b.cx - 13, y: b.top, w: 26, h: b.height, fill: { gradient: 'xt-ribbon' } });
    items.push({ k: 'rect', x: left - 8, y: b.top + 8, w: b.width + 16, h: 12, fill: { gradient: 'xt-ribbon' } });
    items.push({
      k: 'path',
      d: `M${b.cx} ${b.top} C${b.cx - 18} ${b.top - 34} ${b.cx - 56} ${b.top - 18} ${b.cx} ${b.top} Z M${b.cx} ${b.top} C${b.cx + 18} ${b.top - 34} ${b.cx + 56} ${b.top - 18} ${b.cx} ${b.top} Z`,
      fill: '#f0cf73',
      stroke: '#b8862b',
      strokeWidth: 1.5,
    });
    if (b.label.text) {
      items.push({ k: 'rect', x: b.tag.x, y: b.tag.y, w: b.tag.w, h: b.tag.h, r: 10, fill: '#fff8e7', opacity: 0.96 });
      items.push({ k: 'text', x: b.cx, y: r1(b.labelBaseline), text: b.label.text, size: b.label.size, role: 'present', fill: '#4a1414' });
    }
  }

  // Signature centered under the presents (« — From Alex — » or the default wish), warm gold.
  const signature = fitText(formatSignature(state.from, state.lang), SIGNATURE_FONT.width, measure, 'signature', SIGNATURE_FONT);
  items.push({ k: 'text', x: CENTER_X, y: SIGNATURE_Y, text: signature.text, size: signature.size, role: 'signature', fill: { gradient: 'xt-sig-gold' }, glow: { color: 'rgba(240,200,100,0.32)', blur: 10 } });

  // Brand watermark: small, translucent, at the very bottom edge.
  items.push({ k: 'text', x: CENTER_X, y: WATERMARK_Y, text: WATERMARK_TEXT, size: WATERMARK_SIZE, role: 'brand', fill: 'rgba(244,228,182,0.42)' });

  const copy = LABEL_COPY[state.lang];
  const words = [state.title, subtitle.text ? formatDisplaySubtitle(state.to, state.subtitle, state.lang) : '', ...crown.map((c) => c.source), signature.text].filter(Boolean).join(' · ');
  const presentText = state.presents.filter(Boolean).join(', ');
  return {
    width: POSTER_WIDTH,
    height: POSTER_HEIGHT,
    gradients,
    items,
    label: `${copy.tree}${copy.colon} ${words}${presentText ? `. ${copy.presents}${copy.colon} ${presentText}` : ''}`,
    crown,
    presents,
    title: { text: title.text, size: title.size, width: title.width },
    subtitle: { text: subtitle.text, size: subtitle.size, width: subtitle.width },
    signature: { text: signature.text, size: signature.size, width: signature.width },
  };
}
