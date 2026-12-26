/**
 * Scene renderers. Three targets, one scene:
 *  - renderSvgElement: live DOM (createElementNS + textContent — user text is never parsed as markup)
 *  - renderSvgString:  build-time static SVG for the page's first paint (every text/attr value escaped)
 *  - renderCanvas:     the downloadable PNG (Canvas fillText)
 */
import { FONTS, fontString, type FontRole } from './layout';
import type { GradientDef, Paint, Primitive, RenderableScene as Scene } from './scene';

const SVG_NS = 'http://www.w3.org/2000/svg';

function paintValue(p: Paint | undefined): string {
  if (!p) return 'none';
  return typeof p === 'string' ? p : `url(#${p.gradient})`;
}

/** Options for the server-side OG renderer: fixed font families, no CSS filters/animation (cheap to rasterize). */
export interface StaticSvgOptions {
  idPrefix?: string;
  /** Replace each role's CSS font stack (e.g. with the bundled OG fonts). */
  fontFamily?: (role: FontRole) => string;
  /** Drop drop-shadow filters, animation classes and delays (resvg blurs are expensive). */
  plain?: boolean;
}

/** Attribute list (name → value) for a primitive, shared by the DOM and string SVG renderers. */
function svgAttrs(it: Primitive, opts: StaticSvgOptions = {}): { tag: string; attrs: [string, string][]; style: string } {
  const a: [string, string][] = [];
  let tag: string;
  switch (it.k) {
    case 'rect':
      tag = 'rect';
      a.push(['x', String(it.x)], ['y', String(it.y)], ['width', String(it.w)], ['height', String(it.h)], ['fill', paintValue(it.fill)]);
      if (it.r) a.push(['rx', String(it.r)]);
      break;
    case 'circle':
      tag = 'circle';
      a.push(['cx', String(it.cx)], ['cy', String(it.cy)], ['r', String(it.r)], ['fill', paintValue(it.fill)]);
      break;
    case 'ellipse':
      tag = 'ellipse';
      a.push(['cx', String(it.cx)], ['cy', String(it.cy)], ['rx', String(it.rx)], ['ry', String(it.ry)], ['fill', paintValue(it.fill)]);
      break;
    case 'path':
      tag = 'path';
      a.push(['d', it.d], ['fill', paintValue(it.fill)]);
      if (it.stroke) {
        a.push(['stroke', it.stroke], ['stroke-width', String(it.strokeWidth ?? 1)], ['stroke-linecap', 'round']);
        if (it.dash) a.push(['stroke-dasharray', it.dash.join(' ')]);
      }
      break;
    case 'text': {
      tag = 'text';
      const f = FONTS[it.role];
      a.push(
        ['x', String(it.x)],
        ['y', String(it.y)],
        ['text-anchor', 'middle'],
        ['font-family', opts.fontFamily ? opts.fontFamily(it.role) : f.family],
        ['font-size', String(it.size)],
        ['font-weight', String(f.weight)],
        ['fill', paintValue(it.fill)],
      );
      if (f.style === 'italic') a.push(['font-style', 'italic']);
      break;
    }
  }
  if (it.opacity !== undefined && it.opacity !== 1) a.push(['opacity', String(it.opacity)]);
  if (opts.plain) return { tag, attrs: a, style: '' };
  if (it.cls) a.push(['class', it.cls]);
  const style = [
    it.glow ? `filter: drop-shadow(0 0 ${Math.round(it.glow.blur / 2)}px ${it.glow.color})` : '',
    it.delay !== undefined ? `animation-delay: ${it.delay}s` : '',
  ]
    .filter(Boolean)
    .join('; ');
  return { tag, attrs: a, style };
}

function gradientAttrs(g: GradientDef): [string, string][] {
  const c = g.coords.map(String);
  return g.type === 'linear'
    ? [['id', g.id], ['gradientUnits', 'userSpaceOnUse'], ['x1', c[0]!], ['y1', c[1]!], ['x2', c[2]!], ['y2', c[3]!]]
    : [['id', g.id], ['gradientUnits', 'userSpaceOnUse'], ['cx', c[0]!], ['cy', c[1]!], ['r', c[2]!]];
}

/** Live DOM SVG. All values go through setAttribute / textContent. */
export function renderSvgElement(doc: Document, scene: Scene, idPrefix = ''): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${scene.width} ${scene.height}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', scene.label);
  svg.setAttribute('class', 'xt-svg');
  const defs = doc.createElementNS(SVG_NS, 'defs');
  for (const g of scene.gradients) {
    const el = doc.createElementNS(SVG_NS, g.type === 'linear' ? 'linearGradient' : 'radialGradient');
    for (const [k, v] of gradientAttrs(g)) el.setAttribute(k, k === 'id' ? idPrefix + v : v);
    for (const [offset, color] of g.stops) {
      const stop = doc.createElementNS(SVG_NS, 'stop');
      stop.setAttribute('offset', String(offset));
      stop.setAttribute('stop-color', color);
      el.appendChild(stop);
    }
    defs.appendChild(el);
  }
  svg.appendChild(defs);
  for (const it of scene.items) {
    const { tag, attrs, style } = svgAttrs(it);
    const el = doc.createElementNS(SVG_NS, tag);
    for (const [k, v] of attrs) el.setAttribute(k, idPrefix && v.startsWith('url(#') ? v.replace('url(#', `url(#${idPrefix}`) : v);
    if (style) el.setAttribute('style', style);
    if (it.k === 'text') el.textContent = it.text;
    svg.appendChild(el);
  }
  return svg;
}

