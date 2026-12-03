import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { VercelResponse } from '../_tipos';

export const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) VivienRank/0.1';
export const CACHE = 's-maxage=600, stale-while-revalidate=60';

// Fetch a fuente oficial: UA de navegador (el WAF de GeoMedellín da 403 sin él) + timeout ~8s.
export async function vivo(url: string): Promise<any> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA }, signal: ctl.signal });
    if (!r.ok) throw new Error(`http ${r.status}`);
    return (await r.json()) as any;
  } finally {
    clearTimeout(t);
  }
}

export async function copia(nombre: string): Promise<any> {
  const raw = await readFile(join(process.cwd(), 'data', nombre), 'utf8');
  return JSON.parse(raw) as any;
}

export function cache(res: VercelResponse): void {
  res.setHeader('Cache-Control', CACHE);
}

export function q(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? '') : (v ?? '');
}
