import type { VercelRequest, VercelResponse } from '../_tipos';
import { cache, copia, q, vivo } from './_vivo';

const FS = 'https://utility.arcgis.com/usrsvcs/servers/b97b082ae9b44544b579f9e4d7a97d4c/rest/services/Hosted/ServiciosOpenData_gdb/FeatureServer/1/query';
const FUENTE = 'Metro de Medellín open data (sin licencia explícita)';
const CORTE = '2026-12-02';

function havM(aLon: number, aLat: number, bLon: number, bLat: number): number {
  const R = 6371000;
  const dLa = ((bLat - aLat) * Math.PI) / 180;
  const dLo = ((bLon - aLon) * Math.PI) / 180;
  const s = Math.sin(dLa / 2) ** 2 + Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

type Est = { lon: number; lat: number; estacion: string; sistema: string; linea: string };

function masCercana(estaciones: Est[], lon: number, lat: number): { e: Est; m: number } | null {
  let best: { e: Est; m: number } | null = null;
  for (const e of estaciones) {
    const m = havM(lon, lat, e.lon, e.lat);
    if (!best || m < best.m) best = { e, m };
  }
  return best;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cache(res);
  const lon = Number(q(req.query.lon));
  const lat = Number(q(req.query.lat));
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return res.status(422).json({ ok: false, error: 'faltan_lon_lat' });
  const notar = (e: Est, m: number, fria: boolean) => res.status(200).json({
    ok: true, copia: fria,
    ...(fria ? { aviso: `Fuente en vivo no disponible; estaciones al corte ${CORTE}.` } : {}),
    estacion: e.estacion, sistema: e.sistema, linea: e.linea,
    dist_m: Math.round(m), min_pie: Math.round(m / 80),
    metodo: 'línea recta (haversiana), no red peatonal',
    aviso_encicla: 'EnCicla no incluido por falta de dato abierto.',
    fuente: FUENTE, corte: CORTE,
  });
  try {
    const j = await vivo(`${FS}?where=1%3D1&outFields=linea%2Cestacion%2Csentido%2Csistema%2Clabel%2Ctipo&returnGeometry=true&outSR=4326&f=json`);
    const feats = (j.features ?? []) as Array<{ geometry: { x: number; y: number }; attributes: any }>;
    if (!feats.length) throw new Error('sin estaciones en vivo');
    const est: Est[] = feats.map((f) => ({
      lon: f.geometry.x, lat: f.geometry.y,
      estacion: f.attributes.estacion ?? f.attributes.label ?? 'Estación',
      sistema: f.attributes.sistema ?? '', linea: f.attributes.linea ?? '',
    }));
    const best = masCercana(est, lon, lat);
    if (!best) throw new Error('sin cálculo');
    return notar(best.e, best.m, false);
  } catch {
    const fria = (await copia('estaciones.json')) as any;
    const est: Est[] = (fria.estaciones ?? []) as Est[];
    const best = masCercana(est, lon, lat);
    if (!best) {
      return res.status(200).json({
        ok: true, copia: true, aviso: `Fuente en vivo no disponible; estaciones al corte ${fria.corte ?? CORTE}.`,
        estacion: null, dist_m: null, min_pie: null,
        metodo: 'línea recta (haversiana), no red peatonal',
        aviso_encicla: 'EnCicla no incluido por falta de dato abierto.',
        fuente: FUENTE, corte: fria.corte ?? CORTE,
      });
    }
    return notar(best.e, best.m, true);
  }
}
