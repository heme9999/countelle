/**
 * 1200×630 social preview (Open Graph) for a shared tree: the exact poster scene on the left (scaled), and a
 * large-type editorial panel on the right (title, "For {to} · subtitle", gold signature, countelle.com watermark)
 * so the card stays readable in ~300 px chat thumbnails. Pure string output for resvg; every value is escaped.
 * No CSS filters or animation (software blur is the most expensive thing resvg can do).
 */
import { estimateMeasure, fitText, type FontRole, type MeasureFn } from './layout';
import { formatDisplaySubtitle, formatSignature, normalizeTree, type TreeState } from './model';
import { escapeXml, renderSvgParts } from './render';
import { buildScene } from './scene';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
/** Family names of the fonts bundled in public/fonts/og/ (OFL). */
export const OG_SERIF = 'EB Garamond';
export const OG_SANS = 'Inter';

const SERIF_ROLES: ReadonlySet<FontRole> = new Set(['title', 'subtitle', 'signature']);
export const ogFontFamily = (role: FontRole): string => (SERIF_ROLES.has(role) ? OG_SERIF : OG_SANS);

const POSTER_SCALE = 574 / 1440;
const POSTER_X = 35;
const POSTER_Y = 28;
const PANEL_CX = 825;
const PANEL_W = 600;

export interface OgText {
  title: string;
  subtitle: string;
  signature: string;
}

export function buildOgSvg(input: TreeState, measure: MeasureFn = estimateMeasure): { svg: string; text: OgText } {
  const state = normalizeTree(input);
  const scene = buildScene(state, measure);
  const poster = renderSvgParts(scene, { idPrefix: 'o-', fontFamily: ogFontFamily, plain: true });

  const title = fitText(state.title, PANEL_W, measure, 'title', { max: 56, min: 28 });
  const subtitle = fitText(formatDisplaySubtitle(state.to, state.subtitle, state.lang), PANEL_W, measure, 'subtitle', { max: 28, min: 18 });
  const signature = fitText(formatSignature(state.from, state.lang), PANEL_W, measure, 'signature', { max: 38, min: 22 });

  const text = (x: number, y: number, size: number, role: FontRole, fill: string, value: string, extra = '') =>
    value
      ? `<text x="${x}" y="${y}" text-anchor="middle" font-family="${ogFontFamily(role)}" font-size="${size}" font-weight="${role === 'title' ? 700 : role === 'subtitle' ? 600 : role === 'signature' ? 600 : 600}"${role === 'subtitle' || role === 'signature' ? ' font-style="italic"' : ''} fill="${fill}"${extra}>${escapeXml(value)}</text>`
      : '';

  // Deterministic background stars (no randomness: identical cache entries for identical payloads).
  const stars = Array.from({ length: 26 }, (_, i) => {
    const x = 470 + ((i * 197) % 700);
    const y = 20 + ((i * 131) % 590);
    return `<circle cx="${x}" cy="${y}" r="${1 + (i % 3) * 0.6}" fill="#fff7dc" opacity="${0.25 + (i % 4) * 0.12}"/>`;
  }).join('');

  const divY = 318;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}">
<defs>${poster.defs}
<radialGradient id="og-bg" gradientUnits="userSpaceOnUse" cx="600" cy="315" r="760"><stop offset="0" stop-color="#0d2b26"/><stop offset="1" stop-color="#071917"/></radialGradient>
<linearGradient id="og-gold" gradientUnits="userSpaceOnUse" x1="0" y1="160" x2="0" y2="230"><stop offset="0" stop-color="#fff4c9"/><stop offset="0.45" stop-color="#f0cf73"/><stop offset="1" stop-color="#c99a3a"/></linearGradient>
<linearGradient id="og-sig" gradientUnits="userSpaceOnUse" x1="0" y1="385" x2="0" y2="425"><stop offset="0" stop-color="#fff2c6"/><stop offset="0.5" stop-color="#f0cf73"/><stop offset="1" stop-color="#d4a23a"/></linearGradient>
</defs>
<rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="url(#og-bg)"/>${stars}
<g transform="translate(${POSTER_X} ${POSTER_Y}) scale(${POSTER_SCALE.toFixed(5)})">${poster.body}</g>
<rect x="${POSTER_X}" y="${POSTER_Y}" width="${(1080 * POSTER_SCALE).toFixed(1)}" height="574" rx="10" fill="none" stroke="rgba(240,207,115,0.35)" stroke-width="2"/>
${text(PANEL_CX, 215, title.size, 'title', 'url(#og-gold)', title.text)}
${text(PANEL_CX, 272, subtitle.size, 'subtitle', '#f4e4b6', subtitle.text)}
<path d="M${PANEL_CX - 150} ${divY} L${PANEL_CX - 22} ${divY} M${PANEL_CX + 22} ${divY} L${PANEL_CX + 150} ${divY}" stroke="rgba(240,207,115,0.55)" stroke-width="2" stroke-linecap="round"/>
<path d="M${PANEL_CX} ${divY - 12} L${PANEL_CX + 4} ${divY - 4} L${PANEL_CX + 12} ${divY} L${PANEL_CX + 4} ${divY + 4} L${PANEL_CX} ${divY + 12} L${PANEL_CX - 4} ${divY + 4} L${PANEL_CX - 12} ${divY} L${PANEL_CX - 4} ${divY - 4} Z" fill="#f0cf73"/>
${text(PANEL_CX, 410, signature.size, 'signature', 'url(#og-sig)', signature.text)}
${text(PANEL_CX, 448, 16, 'brand', 'rgba(244,228,182,0.45)', 'countelle.com')}
</svg>`;
  return { svg, text: { title: title.text, subtitle: subtitle.text, signature: signature.text } };
}
