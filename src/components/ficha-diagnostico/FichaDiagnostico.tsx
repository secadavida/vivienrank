import type { Ficha } from '../../lib/storage';
import { ScoreCard } from '../score-card/ScoreCard';
import { TarjetaCriterio } from '../tarjeta-criterio/TarjetaCriterio';
import { MapaInmueble } from '../mapa-inmueble/MapaInmueble';

export function FichaDiagnostico({ ficha, onGuardar }: { ficha: Ficha; onGuardar: () => void }) {
  return (
    <div class="ficha-diagnostico">
      <ScoreCard score={ficha.score} etiqueta={ficha.etiqueta} />
      <p class="precision" role="status">{ficha.precision}</p>
      <div class="tarjetas">
      <TarjetaCriterio titulo="Precio" valor={ficha.precio.valor} fuente={ficha.precio.fuente} />
      <TarjetaCriterio titulo="Entorno POT" valor={ficha.pot.valor} fuente={ficha.pot.fuente} />
      <TarjetaCriterio titulo="Riesgo físico" valor={ficha.riesgo.valor} fuente={ficha.riesgo.fuente} />
      <TarjetaCriterio titulo="Estrato y transporte" valor={ficha.estrato.valor} fuente={ficha.estrato.fuente} />
      </div>
      <MapaInmueble lon={ficha.punto?.lon ?? null} lat={ficha.punto?.lat ?? null} />
      {ficha.anuncio.url ? <a class="anuncio" href={ficha.anuncio.url} target="_blank" rel="noreferrer">Ver anuncio original ↗</a> : null}
      <button class="guardar" onClick={onGuardar}>Guardar en mi ranking</button>
    </div>
  );
}
import './FichaDiagnostico.css';
