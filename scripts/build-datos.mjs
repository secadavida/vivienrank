// build-datos.mjs — Congela data/*.json desde fuentes oficiales (paso 2 del reto).
// Uso: node scripts/build-datos.mjs [--solo=barrios|estaciones|csv|referencia|pot|amenaza]
// El CSV de 92 MB se descarga a /tmp (NO va al repo). Todo fetch lleva UA de navegador
// (servidormapas responde 403 sin ella). Requiere Node 18+ (fetch nativo), sin dependencias.
import { writeFile, mkdir } from 'node:fs/promises';
import { createWriteStream, createReadStream, existsSync, statSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { pipeline } from 'node:stream/promises';
import { finished } from 'node:stream';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'data');
const TMP = '/tmp/opencode';
const UA = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36' };
const PILOTO = ['11', '14', '16']; // Laureles, Poblado, Belén
const SOLO = (process.argv.find(a => a.startsWith('--solo=')) || '').slice(7);
const run = (paso) => !SOLO || SOLO === paso || (SOLO === 'csv' && paso === 'csv');

async function getJSON(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    const r = await fetch(url, { headers: UA });
    if (r.ok) return r.json();
    if (i === tries - 1) throw new Error(`GET ${r.status} ${url.slice(0, 160)}`);
    await new Promise(r2 => setTimeout(r2, 1500 * (i + 1)));
  }
}
// Paginado ArcGIS (maxRecordCount 1000/2000): resultOffset/resultRecordCount.
async function paginado(base, extra, todo = () => false) {
  const out = [];
  let offset = 0;
  for (;;) {
    const d = await getJSON(`${base}&resultOffset=${offset}&resultRecordCount=1000${extra}`);
    const feats = d.features || [];
    out.push(...feats);
    if (feats.length < 1000 || todo()) break;
    offset += 1000;
  }
  return out;
}
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const MAP5 = 'https://www.medellin.gov.co/servidormapas/rest/services/ServiciosCiudad/MAP5_Cartobase/MapServer/1/query';
const CONS = 'https://www.medellin.gov.co/servidormapas/rest/services/ServiciosCatastro/Base_Catastral/MapServer/5/query';
const POT = 'https://www.medellin.gov.co/servidormapas/rest/services/ordenamiento_ter/VM_23_Uso_General_Suelo_Urbano/MapServer/2/query';
const MASA = 'https://www.medellin.gov.co/servidormapas/rest/services/ordenamiento_ter/VM_05_Amenazas_Movimientos_Masa/MapServer/2/query';
const INUN = 'https://www.medellin.gov.co/servidormapas/rest/services/ordenamiento_ter/VM_06_Amenazas_Inundaciones/MapServer/2/query';
const SITVA = 'https://utility.arcgis.com/usrsvcs/servers/b97b082ae9b44544b579f9e4d7a97d4c/rest/services/Hosted/ServiciosOpenData_gdb/FeatureServer/1/query';
const CSV_URL = 'https://medata.app.medellin.gov.co/sites/default/files/distribution/1-014-26-000298/informacion_predios.csv';
const CSV = join(TMP, 'informacion_predios.csv');

