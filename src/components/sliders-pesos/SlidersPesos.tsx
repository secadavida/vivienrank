import type { Pesos } from '../../lib/pesos';
import { normalizar } from '../../lib/pesos';

const CAMPOS: [keyof Pesos, string][] = [
  ['precio', 'Precio justo'],
  ['pot', 'Tranquilidad (POT)'],
  ['riesgo', 'Seguridad física'],
  ['transporte', 'Transporte'],
];

export function SlidersPesos({ pesos, onChange }: { pesos: Pesos; onChange: (p: Pesos) => void }) {
  const v = normalizar(pesos);
  return (
    <section class="sliders-pesos" aria-label="Tus prioridades">
      <h2>Tus prioridades</h2>
      {CAMPOS.map(([k, label]) => (
        <div key={k} class="sliders-pesos-row">
          <div class="sliders-pesos-top"><span id={`peso-${k}`}>{label}</span><b>{Math.round(v[k])}%</b></div>
          <input
            type="range" min={0} max={100} step={5} value={Math.round(v[k])}
            aria-labelledby={`peso-${k}`}
            onInput={(e) => onChange({ ...v, [k]: Number((e.target as HTMLInputElement).value) })}
          />
        </div>
      ))}
      <p class="sliders-pesos-total">Suman 100% · se recalculan sin reconsultar fuentes</p>
    </section>
  );
}
import './SlidersPesos.css';
