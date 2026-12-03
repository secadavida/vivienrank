import type { VercelRequest, VercelResponse } from '../_tipos';
import { cache, copia, q, vivo } from './_vivo';

// shortcut: la mediana siempre sale de la copia congelada (agregación offline CSV⨝ArcGIS,
// T1: el CSV de 92 MB no se puede agregar por request); en vivo solo se valida el barrio.
// Upgrade: precalcular mediana por manzana si el piloto lo pide.
const BARRIOS = 'https://www.medellin.gov.co/servidormapas/rest/services/ServiciosCatastro/ide_catastro/MapServer/2/query';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cache(res);
  const barrio = q(req.query.barrio).trim();
  if (!barrio) return res.status(422).json({ ok: false, error: 'falta_barrio' });
  const fria = (await copia('referencia-m2.json')) as any;
  const corte = fria.corte ?? '2026-10-15';
  const fuente = fria.fuente ?? 'MEData Información Predios (CC BY-SA 4.0)';
  const entrada = fria.mediana_por_barrio?.[barrio];
  let nombre: string | null = null;
  try {
    const j = await vivo(`${BARRIOS}?where=codigo%3D'${encodeURIComponent(barrio)}'&outFields=codigo%2Cnombre&returnGeometry=false&f=json`);
    nombre = j.features?.[0]?.attributes?.nombre ?? null;
  } catch {
    return res.status(200).json({
      ok: true, copia: true, aviso: `Fuente en vivo no disponible; datos al corte ${corte}.`,
      barrio: { codigo: barrio, nombre: nombre ?? entrada?.nombre ?? null },
      mediana_m2: entrada?.mediana_m2 ?? null, n: entrada?.n ?? 0,
      nota: 'Referencia catastral por barrio, no precio de mercado; precisión reducida.',
      fuente, corte,
    });
  }
  if (!nombre && !entrada) return res.status(404).json({ ok: false, error: 'barrio_no_encontrado' });
  return res.status(200).json({
    ok: true, copia: false,
    barrio: { codigo: barrio, nombre: nombre ?? entrada?.nombre ?? null },
    mediana_m2: entrada?.mediana_m2 ?? null, n: entrada?.n ?? 0,
    nota: entrada ? 'Referencia catastral por barrio, no precio de mercado.'
      : `Barrio válido en catastro pero sin mediana congelada al corte ${corte}.`,
    fuente, corte,
  });
}
