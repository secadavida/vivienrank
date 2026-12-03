import type { VercelRequest, VercelResponse } from '../_tipos';
import { cache, copia, q, vivo } from './_vivo';

const BASE = 'https://www.medellin.gov.co/servidormapas/rest/services/ordenamiento_ter/VM_23_Uso_General_Suelo_Urbano/MapServer/2/query';
const FUENTE = 'GeoMedellín VM_23 Uso_General_Suelo (POT Acuerdo 48/2014)';
const CORTE = '2014-12-17';

const ETIQUETA: Record<string, { etiqueta: string; score: number }> = {
  'Áreas de baja mixtura': { etiqueta: 'Residencial tranquila', score: 90 },
  'Áreas y corredores de media mixtura': { etiqueta: 'Zona mixta moderada (comercio barrial)', score: 65 },
  'Áreas y corredores de alta mixtura': { etiqueta: 'Alta actividad (ruido/movimiento nocturno)', score: 35 },
  'Uso Dotacional': { etiqueta: 'Equipamientos (colegios, salud) — flujo diurno', score: 60 },
};

function etiquetaDe(clase: string): { etiqueta: string; score: number } {
  if (ETIQUETA[clase]) return ETIQUETA[clase];
  if (/espacio p[uú]blico/i.test(clase)) return { etiqueta: 'Parque/zona verde cercana', score: 80 };
  return { etiqueta: 'Zona mixta (sin mayoría clara)', score: 55 };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cache(res);
  const lon = Number(q(req.query.lon));
  const lat = Number(q(req.query.lat));
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return res.status(422).json({ ok: false, error: 'faltan_lon_lat' });
  const buf = Math.max(0, Number(q(req.query.buf)) || 200);
  const geo = `${lon},${lat}`;
  // shortcut: predominancia por shape_area tal como viene (un polígono puede salir
  // recortado por el buffer y su shape_area es la original; upgrade: intersectar en proxy si el piloto lo exige).
  const url = `${BASE}?geometry=${geo}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects`
    + `&distance=${buf}&units=esriSRUnit_Meter&outFields=areagraluso%2Csubcategoria%2Cshape_area&returnGeometry=false&f=json`;
  try {
    const j = await vivo(url);
    const feats = (j.features ?? []) as Array<{ attributes: { areagraluso: string; subcategoria: string; shape_area: number } }>;
    if (!feats.length) throw new Error('sin cobertura POT en el punto/buffer');
    const areaPor: Record<string, number> = {};
    const subPor: Record<string, Record<string, number>> = {};
    let total = 0;
    for (const f of feats) {
      const a = f.attributes;
      const area = Number(a.shape_area) || 0;
      total += area;
      areaPor[a.areagraluso] = (areaPor[a.areagraluso] ?? 0) + area;
      subPor[a.areagraluso] = subPor[a.areagraluso] ?? {};
      subPor[a.areagraluso][a.subcategoria] = (subPor[a.areagraluso][a.subcategoria] ?? 0) + area;
    }
    const porcentajes = Object.entries(areaPor).map(([clase, area]) => ({
      clase, pct: total ? Math.round((area / total) * 1000) / 10 : 0,
    })).sort((a, b) => b.pct - a.pct);
    const top = porcentajes[0];
    const subs = subPor[top.clase];
    const sub = Object.entries(subs).sort((a, b) => b[1] - a[1])[0][0];
    const base = etiquetaDe(top.clase);
    const etiqueta = top.pct >= 50 ? base.etiqueta
      : `Zona mixta: ${porcentajes.slice(0, 2).map((p) => `${p.clase} ${p.pct}%`).join(' + ')}`;
    const score = top.pct >= 50 ? base.score
      : Math.round(porcentajes.reduce((s, p) => s + etiquetaDe(p.clase).score * (p.pct / 100), 0));
    return res.status(200).json({
      ok: true, copia: false, clase: top.clase, sub, porcentajes, etiqueta, score,
      fuente: FUENTE, corte: CORTE,
    });
  } catch {
    const fria = (await copia('pot.json')) as any;
    return res.status(200).json({
      ok: true, copia: true, aviso: `Fuente en vivo no disponible; datos al corte ${fria.corte ?? CORTE}.`,
      clase: null, sub: null, porcentajes: [], etiqueta: 'Sin dato POT (fuente caída)', score: null,
      fuente: FUENTE, corte: fria.corte ?? CORTE,
    });
  }
}
