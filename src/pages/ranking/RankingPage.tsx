import { useState } from 'preact/hooks';
import { Link } from 'wouter';
import './RankingPage.css';
import { PESOS_DEFAULT, normalizar, type Pesos } from '../../lib/pesos';
import { score, etiqueta } from '../../lib/scoring';
import { getRanking, quitarDelRanking, type Ficha } from '../../lib/storage';
import { SlidersPesos } from '../../components/sliders-pesos/SlidersPesos';
import { TablaRanking } from '../../components/tabla-ranking/TablaRanking';

type ConSubs = Ficha & { subs?: { precio: number; pot: number; riesgo: number; transporte: number } };

function leerPesos(): Pesos {
  try {
    const raw = localStorage.getItem('vivienrank:pesos') ?? sessionStorage.getItem('vivienrank:pesos');
    if (raw) return normalizar(JSON.parse(raw) as Pesos);
  } catch { /* default */ }
  return PESOS_DEFAULT;
}

function recalcular(filas: Ficha[], pesos: Pesos): Ficha[] {
  const w = normalizar(pesos);
  return filas.map((f) => {
    const subs = (f as ConSubs).subs;
    if (!subs) return f;
    const s = score(w, subs);
    return { ...f, score: s, etiqueta: etiqueta(s) };
  });
}

export function RankingPage() {
  const [filas, setFilas] = useState<Ficha[]>(getRanking);
  const [pesos, setPesos] = useState<Pesos>(leerPesos);

  function cambiarPesos(p: Pesos) {
    const w = normalizar(p);
    setPesos(w);
    try {
      localStorage.setItem('vivienrank:pesos', JSON.stringify(w));
    } catch { /* sin almacenamiento */ }
  }

  const vistas = recalcular(filas, pesos);
  const total = Math.round(pesos.precio + pesos.pot + pesos.riesgo + pesos.transporte);

  return (
    <div class="ranking">
      <header class="ranking-header">
        <p class="wordmark">VIVIENRANK</p>
        <span class="gold-rule" aria-hidden="true" />
        <p class="city">Medellín</p>
      </header>
      <main class="ranking-page">
        <h1>Tu ranking</h1>
        <p class="sub">
          {filas.length === 0
            ? 'Sin registro: todo queda en este navegador.'
            : `${filas.length} ${filas.length === 1 ? 'opción guardada' : 'opciones guardadas'} · ordenadas por tu Score.`}
        </p>
        <TablaRanking filas={vistas} onQuitar={(i) => setFilas(quitarDelRanking(i))} />
        <SlidersPesos pesos={pesos} onChange={cambiarPesos} />
        <p class="recap">
          Si cambias tus pesos, el orden se recalcula · Precio {Math.round(pesos.precio)} · Tranquilidad {Math.round(pesos.pot)} · Seguridad {Math.round(pesos.riesgo)} · Transporte {Math.round(pesos.transporte)} (total {total}%)
        </p>
        <Link class="otro" href="/">+ Analizar otro inmueble</Link>
      </main>
    </div>
  );
}
