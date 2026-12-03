import { useEffect, useState } from 'preact/hooks';
import { Link } from 'wouter';
import './FichaPage.css';
import { etiqueta as etiquetaScore, score as scorePonderado } from '../../lib/scoring';
import { PESOS_DEFAULT, normalizar, type Pesos } from '../../lib/pesos';
import { distanciaM, minutosPie } from '../../lib/geo';
import { guardarEnRanking, setUltima, type Ficha } from '../../lib/storage';
import { FichaDiagnostico } from '../../components/ficha-diagnostico/FichaDiagnostico';

type Extraido = {
  operacion?: string; precioCOP?: number | null; areaM2?: number | null;
  barrio?: string | null; sourceUrl?: string; lon?: number | null; lat?: number | null;
};

// Centroide aproximado de muestras reales T2 (solo centra mapa/buffer; no es dato predial).
const CENTROIDES: Record<string, { lon: number; lat: number }> = {
  laureles: { lon: -75.5998, lat: 6.2442 },
  poblado: { lon: -75.57, lat: 6.2083 },
  belen: { lon: -75.599, lat: 6.2306 },
};

// Muestra real T6 P3 (Ciencuadras, Laureles): permite abrir /ficha directo con copias congeladas.
const MUESTRA_FIJA = { operacion: 'arriendo', precioCOP: 4700000, areaM2: 86, barrio: 'Laureles', sourceUrl: '' };

// Predominancia real T2 (buffer 200 m Laureles, ponderada por shape_area) — respaldo si /api/geo/pot viene vacío.
const POT_PILOTO = [
  { clase: 'baja mixtura', pct: 62.3, sub: 90 },
  { clase: 'alta mixtura', pct: 24.0, sub: 32 },
  { clase: 'media mixtura', pct: 8.5, sub: 65 },
  { clase: 'espacio público', pct: 2.9, sub: 80 },
  { clase: 'dotacional', pct: 2.4, sub: 60 },
];
// shortcut: bandas propuestas sin calibrar con piloto; upgrade tras 10–15 casos (PRD §5).
function subPrecioPorDesviacion(dev: number | null): number {
  if (dev == null) return 50;
  const d = Math.abs(dev);
  if (d <= 0.1) return 90;
  if (d <= 0.2) return 70;
  if (d <= 0.3) return 50;
  return 30;
}
function etiquetaPrecio(dev: number | null): string {
  if (dev == null) return 'Sin referencia congelada';
  if (dev < -0.1) return 'Por debajo del rango';
  if (dev > 0.1) return 'Por encima del rango';
  return 'En rango';
}
function subPotPorClase(clase: string | null): number {
  const c = (clase ?? '').toLowerCase();
  if (c.includes('baja')) return 90;
  if (c.includes('media')) return 65;
  if (c.includes('dotacional') || c.includes('equipamiento')) return 60;
  if (c.includes('espacio') || c.includes('parque') || c.includes('verde')) return 80;
  if (c.includes('alta') || c.includes('actividad') || c.includes('transform')) return 32;
  return 50;
}
function subRiesgoPorGrado(grado: string | null): { sub: number; sem: string } {
  const g = (grado ?? '').toLowerCase();
  if (g.includes('alta')) return { sub: 20, sem: 'Rojo' };
  if (g.includes('media')) return { sub: 55, sem: 'Amarillo' };
  if (g.includes('baja') && !g.includes('muy')) return { sub: 85, sem: 'Verde' };
  return { sub: 100, sem: 'Verde' }; // muy baja o sin polígono clasificado (T3)
}
function subConectividad(distM: number | null): number {
  if (distM == null) return 50;
  if (distM <= 400) return 100;
  if (distM <= 800) return 70;
  if (distM <= 1500) return 40;
  return 15;
}
function subCoherenciaEstrato(anunciado: number | null, oficial: number | null): number {
  if (oficial == null || oficial === 0) return 50;
  if (anunciado == null) return 80;
  const d = Math.abs(anunciado - oficial);
  if (d === 0) return 100;
  if (d === 1) return 60;
  return 25;
}

function num(v: unknown): number | null {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : (v as number);
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
}
function normClave(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}
function conTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((res) => setTimeout(() => res(null), ms))]);
}
const fmtCOP = (n: number) => new Intl.NumberFormat('es-CO').format(Math.round(n));

