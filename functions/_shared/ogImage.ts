/**
 * Rasterizes the 1200×630 tree OG SVG with resvg-wasm. The WASM instance and the four bundled OFL fonts
 * (public/fonts/og/, fetched from the static ASSETS binding, so they add 0 KB to the Worker bundle) are
 * initialized once per isolate.
 */
import { Resvg, initWasm } from '@resvg/resvg-wasm';
import resvgWasm from './resvgWasm';
import { OG_SANS, OG_SERIF } from '../../src/lib/christmasTree/ogScene';
import type { CapsuleEnv } from './types';

export const OG_FONT_FILES = ['eb-garamond-700', 'eb-garamond-italic-600', 'inter-600', 'inter-700'] as const;

let wasmReady: Promise<void> | null = null;
let fontCache: Promise<Uint8Array[]> | null = null;

function loadFonts(env: CapsuleEnv, origin: string): Promise<Uint8Array[]> {
  if (!env.ASSETS) return Promise.reject(new Error('ASSETS binding missing'));
  fontCache ??= Promise.all(
    OG_FONT_FILES.map(async (f) => {
      const res = await env.ASSETS!.fetch(new URL(`/fonts/og/${f}.ttf`, origin));
      if (!res.ok) throw new Error(`font ${f}: ${res.status}`);
      return new Uint8Array(await res.arrayBuffer());
    }),
  ).catch((err) => {
    fontCache = null;
    throw err;
  });
  return fontCache;
}

export async function rasterizeOgSvg(svg: string, env: CapsuleEnv, origin: string): Promise<Uint8Array> {
  wasmReady ??= initWasm(resvgWasm).catch((err) => {
    wasmReady = null;
    throw err;
  });
  const [, fonts] = await Promise.all([wasmReady, loadFonts(env, origin)]);
  const resvg = new Resvg(svg, {
    font: { fontBuffers: fonts, loadSystemFonts: false, defaultFontFamily: OG_SANS, serifFamily: OG_SERIF, sansSerifFamily: OG_SANS },
    fitTo: { mode: 'original' },
  });
  const png = resvg.render().asPng();
  resvg.free();
  return png;
}
