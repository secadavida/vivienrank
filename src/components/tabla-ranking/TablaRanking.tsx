import type { Ficha } from '../../lib/storage';

function meta(f: Ficha): string {
  const { areaM2, precioCOP } = f.anuncio;
  if (areaM2 > 0) return `${areaM2} m² · ${Math.round(precioCOP / areaM2).toLocaleString('es-CO')} $/m²`;
  return f.etiqueta;
}

export function TablaRanking({ filas, onQuitar }: { filas: Ficha[]; onQuitar: (i: number) => void }) {
  if (!filas.length) {
    return (
      <div class="tabla-ranking-vacio">
        <p>Aún no guardas opciones: analiza tu primer inmueble y compáralo aquí.</p>
        <a class="tabla-ranking-cta" href="/">Analizar inmueble</a>
      </div>
    );
  }
  const orden = [...filas].sort((a, b) => b.score - a.score);
  return (
    <ol class="tabla-ranking">
      {orden.map((f, pos) => {
        const original = filas.indexOf(f);
        return (
          <li key={original} class={pos === 0 ? 'destacada' : ''}>
            <b>{f.score}</b>
            <div>
              <strong>{f.anuncio.barrio} · {f.anuncio.operacion}</strong>
              <span>{meta(f)}</span>
              <span>{f.etiqueta} · <a href={f.anuncio.url} target="_blank" rel="noopener noreferrer">ver anuncio ↗</a></span>
            </div>
            <button onClick={() => onQuitar(original)} aria-label={`Eliminar ${f.anuncio.barrio}`}>×</button>
          </li>
        );
      })}
    </ol>
  );
}
import './TablaRanking.css';