function leerEntrada(): Extraido {
  try {
    const raw = sessionStorage.getItem('vivienrank:extraido');
    if (raw) {
      const e = JSON.parse(raw) as Extraido;
      if (num(e.precioCOP) && num(e.areaM2)) return e;
    }
  } catch { /* sin sesión: se usa la muestra fija */ }
  return MUESTRA_FIJA;
}
function leerPesos(): Pesos {
  try {
    const raw = sessionStorage.getItem('vivienrank:pesos');
    if (raw) {
      const p = JSON.parse(raw) as Pesos;
      if ([p.precio, p.pot, p.riesgo, p.transporte].every((v) => typeof v === 'number')) return normalizar(p);
    }
  } catch { /* default */ }
  return PESOS_DEFAULT;
}

export function FichaPage() {
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [error, setError] = useState('');
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    let vivo = true;
    (async () => {
      const e = leerEntrada();
      const pesos = leerPesos();
      const precio = num(e.precioCOP) ?? MUESTRA_FIJA.precioCOP;
      const area = num(e.areaM2) ?? MUESTRA_FIJA.areaM2;
      const barrio = (e.barrio ?? MUESTRA_FIJA.barrio) || MUESTRA_FIJA.barrio;
      const clave = normClave(barrio);
      const centroide = Object.entries(CENTROIDES).find(([k]) => clave.includes(k))?.[1] ?? null;
      const lonExacta = num(e.lon);
      const latExacta = num(e.lat);
      const punto = lonExacta != null && latExacta != null ? { lon: lonExacta, lat: latExacta } : centroide;
      const precision =
        punto && lonExacta != null ? 'Punto exacto · máxima precisión'
        : punto ? 'Buffer 200 m (centroide barrial) · precisión reducida'
        : 'Barrio · precisión reducida';

      const { getGeo } = await import('../../lib/api');
      async function lee(recurso: string, params: Record<string, string>): Promise<any> {
        try {
          const r = await conTimeout(getGeo(recurso, params), 4000);
          return (r as any)?.datos ?? r ?? null;
        } catch {
          return null;
        }
      }
      const q: Record<string, string> = punto ? { lon: String(punto.lon), lat: String(punto.lat), buf: '200' } : { barrio };
      const [refRaw, potRaw, ameRaw, estRaw, sitRaw] = await Promise.all([
        lee('referencia-m2', { barrio }), lee('pot', q), lee('amenaza', q), lee('estrato', q), lee('estaciones', q),
      ]);

      // Precio: mediana barrial (T1) o degradación honesta sin cifra inventada.
      const refBarrio = refRaw?.mediana_por_barrio?.[clave] ?? refRaw?.mediana_por_barrio?.[barrio];
      const mediana = num(refBarrio?.mediana_m2) ?? num(refRaw?.mediana_m2) ?? num(refRaw?.mediana);
      const m2 = precio / area;
      const dev = mediana ? (m2 - mediana) / mediana : null;
      const subPrecio = subPrecioPorDesviacion(dev);
      const pctTxt = dev == null ? 's/d' : `${dev > 0 ? '+' : ''}${Math.round(dev * 100)}%`;
      const precioValor = mediana
        ? `$${fmtCOP(m2)}/m² · ${etiquetaPrecio(dev)} (${pctTxt} vs mediana $${fmtCOP(mediana)})`
        : `$${fmtCOP(m2)}/m² · ${etiquetaPrecio(null)} para este barrio`;
      const precioFuente = `MEData Información Predios (CC BY-SA 4.0) + Catastro · corte ${refRaw?.corte ?? refBarrio?.corte ?? '2026-10-15'} · copia local`;

      // POT: contrato T2 ({clase, etiqueta, score}) o respaldo piloto ponderado por área.
      const potClase: string | null = potRaw?.clase ?? potRaw?.areagraluso ?? null;
      const potSubApi = num(potRaw?.score);
      const potSub = potSubApi ?? (potClase ? subPotPorClase(potClase) : Math.round(POT_PILOTO.reduce((a, p) => a + (p.pct * p.sub) / 100, 0)));
      const potValor = potRaw?.etiqueta
        ?? (potClase ? `${potClase} · ${potClase.toLowerCase().includes('baja') ? 'residencial tranquila' : 'revisar actividad/nocturnidad'}` : 'Residencial tranquila con influencia de alta actividad cercana');
      const potFuente = `POT Acuerdo 48/2014 · consulta ${potRaw?.corte ?? '2026-12-03'} · copia local`;

      // Riesgo: peor grado masa+inundación (T3) o respaldo Laureles (masa Baja / inundación Muy Baja).
      const grados = [ameRaw?.masa, ameRaw?.inundacion, ameRaw?.grado ?? ameRaw?.grado_amenaza].filter((g): g is string => typeof g === 'string');
      const grado = grados.sort((a, b) => subRiesgoPorGrado(a).sub - subRiesgoPorGrado(b).sub)[0]
        ?? (clave.includes('laureles') ? 'Baja' : null);
      const { sub: subRiesgo, sem } = subRiesgoPorGrado(grado);
      const riesgoValor = grado
        ? `Riesgo ${sem === 'Verde' ? 'bajo' : sem === 'Amarillo' ? 'medio' : 'alto'} (${sem}) · amenaza ${grado.toLowerCase()} por movimientos en masa${sem !== 'Verde' ? ' · revisa estudio geotécnico/póliza antes de firmar' : ''}`
        : `Sin amenaza clasificada en el punto (${sem}) · no equivale a riesgo cero`;
      const riesgoFuente = `POT Acuerdo 48/2014 (VM_05/VM_06) · corte ${ameRaw?.corte ?? '2014-12-17'} · copia local`;

      // Estrato + transporte combinado 50/50 (PRD §5).
      const oficial = num(estRaw?.estrato) ?? num(estRaw?.predominante_por_barrio?.[clave]) ?? (clave.includes('laureles') ? 5 : clave.includes('belen') ? 4 : null);
      let estacion: { nombre: string; dist: number } | null = null;
      const lista = Array.isArray(sitRaw?.estaciones) ? sitRaw.estaciones : [];
      const candidatas = lista.length ? lista : [
        { nombre: 'Cisneros (Línea B)', lon: -75.57515, lat: 6.24905 },
        { nombre: 'Alpujarra (Línea A)', lon: -75.57143, lat: 6.24292 },
        { nombre: 'Exposiciones (Línea A)', lon: -75.57316, lat: 6.23842 },
      ];
      if (punto) {
        for (const c of candidatas) {
          const lo = num((c as any).lon ?? (c as any).lng);
          const la = num((c as any).lat);
          if (lo == null || la == null) continue;
          const d = distanciaM(punto, { lon: lo, lat: la });
          if (!estacion || d < estacion.dist) estacion = { nombre: String((c as any).nombre ?? (c as any).estacion ?? 'SITVA'), dist: d };
        }
      }
      if (!estacion && num(sitRaw?.dist_m) != null) estacion = { nombre: String(sitRaw?.nombre ?? 'SITVA'), dist: num(sitRaw?.dist_m) ?? 0 };
      const subCon = subConectividad(estacion ? estacion.dist : null);
      const subEst = subCoherenciaEstrato(null, oficial);
      const subTransporte = Math.round((subEst + subCon) / 2);
      const estratoValor = estacion
        ? `Estrato ${oficial ?? 's/d'} · ${fmtCOP(estacion.dist)} m a ${estacion.nombre} (~${minutosPie(estacion.dist)} min a pie)`
        : `Estrato ${oficial ?? 's/d'} · sin estación cercana en la copia`;
      const estratoFuente = `Catastro + MEData oct-2026 · Metro open data ${sitRaw?.corte ?? '2026-12-02'} · línea recta a 80 m/min, sin EnCicla`;

      const total = scorePonderado(pesos, { precio: subPrecio, pot: potSub, riesgo: subRiesgo, transporte: subTransporte });
      const f: Ficha = {
        score: total, etiqueta: etiquetaScore(total), precision,
        precio: { valor: precioValor, fuente: precioFuente },
        pot: { valor: potValor, fuente: potFuente },
        riesgo: { valor: riesgoValor, fuente: riesgoFuente },
        estrato: { valor: estratoValor, fuente: estratoFuente },
        punto,
        anuncio: { operacion: e.operacion ?? 'arriendo', precioCOP: precio, areaM2: area, barrio, url: e.sourceUrl ?? '' },
      };
      if (vivo) {
        setFicha(f);
        try { setUltima(f); } catch { /* sesión llena: la ficha en pantalla sigue válida */ }
      }
    })().catch(() => {
      if (vivo) setError('No pudimos consultar las fuentes oficiales. Revisa tu conexión e intenta de nuevo.');
    });
    return () => { vivo = false; };
  }, []);

  if (error) {
    return (
      <main class="ficha-page">
        <p class="aviso" role="alert">{error}</p>
        <Link href="/">Volver a analizar</Link>
      </main>
    );
  }
  if (!ficha) {
    return (
      <main class="ficha-page">
        <p class="estado">Calculando diagnóstico con datos oficiales…</p>
      </main>
    );
  }
  return (
    <main class="ficha-page">
      <FichaDiagnostico
        ficha={ficha}
        onGuardar={() => { guardarEnRanking(ficha); setGuardado(true); }}
      />
      {guardado && <p class="aviso" role="status">Guardado en tu ranking ✓</p>}
      <Link href="/ranking">Ver ranking →</Link>
    </main>
  );
}
