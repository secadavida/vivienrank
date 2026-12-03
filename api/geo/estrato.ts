import type { VercelRequest, VercelResponse } from '../_tipos';
import { cache, copia, q, vivo } from './_vivo';

const GP = 'https://www.medellin.gov.co/servidormapas/rest/services/ServiciosCatastro/UbicaCoordenadaPredio/GPServer/Ubica%20Coordenada%20Predio/execute';
const FUENTE = 'Catastro vía GeoMedellín UbicaCoordenadaPredio + MEData Información Predios (CC BY-SA 4.0)';
const CORTE = '2026-10-15';

// lon/lat (4326) → Web Mercator (3857), que es lo que exige el GPServer.
function a3857(lon: number, lat: number): { x: number; y: number } {
  const x = (lon * 20037508.34) / 180;
  const r = Math.min(Math.max(lat, -85.05), 85.05) * (Math.PI / 180);
  const y = Math.log(Math.tan(Math.PI / 4 + r / 2)) * (20037508.34 / Math.PI);
  return { x, y };
}

function campo(xml: string, nombre: string): string {
  const m = xml.match(new RegExp(`<${nombre}>([^<]*)</${nombre}>`, 'i'));
  return (m?.[1] ?? '').trim();
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cache(res);
  const lon = Number(q(req.query.lon));
  const lat = Number(q(req.query.lat));
  const barrio = q(req.query.barrio).trim();
  try {
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) throw new Error('sin punto: degrada a barrial');
    const { x, y } = a3857(lon, lat);
    const j = await vivo(`${GP}?f=pjson&coordenada_x_longitud=${x}&coordenada_y_latitud=${y}&srid=3857`);
    const xml = (j.results?.[0]?.value ?? '') as string;
    const estratoTxt = campo(xml, 'estrato');
    if (!xml || estratoTxt === '' || /nil/i.test(estratoTxt)) throw new Error('fuera de catastro');
    const estrato = Number(estratoTxt);
    if (estrato === 0) {
      return res.status(200).json({
        ok: true, copia: false, estrato: 0, precision: 'predial',
        etiqueta: 'Lote no residencial (parque, equipamiento o vía): no aplica estrato 1–6.',
        barrio: campo(xml, 'nombre_barrio') || null, comuna: campo(xml, 'nombre_comuna') || null,
        fuente: FUENTE, corte: CORTE,
      });
    }
    return res.status(200).json({
      ok: true, copia: false, estrato, precision: 'predial',
      etiqueta: `Estrato oficial ${estrato} del lote.`,
      barrio: campo(xml, 'nombre_barrio') || null, comuna: campo(xml, 'nombre_comuna') || null,
      cbml: campo(xml, 'cbml') || null, fuente: FUENTE, corte: CORTE,
    });
  } catch {
    // Degradación a promedio barrial (T4): 0/nil o GP caído.
    const fria = (await copia('estrato.json')) as any;
    const corte = fria.corte ?? CORTE;
    const entrada = barrio ? fria.predominante_por_barrio?.[barrio] : undefined;
    return res.status(200).json({
      ok: true, copia: true,
      aviso: `Sin estrato predial (lote no residencial o fuera de catastro); se usa promedio barrial al corte ${corte}.`,
      estrato: entrada?.estrato ?? null, precision: 'barrial',
      etiqueta: entrada ? `Estrato predominante ${entrada.estrato} del barrio (precisión barrial).`
        : 'Sin dato barrial congelado para este barrio.',
      fuente: FUENTE, corte,
    });
  }
}
