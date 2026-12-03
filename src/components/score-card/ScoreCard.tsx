export function ScoreCard({ score, etiqueta }: { score: number; etiqueta: string }) {
  return (
    <section class="score-card">
      <span>SCORE VIVIENRANK</span>
      <strong>{score}</strong>
      <p>{etiqueta}</p>
    </section>
  );
}
import './ScoreCard.css';
