import type { VercelRequest, VercelResponse } from './_tipos';

const ALLOW = ['fincaraiz.com.co', 'metrocuadrado.com', 'ciencuadras.com'];
const UA = 'VivienRankBot/0.1 (+https://vivienrank.vercel.app)';
const TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;
const MENSAJE_FALLO =
  'No pudimos leer los datos de ese enlace (el portal no los comparte de forma automática). Escríbelos a mano y te damos el diagnóstico igual.';

type Fuente = 'fincaraiz' | 'metrocuadrado' | 'ciencuadras';
type Extraido = {
  operacion: 'arriendo' | 'venta';
  precioCOP: number | null;
  areaM2: number | null;
  barrio: string | null;
  ubicacion: string | null;
  confianza: 'alta' | 'media';
};

function hostOf(url: string): string {
  return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
}

function permitido(host: string): boolean {
  return ALLOW.some((d) => host === d || host.endsWith(`.${d}`));
}

/** "11.111.111" (miles) → 11111111; "86.0" → 86; 3600000 → 3600000. */
function num(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : null;
  if (typeof v !== 'string') return null;
  const s = v.trim();
  if (!s) return null;
  const miles = /^\d{1,3}(\.\d{3})+$/.test(s);
  const n = Number(miles ? s.replace(/\./g, '') : s.replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** JSON-LD laxo: tolera caracteres de control que rompen JSON.parse estricto. */
function ldBlocks(html: string): unknown[] {
  const out: unknown[] = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      // eslint-disable-next-line no-control-regex
      out.push(JSON.parse(m[1].replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')));
    } catch {
      /* bloque no parseable, se ignora */
    }
  }
  return out.flatMap((j) => (Array.isArray(j) ? j : [j])).flatMap((x: Record<string, unknown>) =>
    x && typeof x === 'object' && '@graph' in x && Array.isArray(x['@graph']) ? (x['@graph'] as unknown[]) : [x],
  );
}

/** Recorre el JSON-LD en profundidad: floorSize suele vivir en `mainEntity`
 *  (Fincaraíz) o en subnodos del Product (Ciencuadras). Ignora Organization/
 *  WebSite/BreadcrumbList para no tomar su ciudad como barrio. */
function ldOfertas(html: string): { price: number | null; area: number | null; name: string; locality: string; category: string } {
  let price: number | null = null;
  let area: number | null = null;
  let name = '';
  let locality = '';
  let category = '';
  const ORG = ['Organization', 'WebSite', 'BreadcrumbList', 'SearchAction'];
  function tipos(n: Record<string, unknown>): string[] {
    const t = n['@type'];
    return Array.isArray(t) ? (t as string[]) : typeof t === 'string' ? [t] : [];
  }
  function walk(n: unknown, inListing: boolean): void {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) {
      for (const x of n) walk(x, inListing);
      return;
    }
    const node = n as Record<string, unknown>;
    if (tipos(node).some((t) => ORG.includes(t))) return;
    const listing =
      inListing || tipos(node).some((t) => ['Product', 'RealEstateListing', 'Apartment', 'House', 'Offer'].includes(t));
    const off = node['offers'] as Record<string, unknown> | undefined;
    if (off && typeof off === 'object') {
      price = num(off['price']) ?? price;
      walk(off, true);
    }
    const fl = node['floorSize'] as Record<string, unknown> | number | undefined;
    if (fl !== undefined) area = num(typeof fl === 'object' && fl !== null ? fl['value'] : fl) ?? area;
    if (listing && typeof node['name'] === 'string' && node['name'].length > name.length) name = node['name'];
    if (listing && typeof node['addressLocality'] === 'string' && !locality) locality = node['addressLocality'];
    if (typeof node['category'] === 'string' && !category) category = node['category'];
    for (const v of Object.values(node)) walk(v, listing);
  }
  for (const b of ldBlocks(html)) walk(b, false);
  return { price, area, name, locality, category };
}

function operacionDe(texto: string, url: string): 'arriendo' | 'venta' {
  if (/venta/i.test(`${texto} ${url}`) && !/arriendo/i.test(`${texto} ${url}`)) return 'venta';
  return 'arriendo';
}

/** "Apartamento en Arriendo en Laureles, Medellín" → "Laureles"
 *  (parte tras el último "en" del tramo previo a ", Medellín"). */
function barrioDeTexto(t: string): string | null {
  const seg = t.match(/([\wÁÉÍÓÚÑáéíóúñ][\wÁÉÍÓÚÑáéíóúñ\s]*?)\s*[,|-]\s*Medellín/i);
  if (!seg) return null;
  const b = seg[1].split(/\s+en\s+/i).pop()!.trim().replace(/^(de|del)\s+/i, '');
  return /^[A-ZÁÉÍÓÚÑ]/.test(b) ? b : null;
}

/** Slug "…-en-laureles-medellin…" → "Laureles". */
function barrioDeSlug(url: string): string | null {
  const m = url.toLowerCase().match(/-en-([a-záéíóúñ]+(?:-[a-záéíóúñ]+){0,2})-medellin/);
  if (!m) return null;
  return m[1]
    .split('-')
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
}

/** La ciudad no es barrio: si la localidad es solo ciudad, se descarta. */
function barrioDeLocalidad(loc: string): string | null {
  if (!loc || /^(medellín|bogotá)$/i.test(loc.trim())) return null;
  return loc.trim();
}

function extFincaraiz(html: string, url: string): Extraido {
  const ld = ldOfertas(html);
  const barrio = barrioDeTexto(ld.name) ?? barrioDeSlug(url) ?? barrioDeLocalidad(ld.locality);
  return {
    operacion: operacionDe(`${ld.name} ${ld.category}`, url),
    precioCOP: ld.price,
    areaM2: ld.area,
    barrio,
    ubicacion: barrio ? `Medellín, ${barrio}` : 'Medellín',
    confianza: ld.price && ld.area ? 'alta' : 'media',
  };
}

function extCiencuadras(html: string, url: string): Extraido {
  const ld = ldOfertas(html);
  const barrio = barrioDeLocalidad(ld.locality) ?? barrioDeSlug(url) ?? barrioDeTexto(ld.name);
  return {
    operacion: operacionDe(`${ld.category} ${ld.name}`, url),
    precioCOP: ld.price,
    areaM2: ld.area,
    barrio: barrio || null,
    ubicacion: barrio ? `Medellín, ${barrio}` : 'Medellín',
    confianza: ld.price && ld.area && ld.locality ? 'alta' : 'media',
  };
}

function extMetrocuadrado(html: string, url: string): Extraido {
  // shortcut: parser ad-hoc del flight-data embebido (no estándar, frágil ante rediseños); fallback a HU-03 manual.
  const limpio = html.replace(/\\"/g, '"');
  const rent = num(limpio.match(/"rentPrice"\s*:\s*"?([\d.]+)"?/)?.[1]);
  const sale = num(limpio.match(/"salePrice"\s*:\s*"?([\d.]+)"?/)?.[1]);
  const am = limpio.match(/"(?:area|areac)"\s*:\s*"?([\d.]+)"?/);
  const visP = limpio.match(/\$\s*([\d.]{5,})/);
  const visA = limpio.match(/(\d{2,4}(?:\.\d+)?)\s*m[²2]/);
  const title = (html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? '').trim();
  const barrio = barrioDeTexto(`${title},`) ?? barrioDeSlug(url);
  const venta = sale != null || (/venta/i.test(`${title} ${url}`) && !/arriendo/i.test(`${title} ${url}`));
  return {
    operacion: venta ? 'venta' : 'arriendo',
    precioCOP: rent ?? sale ?? num(visP?.[1]),
    areaM2: num(am?.[1]) ?? num(visA?.[1]),
    barrio,
    ubicacion: barrio ? `Medellín, ${barrio}` : 'Medellín',
    confianza: 'media',
  };
}

const EXTRACTORES: Record<Fuente, (html: string, url: string) => Extraido> = {
  fincaraiz: extFincaraiz,
  metrocuadrado: extMetrocuadrado,
  ciencuadras: extCiencuadras,
};

function fuenteDe(host: string): Fuente {
  if (host.includes('fincaraiz')) return 'fincaraiz';
  if (host.includes('metrocuadrado')) return 'metrocuadrado';
  return 'ciencuadras';
}

/** Fetch con máx. 3 redirects y verificación de allowlist en cada salto. */
async function traerHtml(url: string, signal: AbortSignal): Promise<string> {
  let actual = url;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const r = await fetch(actual, {
      headers: { 'user-agent': UA, accept: 'text/html' },
      signal,
      redirect: 'manual',
    });
    if ([301, 302, 303, 307, 308].includes(r.status)) {
      const loc = r.headers.get('location');
      if (!loc || i === MAX_REDIRECTS) throw new Error('redirects');
      actual = new URL(loc, actual).toString();
      if (!permitido(hostOf(actual))) throw new Error('fuera-allowlist');
      continue;
    }
    if (!r.ok) throw new Error(`http ${r.status}`);
    return r.text();
  }
  throw new Error('redirects');
}

function fallo(res: VercelResponse, status: number, error: string) {
  return res.status(status).json({ ok: false, error, mensaje: MENSAJE_FALLO, conservarInput: true });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'metodo' });
  const url = (req.body as { url?: unknown } | undefined)?.url;
  let host = '';
  try {
    host = hostOf(String(url));
  } catch {
    /* url inválida */
  }
  if (typeof url !== 'string' || !/^https?:\/\//.test(url) || !permitido(host)) {
    return fallo(res, 422, 'no_compatible');
  }
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const html = await traerHtml(url, ctl.signal);
    const fuente = fuenteDe(host);
    const ext = EXTRACTORES[fuente](html, url);
    const faltantes: string[] = [];
    if (!ext.precioCOP) faltantes.push('precioCOP');
    if (!ext.areaM2) faltantes.push('areaM2');
    // shortcut: barrio solo no-vacío; validar contra data/barrios.json cuando T4 lo llene.
    if (!ext.barrio) faltantes.push('barrio');
    if (faltantes.length === 3) return fallo(res, 502, 'no_extraible');
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=60');
    return res.status(200).json({
      ok: true,
      fuente,
      operacion: ext.operacion,
      precioCOP: ext.precioCOP,
      areaM2: ext.areaM2,
      barrio: ext.barrio,
      ubicacion: ext.ubicacion,
      confianza: faltantes.length ? 'media' : ext.confianza,
      faltantes,
      avisoPrecision: 'Análisis por barrio · precisión reducida. Confirma el barrio abajo.',
      sourceUrl: url,
    });
  } catch {
    return fallo(res, 502, 'no_extraible');
  } finally {
    clearTimeout(t);
  }
}
