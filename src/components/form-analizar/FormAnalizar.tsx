import { useState } from 'preact/hooks';
import { useLocation } from 'wouter';
import { postExtract } from '../../lib/api';
import './FormAnalizar.css';

type Extraido = {
  ok: boolean;
  fuente?: string;
  operacion?: 'arriendo' | 'venta';
  precioCOP?: number | null;
  areaM2?: number | null;
  barrio?: string | null;
  faltantes?: string[];
  mensaje?: string;
  sourceUrl?: string;
};

type Campos = { operacion: 'arriendo' | 'venta'; precio: string; area: string; barrio: string };

const VACI0: Campos = { operacion: 'arriendo', precio: '', area: '', barrio: '' };

export function FormAnalizar({ onExtraer }: { onExtraer?: (url: string) => void }) {
  const [, nav] = useLocation();
  const [url, setUrl] = useState('');
  const [fase, setFase] = useState<'url' | 'cargando' | 'datos'>('url');
  const [manual, setManual] = useState(false);
  const [error, setError] = useState('');
  const [faltantes, setFaltantes] = useState<string[]>([]);
  const [campos, setCampos] = useState<Campos>(VACI0);
  const [editado, setEditado] = useState(false);

  const urlOk = /^https?:\/\/.+/.test(url);
  const set = (k: keyof Campos, v: string) => {
    setCampos((c) => ({ ...c, [k]: v }));
    setEditado(true);
  };

  async function extraer() {
    if (!urlOk) return;
    setFase('cargando');
    setError('');
    setFaltantes([]);
    let r: Extraido;
    try {
      r = (await postExtract(url)) as Extraido;
    } catch {
      r = { ok: false };
    }
    if (!r.ok) {
      setError(r.mensaje || 'No pudimos leer ese enlace. Escríbelos a mano y te damos el diagnóstico igual.');
      setManual(true);
      setFase('datos');
      return;
    }
    setCampos({
      operacion: r.operacion ?? 'arriendo',
      precio: r.precioCOP ? String(r.precioCOP) : '',
      area: r.areaM2 ? String(r.areaM2) : '',
      barrio: r.barrio ?? '',
    });
    setFaltantes(r.faltantes ?? []);
    setEditado(false);
    setManual(false);
    setFase('datos');
  }

  function continuar() {
    const mal: string[] = [];
    if (!(Number(campos.precio) > 0)) mal.push('precioCOP');
    if (!(Number(campos.area) > 0)) mal.push('areaM2');
    if (!campos.barrio.trim()) mal.push('barrio');
    if (mal.length) {
      setFaltantes(mal);
      return;
    }
    // Vía rápida sin ediciones: cableado original (el padre guarda y navega).
    if (!editado && !manual && faltantes.length === 0 && onExtraer) {
      onExtraer(url);
      return;
    }
    sessionStorage.setItem(
      'vivienrank:extraido',
      JSON.stringify({
        ok: true,
        fuente: manual ? 'manual' : 'portal',
        operacion: campos.operacion,
        precioCOP: Number(campos.precio),
        areaM2: Number(campos.area),
        barrio: campos.barrio.trim(),
        faltantes: [],
        sourceUrl: url || null,
      }),
    );
    nav('/ficha');
  }

  const marca = (k: string) => (faltantes.includes(k) ? 'campo-faltante' : '');
  const cargando = fase === 'cargando';
  const verDatos = fase === 'datos';

  return (
    <section class="form-analizar">
      <label for="fa-url">PEGA EL ENLACE DEL ANUNCIO</label>
      <div class="form-analizar-row">
        <input
          id="fa-url"
          value={url}
          onInput={(e) => setUrl((e.target as HTMLInputElement).value)}
          placeholder="https://…"
          inputMode="url"
        />
        <button disabled={!urlOk || cargando} onClick={extraer}>
          {cargando ? 'Leyendo…' : 'Extraer'}
        </button>
      </div>
      {!manual && (
        <button class="fa-link" onClick={() => { setManual(true); setFase('datos'); setError(''); }}>
          o carga los datos manualmente
        </button>
      )}
      {error && <p class="fa-error">{error}</p>}
      {verDatos && (
        <div class="fa-datos">
          {manual && urlOk && <p class="fa-aviso">Usaremos este enlace como retorno: {url}</p>}
          <div class="fa-grid">
            <label>Operación
              <select value={campos.operacion} onChange={(e) => set('operacion', (e.target as HTMLSelectElement).value)}>
                <option value="arriendo">Arriendo</option>
                <option value="venta">Venta</option>
              </select>
            </label>
            <label>Precio (COP)
              <input
                class={marca('precioCOP')}
                value={campos.precio}
                onInput={(e) => set('precio', (e.target as HTMLInputElement).value)}
                placeholder="3500000"
                inputMode="numeric"
              />
            </label>
            <label>Área (m²)
              <input
                class={marca('areaM2')}
                value={campos.area}
                onInput={(e) => set('area', (e.target as HTMLInputElement).value)}
                placeholder="38"
                inputMode="decimal"
              />
            </label>
            <label>Barrio
              <input
                class={marca('barrio')}
                value={campos.barrio}
                onInput={(e) => set('barrio', (e.target as HTMLInputElement).value)}
                placeholder="Laureles"
              />
            </label>
          </div>
          {faltantes.length > 0 && <p class="fa-faltante">Completa el campo resaltado para continuar.</p>}
          <div class="fa-acciones">
            <button class="fa-primario" onClick={continuar}>Continuar al diagnóstico</button>
            {!manual && (
              <button class="fa-link" onClick={() => { setManual(true); }}>Corregir a mano</button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
