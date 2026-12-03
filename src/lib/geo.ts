// shortcut: línea recta a 80 m/min, no red peatonal; upgrade a ruteo real en V2.
export function distanciaM(a: { lon: number; lat: number }, b: { lon: number; lat: number }): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function minutosPie(metros: number): number {
  return Math.round(metros / 80);
}
