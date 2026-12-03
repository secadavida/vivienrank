export function TarjetaCriterio({ titulo, valor, fuente }: { titulo: string; valor: string; fuente: string }) {
  return (
    <article class="tarjeta-criterio">
      <h3>{titulo}</h3>
      <p class="valor">{valor}</p>
      <p class="fuente">{fuente}</p>
    </article>
  );
}
import './TarjetaCriterio.css';