// 1. barrios: 332 atributos + polígonos simplificados solo piloto.
async function pasoBarrios() {
  const attrs = await paginado(`${MAP5}?where=1%3D1&returnGeometry=false&outFields=codigo%2Cnombre%2Cnombre_comuna_corregimiento&f=pjson`, '', () => true);
  // 1 sola página (332 < 1000); paginado sale en la 1ª iteración.
  const barrios = attrs.map(f => ({ codigo: f.attributes.codigo, nombre: f.attributes.nombre, comuna: f.attributes.nombre_comuna_corregimiento }));
  const poligonos = [];
  const q = encodeURIComponent("nombre_comuna_corregimiento IN ('Laureles Estadio','El Poblado','Belén')");
  const feats = await getJSON(`${MAP5}?where=${q}&outFields=codigo%2Cnombre%2Cnombre_comuna_corregimiento&outSR=4326&geometryPrecision=5&f=pjson`, 3).then(d => d.features);
  for (const f of feats) poligonos.push({ codigo: f.attributes.codigo, nombre: f.attributes.nombre, comuna: f.attributes.nombre_comuna_corregimiento, anillos: f.geometry?.rings || [] });
  const porCodigo = Object.fromEntries(barrios.map(b => [b.codigo, b]));
  const centros = {}; // centroide del bbox por barrio (para pot/amenaza)
  for (const p of poligonos) {
    const xs = p.anillos.flat(2).filter((_, i) => i % 2 === 0), ys = p.anillos.flat(2).filter((_, i) => i % 2 === 1);
    if (!xs.length) continue;
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    centros[p.codigo] ??= { lon: (x0 + x1) / 2, lat: (y0 + y1) / 2, bbox: [x0, y0, x1, y1] };
    if (porCodigo[p.codigo]) porCodigo[p.codigo].bbox = centros[p.codigo].bbox;
  }
  await writeFile(join(DATA, 'barrios.json'), JSON.stringify({
    fuente: 'GeoMedellín MAP5_Cartobase capa Barrio Vereda (332 entidades)', licencia: 'CC BY-SA (Alcaldía de Medellín)',
    corte: '2014-12-17 (fecha_actualizacion del servicio)', total: barrios.length,
    nota: 'Autocomplete offline con codigo/nombre/comuna; poligonos piloto 11/14/16 en 4326 con precision 5 (62 features, incluye 3 institucionales Inst_* y duplicado Cerro Nutibara).',
    barrios, poligonos, centros,
  }));
  console.log(`barrios: ${barrios.length} attrs, polígonos piloto = ${poligonos.length}`);
}

// 2. estaciones: 167 puntos SITVA.
async function pasoEstaciones() {
  const feats = await paginado(`${SITVA}?where=1%3D1&outSR=4326&outFields=*&f=json`, '');
  await writeFile(join(DATA, 'estaciones.json'), JSON.stringify({
    fuente: 'Metro de Medellín open data (FeatureServer ServiciosOpenData_gdb, capa metro_sistema_estacion)',
    licencia: 'Sin licencia explícita (licenseInfo null); citar fuente + corte', corte: '2026-12-03',
    nota: '167 puntos Metro/Tranvía/Metroplús/Metrocable. EnCicla sin dataset abierto: excluido (T5).',
    total: feats.length,
    estaciones: feats.map(f => ({ nombre: f.attributes.label || f.attributes.estacion, linea: f.attributes.linea, sistema: f.attributes.sistema, tipo: f.attributes.tipo, lon: f.geometry.x, lat: f.geometry.y })),
  }));
  console.log(`estaciones: ${feats.length}`);
}

// 3. CSV MEData a /tmp + agregados que no necesitan ArcGIS (estrato full + base para referencia).
async function pasoCsv() {
  await mkdir(TMP, { recursive: true });
  if (!existsSync(CSV) || statSync(CSV).size < 90_000_000) {
    console.log('descargando CSV 92MB a /tmp…');
    const r = await fetch(CSV_URL, { headers: UA });
    if (!r.ok || !r.body) throw new Error(`CSV ${r.status}`);
    await pipeline(r.body, createWriteStream(CSV));
  }
  console.log('CSV:', (statSync(CSV).size / 1048576).toFixed(1), 'MB');
  const estrato = {}; // codigo -> {1:n,...}
  const aval = {}; // cbml -> {barrio, suma} (solo UsoPredial 1, piloto)
  let filas = 0, malas = 0;
  for await (const line of createInterface({ input: createReadStream(CSV) })) {
    if (!line || line.startsWith('codComuna')) continue;
    const c = line.split(',');
    if (c.length !== 15) { malas++; continue; }
    filas++;
    const key = c[0].padStart(2, '0') + c[1].padStart(2, '0');
    const est = +c[7], uso = +c[9], av = +c[14];
    if (est >= 1 && est <= 6) { (estrato[key] ??= {})[est] = ((estrato[key] || {})[est] || 0) + 1; }
    if (PILOTO.includes(c[0].padStart(2, '0')) && uso === 1 && av > 0 && c[4]) {
      const e = aval[c[4]] ??= { barrio: key, suma: 0 };
      e.suma += av;
    }
  }
  const pred = {};
  for (const [k, d] of Object.entries(estrato)) {
    const n = Object.values(d).reduce((a, b) => a + b, 0);
    const top = Object.entries(d).sort((a, b) => b[1] - a[1])[0];
    pred[k] = n < 5 ? { n, predominante: null, distribucion: d, nota: 'celda suprimida (n<5)' } : { n, predominante: +top[0], distribucion: d };
  }
  await writeFile(join(DATA, 'estrato.json'), JSON.stringify({
    fuente: 'MEData Información Predios (informacion_predios.csv)', licencia: 'CC BY-SA 4.0', corte: '2026-10-15 (Last-Modified real)',
    nota: 'Estrato predominante + distribución por barrio (332). estrato=0 (no residencial) excluido; n<5 suprimido (Ley 1581).',
    total_barrios: Object.keys(pred).length, predominante_por_barrio: pred,
  }));
  await writeFile(join(TMP, 'avaluo_por_cbml.json'), JSON.stringify(aval));
  console.log(`csv: ${filas} filas (${malas} malas), barrios estrato=${Object.keys(pred).length}, cbml piloto=${Object.keys(aval).length}`);
}

