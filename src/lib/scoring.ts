import type { Pesos } from './pesos';

export type SubScores = { precio: number; pot: number; riesgo: number; transporte: number };

export function score(p: Pesos, s: SubScores): number {
  return Math.round(p.precio * s.precio + p.pot * s.pot + p.riesgo * s.riesgo + p.transporte * s.transporte) / 100;
}

export function etiqueta(score: number): string {
  if (score >= 85) return 'Excelente oportunidad';
  if (score >= 70) return 'Buena opción';
  if (score >= 50) return 'Revisar con cuidado';
  return 'Precaución';
}
