import { useEffect, useRef, useState } from 'preact/hooks';
import type { Map as MLMap } from 'maplibre-gl';

function circulo(lon: number, lat: number, radioM = 200): number[][] {
  const pts: number[][] = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * 2 * Math.PI;
    pts.push([
      lon + (radioM * Math.cos(a)) / (111320 * Math.cos((lat * Math.PI) / 180)),
      lat + (radioM * Math.sin(a)) / 110540,
    ]);
  }
  return pts;
}

export function MapaInmueble({ lon, lat }: { lon: number | null; lat: number | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fallo, setFallo] = useState(false);
  useEffect(() => {
    if (lon == null || lat == null || !ref.current) return;
    let map: MLMap | null = null;
    let vivo = true;
    (async () => {
      try {
        const ml = await import('maplibre-gl');
        if (!vivo || !ref.current) return;
        map = new ml.Map({ container: ref.current, style: 'https://demotiles.maplibre.org/style.json', center: [lon, lat], zoom: 15 });
        new ml.Marker().setLngLat([lon, lat]).addTo(map);
        map.on('load', () => {
          if (!map || map.getSource('buffer')) return;
          map.addSource('buffer', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [circulo(lon, lat)] } } });
          map.addLayer({ id: 'buffer-relleno', type: 'fill', source: 'buffer', paint: { 'fill-color': '#b8912f', 'fill-opacity': 0.15 } });
          map.addLayer({ id: 'buffer-borde', type: 'line', source: 'buffer', paint: { 'line-color': '#b8912f', 'line-width': 1.5 } });
        });
      } catch {
        if (vivo) setFallo(true);
      }
    })();
    return () => { vivo = false; map?.remove(); map = null; };
  }, [lon, lat]);
  if (lon == null || lat == null || fallo) return <div class="mapa-inmueble mapa-inmueble--texto">Análisis por barrio · precisión reducida</div>;
  return <div class="mapa-inmueble" ref={ref} role="img" aria-label="Mapa del inmueble con buffer de 200 metros" />;
}
import './MapaInmueble.css';