// 4. referencia-m2: mediana Σavalúos/Σárea por barrio (join CBML ⨝ Construcciones).
async function pasoReferencia() {
  const { default: fs } = await import('node:fs');
  const aval = JSON.parse(fs.readFileSync(join(TMP, 'avaluo_por_cbml.json'), 'utf8'));
  const areas = {}; // cbml -> suma area_construida>0
  for (const c of PILOTO) {
    const feats = await paginado(`${CONS}?where=cbml%20LIKE%20%27${c}%25%27&returnGeometry=false&outFields=cbml%2Carea_construida&f=pjson`, '');
    for (const f of feats) {
      const a = f.attributes.area_construida;
      if (a > 0) areas[f.attributes.cbml] = (areas[f.attributes.cbml] || 0) + a;
    }
    console.log(`construcciones ${c}%: ${feats.length} regs`);
  }
  const porBarrio = {};
  for (const [cbml, e] of Object.entries(aval)) {
    if (!areas[cbml]) continue;
    (porBarrio[e.barrio] ??= []).push(e.suma / areas[cbml]);
  }
  const med = {};
  for (const [k, v] of Object.entries(porBarrio)) {
    if (v.length < 5) { med[k] = { n: v.length, mediana_m2: null, nota: 'celda suprimida (n<5)' }; continue; }
    v.sort((a, b) => a - b);
    med[k] = { n: v.length, mediana_m2: Math.round(v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) };
  }
  await writeFile(join(DATA, 'referencia-m2.json'), JSON.stringify({
    fuente: 'MEData Información Predios ⨝ GeoMedellín Base_Catastral/Construcciones por CBML', licencia: 'CC BY-SA 4.0 (MEData) + citar Catastro',
    corte: 'MEData oct-2026 · Construcciones dic-2026 (fecha_sincronizacion)',
    nota: 'Mediana por barrio de Σavalúos_residenciales/Σárea_construida por CBML (UsoPredial=1). shortcut: mezcla unidades con registros de edificio; mediana robusta + n<5 suprimido. Avalúo catastral ≠ precio de mercado.',
    mediana_por_barrio: med,
  }));
  console.log(`referencia: ${Object.keys(med).length} barrios`);
}

