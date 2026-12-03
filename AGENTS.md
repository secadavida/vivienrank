# AGENTS.md — Vivienrank (MVP)

Fuente de verdad: `PRD.md` v2.1. Si algo contradice al PRD, gana el PRD. Reto: `statement.md`.

## Stack congelado (no cambiar sin acuerdo del equipo)
- Frontend: Preact + TypeScript + Vite + **CSS vanilla (prohibido Tailwind)**.
- Backend mínimo: 2 Vercel Functions en TS (`api/extract-url.ts`, `api/geo/*.ts`) con caché `s-maxage=600` + fallback a `data/*.json`.
- Mapa: MapLibre GL sin llaves. Sesión: `localStorage`. Sin Supabase, sin auth, sin Next.js en MVP.
- Despliegue: Vercel estático + functions. Mobile-first (celular y PC).

## Regla de colocalización (obligatoria)
Cada componente vive en su propia carpeta con markup + comportamiento + estilos + assets:
`src/components/score-card/ScoreCard.tsx`, `ScoreCard.css`, `icon.svg`.
Prohibido: CSS por vista en `src/styles/`, hojas globales salvo `src/styles/tokens.css` y `reset.css`, estilos inline salvo casos dinámicos. Si algo se repite, extraer subcomponente, no CSS compartido.

## Reglas de datos (bloqueantes para QA)
- El navegador **nunca** llama directo a GeoMedellín/MEData/SITVA ni a portales. Siempre pasa por `/api/*`.
- Todo número en ficha proviene de función determinista sobre dato citado. La IA explica, jamás calcula ni inventa cifras.
- Cada tarjeta cita fuente + fecha de corte. Solo agregados (manzana/barrio); suprimir celdas 1–4; cero datos personales (Ley 1581).
- No guardar ni mostrar fotos ni textos largos de portales. Solo `{operación, precio, área, barrio/ubicación}` + link de retorno.
- Si la fuente cae: responder con `data/*.json` e indicar "datos al corte X". HU-02 que falla → mensaje ciudadano + conmuta a carga manual sin perder input.

## Flujo de trabajo
1. Presenta plan corto antes de codificar y espera aprobación.
2. Un commit por avance funcional que corra en local.
3. Commits pequeños por componente (una carpeta por commit cuando aplique).
4. Probar en local + móvil + con fuentes caídas (fallback) antes de pedir review.
5. Secretos solo en env de Vercel. Nada de `.env` en git.

## Árbol inicial esperado
```
AGENTS.md  PRD.md  statement.md  package.json  vite.config.ts  vercel.json
api/
  extract-url.ts
  geo/
    referencia-m2.ts  pot.ts  amenaza.ts  estrato.ts  estaciones.ts
data/
  barrios.json  referencia-m2.json  pot.json  amenaza.json  estrato.json  estaciones-sitva.json
public/
src/
  main.tsx  App.tsx
  styles/
    tokens.css  reset.css
  lib/
    scoring.ts  pesos.ts  geo.ts
  components/
    form-analizar/  sliders-pesos/  ficha-diagnostico/
    score-card/  tarjeta-criterio/  mapa-inmueble/  tabla-ranking/
  pages/
    analizar/  ficha/  ranking/
```

## No hacer
- No agregar Tailwind, UI kits, Next.js, Supabase, auth ni SSR.
- No fetchear fuentes oficiales o portales desde Preact.
- No crear `src/styles/<componente>.css` ni `src/components.css`.
- No presentar agregado barrial como si fuera dato predial: mostrar nivel de precisión siempre.
