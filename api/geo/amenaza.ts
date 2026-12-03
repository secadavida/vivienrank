import type { VercelRequest, VercelResponse } from '../_tipos';
import { cache, copia, q, vivo } from './_vivo';

const MASA = 'https://www.medellin.gov.co/servidormapas/rest/services/ordenamiento_ter/VM_05_Amenazas_Movimientos_Masa/MapServer/2/query';
const INUN = 'https://www.medellin.gov.co/servidormapas/rest/services/ordenamiento_ter/VM_06_Amenazas_Inundaciones/MapServer/2/query';
const FUENTE = 'GeoMedellín VM_05/VM_06 (POT Acuerdo 48/2014)';
const CORTE = '2014-12-17';
const FIELDS = 'outFields=codigo%2Ccategoria%2Cgrado_amenaza%2Cfecha_adopcion&returnGeometry=false&f=pjson';
const NOTA_LEGAL = 'Zona con amenaza {grado} por {origen} según POT Acuerdo 48/2014 (corte dic-2014). Antes de firmar, revisa el estudio geotécnico del proyecto y exige póliza que cubra estos eventos. Este semáforo orienta, no reemplaza un concepto técnico predial.';

const RANGO: Record<string, number> = { Alta: 4, Media: 3, Baja: 2, 'Muy Baja': 1 };

async function grado(base: string, lon: number, lat: number): Promise<string | null> {
  const punto = `${base}?geometry=%7B%22x%22%3A${lon}%2C%22y%22%3A${lat}%2C%22spatialReference%22%3A%7B%22wkid%22%3A4326%7D%7D&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&${FIELDS}`;
  try {
    const j = await vivo(punto);
    const g = j.features?.[0]?.attributes?.grado_amenaza as string | undefined;
    if (g) return g;
  } catch { /* reintenta con buffer */ }
  // Buffer ~200 m como envelope (el punto a veces da 400/vacío, T3).
  const d = 0.0018;
  const env = `${base}?geometry=${lon - d}%2C${lat - d}%2C${lon + d}%2C${lat + d}&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&${FIELDS}`;
  const j = await vivo(env);
  return (j.features?.[0]?.attributes?.grado_amenaza as string | undefined) ?? null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cache(res);
  const lon = Number(q(req.query.lon));
  const lat = Number(q(req.query.lat));
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return res.status(422).json({ ok: false, error: 'faltan_lon_lat' });
  try {
    const [masa, inun] = await Promise.all([grado(MASA, lon, lat), grado(INUN, lon, lat)]);
    const peor = [masa, inun].sort((a, b) => (RANGO[b ?? ''] ?? 0) - (RANGO[a ?? ''] ?? 0))[0];
    const origen = peor === masa ? 'movimientos en masa' : peor === inun ? 'inundación' : null;
    const mapa: Record<string, { semaforo: string; score: number }> = {
      Alta: { semaforo: 'Rojo', score: 20 },
      Media: { semaforo: 'Amarillo', score: 55 },
      Baja: { semaforo: 'Verde', score: 85 },
    };
    const s = (peor ? mapa[peor] : undefined) ?? { semaforo: 'Verde', score: 100 };
    return res.status(200).json({
      ok: true, copia: false, semaforo: s.semaforo, score: s.score,
      grado: peor ?? 'Sin clasificar', origen,
      detalle: { masa: masa ?? 'Sin clasificar', inundacion: inun ?? 'Sin clasificar' },
      nota: s.semaforo === 'Verde' && s.score === 100
        ? 'Fuera de zona clasificada POT (no equivale a riesgo cero).'
        : s.semaforo === 'Verde'
          ? 'Amenaza baja según POT; sin nota legal obligatoria.'
          : NOTA_LEGAL.replace('{grado}', (peor ?? '').toLowerCase()).replace('{origen}', origen ?? ''),
      fuente: FUENTE, corte: CORTE,
    });
  } catch {
    const fria = (await copia('amenaza.json')) as any;
    return res.status(200).json({
      ok: true, copia: true, aviso: `Fuente en vivo no disponible; datos al corte ${fria.corte ?? CORTE}.`,
      semaforo: null, score: null, fuente: FUENTE, corte: fria.corte ?? CORTE,
    });
  }
}
