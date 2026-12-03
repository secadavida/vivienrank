export type Ficha = {
  score: number;
  etiqueta: string;
  precision: string;
  precio: { valor: string; fuente: string };
  pot: { valor: string; fuente: string };
  riesgo: { valor: string; fuente: string };
  estrato: { valor: string; fuente: string };
  punto: { lon: number; lat: number } | null;
  anuncio: { operacion: string; precioCOP: number; areaM2: number; barrio: string; url: string };
};

export function getUltima(): Ficha | null {
  try {
    const raw = sessionStorage.getItem('vivienrank:ultima');
    return raw ? (JSON.parse(raw) as Ficha) : null;
  } catch {
    return null;
  }
}

export function setUltima(f: Ficha): void {
  sessionStorage.setItem('vivienrank:ultima', JSON.stringify(f));
}

export function getRanking(): Ficha[] {
  try {
    const raw = localStorage.getItem('vivienrank:ranking');
    return raw ? (JSON.parse(raw) as Ficha[]) : [];
  } catch {
    return [];
  }
}

export function guardarEnRanking(f: Ficha): Ficha[] {
  const r = [...getRanking(), f].sort((a, b) => b.score - a.score);
  localStorage.setItem('vivienrank:ranking', JSON.stringify(r));
  return r;
}

export function quitarDelRanking(i: number): Ficha[] {
  const r = getRanking().filter((_, k) => k !== i);
  localStorage.setItem('vivienrank:ranking', JSON.stringify(r));
  return r;
}
