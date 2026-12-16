/**
 * Structural Cloudflare Pages Functions + D1 runtime types.
 * Matches `@cloudflare/workers-types` at runtime while staying dependency-free
 * for `astro check` and Vitest in-memory D1 unit tests.
 */

export interface D1Meta {
  changes?: number;
  last_row_id?: number;
  rows_read?: number;
  rows_written?: number;
}

export interface D1Result<T = Record<string, unknown>> {
  results?: T[];
  success: boolean;
  meta: D1Meta;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
}

export interface CapsuleEnv {
  DB: D1Database;
  PUBLIC_CAPSULE_PRICE?: string;
  CREEM_MODE?: string;
  CREEM_API_KEY?: string;
  CREEM_PRODUCT_ID?: string;
  CREEM_WEBHOOK_SECRET?: string;
  RESEND_API_KEY?: string;
  SITE_ORIGIN?: string;
  /** Static assets binding (Cloudflare Pages). Used to serve fallback images and the OG fonts. */
  ASSETS?: { fetch(input: Request | URL | string): Promise<Response> };
  /**
   * '1' turns on dynamic /api/og/christmas-tree rendering (resvg-wasm). Off by default: measured locally at
   * ~45 ms CPU warm and 100–250 ms cold, above the Workers Free 10 ms CPU limit, so the static image is served.
   */
  OG_DYNAMIC?: string;
}

export interface PagesContext<
  Params extends Record<string, string | string[]> = Record<string, string>,
> {
  request: Request;
  env: CapsuleEnv;
  params: Params;
  waitUntil(promise: Promise<unknown>): void;
  next(input?: Request | string, init?: RequestInit): Promise<Response>;
}

export type PagesHandler<
  Params extends Record<string, string | string[]> = Record<string, string>,
> = (context: PagesContext<Params>) => Response | Promise<Response>;

/** Builds a JSON response with `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`. */
export function jsonResponse(body: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Content-Type-Options', 'nosniff');
  return new Response(JSON.stringify(body), { status, headers });
}

/**
 * Builds an HTML response for dynamic `/c/*` pages with mandatory `X-Robots-Tag: noindex, nofollow`,
 * `Cache-Control: no-store`, security headers, and zero AdSense allowances.
 */
export function capsuleHtmlResponse(html: string, status = 200): Response {
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy':
        "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; form-action 'none'; base-uri 'self'; frame-ancestors 'none'",
    },
  });
}
