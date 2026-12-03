export type Pesos = { precio: number; pot: number; riesgo: number; transporte: number };

export const PESOS_DEFAULT: Pesos = { precio: 25, pot: 25, riesgo: 25, transporte: 25 };

export function normalizar(p: Pesos): Pesos {
  const total = p.precio + p.pot + p.riesgo + p.transporte || 1;
  const k = 100 / total;
  return { precio: p.precio * k, pot: p.pot * k, riesgo: p.riesgo * k, transporte: p.transporte * k };
}