// 5. pot: predominancia % por barrio (buffer 200m ponderado por shape_area).
async function pasoPot() {
  const { default: fs } = await import('node:fs');
  const { centros } = JSON.parse(fs.readFileSync(join(DATA, 'barrios.json'), 'utf8'));
  const CLASE = (a) => a.includes('baja') ? 'baja' : a.includes('alta') ? 'alta' : a.includes('media') ? 'media' : a.includes('Dotacional') ? 'dotacional' : 'otro';
  const pred = {};
  for (const [cod, { lon, lat }] of Object.entries(centros)) {
    const d = await getJSON(`${POT}?geometry=${lon}%2C${lat}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&distance=200&units=esriSRUnit_Meter&outFields=areagraluso%2Csubcategoria%2Cshape_area&returnGeometry=false&f=pjson`);
    const tot = {}, total = (d.features || []).reduce((s, f) => s + (f.attributes.shape_area || 0), 0) || 1;
    for (const f of (d.features || [])) { const k = CLASE(f.attributes.areagraluso || ''); tot[k] = (tot[k] || 0) + (f.attributes.shape_area || 0); }
    for (const k of Object.keys(tot)) tot[k] = +(100 * tot[k] / total).toFixed(1);
    pred[cod] = { pct: tot, n_poligonos: (d.features || []).length };
  }
  await writeFile(join(DATA, 'pot.json'), JSON.stringify({
    fuente: 'GeoMedellín VM_23 Uso_General_Suelo_Urbano (Acuerdo 48 de 2014)', licencia: 'CC BY-SA (Alcaldía de Medellín – DAP)', corte: 'Acuerdo 48 de 2014 · consultado 2026-12-03',
    nota: 'Predominancia por barrio: buffer 200m desde centroide, ponderada por shape_area (T2). Punto exacto se consulta en vivo.',
    predominancia_por_barrio: pred,
  }));
  console.log(`pot: ${Object.keys(pred).length} barrios`);
}

// 6. amenaza: peor-caso masa+inundación por centroide + bbox.
async function pasoAmenaza() {
  const { default: fs } = await import('node:fs');
  const { centros } = JSON.parse(fs.readFileSync(join(DATA, 'barrios.json'), 'utf8'));
  const ORDEN = { 'Muy Baja': 0, 'Baja': 1, 'Media': 2, 'Alta': 3 };
  const SEM = (g) => g === 'Alta' ? 'rojo' : g === 'Media' ? 'amarillo' : 'verde';
  async function punto(base, lon, lat) {
    const g = encodeURIComponent(JSON.stringify({ x: lon, y: lat, spatialReference: { wkid: 4326 } }));
    const d = await getJSON(`${base}?geometry=${g}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=codigo%2Ccategoria%2Cgrado_amenaza%2Cfecha_adopcion&returnGeometry=false&f=pjson`, 2).catch(() => null);
    return d?.features?.[0]?.attributes || null;
  }
  const lookup = {};
  for (const [cod, c] of Object.entries(centros)) {
    const m = await punto(MASA, c.lon, c.lat), ii = await punto(INUN, c.lon, c.lat);
    const peor = (m?.grado_amenaza && (ORDEN[m.grado_amenaza] ?? -1) >= (ORDEN[ii?.grado_amenaza] ?? -1)) ? m : ii;
    lookup[cod] = { masa: m ? { codigo: m.codigo, grado: m.grado_amenaza } : null, inundacion: ii ? { codigo: ii.codigo, grado: ii.grado_amenaza } : null, semaforo: SEM(peor?.grado_amenaza), bbox: c.bbox };
  }
  await writeFile(join(DATA, 'amenaza.json'), JSON.stringify({
    fuente: 'GeoMedellín VM_05 (movimientos en masa) + VM_06 (inundaciones), POT Acuerdo 48/2014', licencia: '© Alcaldía de Medellín – DAP; citar + corte',
    corte: '2014-12-16 (fecha_adopcion) · consultado 2026-12-03. Dato de 12 años: verificar geotécnico.',
    nota: 'Sin geometría: lookup por barrio + bbox. Regla peor-caso (T3). "Sin polígono" ≠ riesgo cero.',
    lookup,
  }));
  console.log(`amenaza: ${Object.keys(lookup).length} barrios`);
}

await mkdir(DATA, { recursive: true });
if (run('barrios')) await pasoBarrios();
if (run('estaciones')) await pasoEstaciones();
if (run('csv')) await pasoCsv();
if (run('referencia')) await pasoReferencia();
if (run('pot')) await pasoPot();
if (run('amenaza')) await pasoAmenaza();
console.log('OK');