export function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function attrString(attrs: [string, string][]): string {
  return attrs.map(([k, v]) => ` ${k}="${escapeXml(v)}"`).join('');
}

/** Gradient defs + body markup of a scene (every value escaped); ids / url(#…) refs get `idPrefix`. */
export function renderSvgParts(scene: Scene, opts: StaticSvgOptions = {}): { defs: string; body: string } {
  const prefix = opts.idPrefix ?? '';
  const defs = scene.gradients
    .map((g) => {
      const tag = g.type === 'linear' ? 'linearGradient' : 'radialGradient';
      const stops = g.stops.map(([o, c]) => `<stop offset="${o}" stop-color="${escapeXml(c)}"/>`).join('');
      const attrs = gradientAttrs(g).map(([k, v]) => [k, k === 'id' ? prefix + v : v] as [string, string]);
      return `<${tag}${attrString(attrs)}>${stops}</${tag}>`;
    })
    .join('');
  const body = scene.items
    .map((it) => {
      const { tag, attrs: raw, style } = svgAttrs(it, opts);
      const attrs = prefix ? raw.map(([k, v]) => [k, v.startsWith('url(#') ? v.replace('url(#', `url(#${prefix}`) : v] as [string, string]) : raw;
      const all = style ? [...attrs, ['style', style] as [string, string]] : attrs;
      return it.k === 'text' ? `<${tag}${attrString(all)}>${escapeXml(it.text)}</${tag}>` : `<${tag}${attrString(all)}/>`;
    })
    .join('');
  return { defs, body };
}

/** Static SVG markup (build time). Every attribute value and text node is XML-escaped. */
export function renderSvgString(scene: Scene): string {
  const { defs, body } = renderSvgParts(scene);
  return `<svg xmlns="${SVG_NS}" viewBox="0 0 ${scene.width} ${scene.height}" role="img" aria-label="${escapeXml(scene.label)}" class="xt-svg"><defs>${defs}</defs>${body}</svg>`;
}

/** Minimal 2D-context surface used by renderCanvas (lets tests pass a recording mock). */
export type Ctx2D = Pick<
  CanvasRenderingContext2D,
  | 'save' | 'restore' | 'fillRect' | 'beginPath' | 'arc' | 'ellipse' | 'fill' | 'stroke' | 'fillText' | 'setLineDash'
  | 'createLinearGradient' | 'createRadialGradient' | 'roundRect' | 'rect'
> & {
  fillStyle: CanvasRenderingContext2D['fillStyle'];
  strokeStyle: CanvasRenderingContext2D['strokeStyle'];
  lineWidth: number;
  lineCap: CanvasLineCap;
  globalAlpha: number;
  shadowColor: string;
  shadowBlur: number;
  font: string;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
};

/**
 * Draw the scene on a 2D context sized scene.width × scene.height (scale the context first for other sizes).
 * `makePath` builds a Path2D from SVG path data (injected so the function stays testable without a DOM).
 */
export function renderCanvas(ctx: Ctx2D, scene: Scene, makePath: (d: string) => Path2D): void {
  const grads = new Map<string, CanvasGradient>();
  for (const g of scene.gradients) {
    const c = g.coords;
    const grad = g.type === 'linear' ? ctx.createLinearGradient(c[0]!, c[1]!, c[2]!, c[3]!) : ctx.createRadialGradient(c[0]!, c[1]!, 0, c[0]!, c[1]!, c[2]!);
    for (const [o, color] of g.stops) grad.addColorStop(o, color);
    grads.set(g.id, grad);
  }
  const paint = (p: Paint) => (typeof p === 'string' ? p : (grads.get(p.gradient) ?? '#000'));
  for (const it of scene.items) {
    ctx.save();
    ctx.globalAlpha = it.opacity ?? 1;
    if (it.glow) {
      ctx.shadowColor = it.glow.color;
      ctx.shadowBlur = it.glow.blur;
    }
    switch (it.k) {
      case 'rect':
        ctx.fillStyle = paint(it.fill);
        ctx.beginPath();
        if (it.r && typeof ctx.roundRect === 'function') ctx.roundRect(it.x, it.y, it.w, it.h, it.r);
        else ctx.rect(it.x, it.y, it.w, it.h);
        ctx.fill();
        break;
      case 'circle':
        ctx.fillStyle = paint(it.fill);
        ctx.beginPath();
        ctx.arc(it.cx, it.cy, it.r, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'ellipse':
        ctx.fillStyle = paint(it.fill);
        ctx.beginPath();
        ctx.ellipse(it.cx, it.cy, it.rx, it.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'path': {
        const path = makePath(it.d);
        if (it.fill) {
          ctx.fillStyle = paint(it.fill);
          ctx.fill(path);
        }
        if (it.stroke) {
          ctx.shadowBlur = 0;
          ctx.strokeStyle = it.stroke;
          ctx.lineWidth = it.strokeWidth ?? 1;
          ctx.lineCap = 'round';
          ctx.setLineDash(it.dash ?? []);
          ctx.stroke(path);
        }
        break;
      }
      case 'text':
        ctx.font = fontString(it.role, it.size);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = paint(it.fill);
        ctx.fillText(it.text, it.x, it.y);
        break;
    }
    ctx.restore();
  }
}
