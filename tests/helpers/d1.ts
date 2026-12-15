/**
 * In-memory D1 stand-in backed by node:sqlite, loaded with every real migration (in order) so
 * constraints (PRIMARY KEY, CHECK) behave like Cloudflare D1/SQLite.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { CapsuleEnv, D1Database, D1PreparedStatement, PagesContext } from '../../functions/_shared/types';

export interface TestDb extends D1Database {
  raw: DatabaseSync;
  queries: string[];
}

export function createTestDb(): TestDb {
  const raw = new DatabaseSync(':memory:');
  for (const file of readdirSync(resolve('migrations')).filter((f) => f.endsWith('.sql')).sort()) {
    raw.exec(readFileSync(resolve('migrations', file), 'utf8'));
  }
  const queries: string[] = [];
  const makeStmt = (query: string, params: unknown[]): D1PreparedStatement => ({
    bind: (...values: unknown[]) => makeStmt(query, values),
    async first<T>() {
      queries.push(query);
      return (raw.prepare(query).get(...(params as never[])) as T | undefined) ?? null;
    },
    async run<T>() {
      queries.push(query);
      const r = raw.prepare(query).run(...(params as never[]));
      return { success: true, meta: { changes: Number(r.changes) }, results: [] as T[] };
    },
    async all<T>() {
      queries.push(query);
      return { success: true, meta: {}, results: raw.prepare(query).all(...(params as never[])) as T[] };
    },
  });
  return {
    raw,
    queries,
    prepare: (query: string) => makeStmt(query, []),
    async batch<T>(statements: D1PreparedStatement[]) {
      return Promise.all(statements.map((s) => s.run<T>()));
    },
  };
}

export function makeEnv(db: TestDb, overrides: Partial<CapsuleEnv> = {}): CapsuleEnv {
  return { DB: db, PUBLIC_CAPSULE_PRICE: '9.99', CREEM_MODE: 'test', ...overrides };
}

export function makeContext<P extends Record<string, string>>(
  request: Request,
  env: CapsuleEnv,
  params: P = {} as P,
): PagesContext<P> & { waited: Promise<unknown>[] } {
  const waited: Promise<unknown>[] = [];
  return {
    request,
    env,
    params,
    waited,
    waitUntil: (p: Promise<unknown>) => void waited.push(p),
    next: async () => new Response('next', { status: 404 }),
  };
}

export function jsonRequest(url: string, method: string, body?: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`https://countelle.com${url}`, {
    method,
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.7', ...headers },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
}
