# Vivienrank — ¿Este inmueble vale lo que piden?

Audita un inmueble en Medellín (arriendo o venta) contra datos oficiales:
precio vs. referencia catastral, POT/ruido, amenaza, estrato y transporte.
Score 0–100 comparable para decidir **qué visitar primero y qué descartar**.

**Pregunta del reto (una frase):** ¿Este inmueble en Medellín vale lo que
piden y qué riesgos o costos oculta según los datos oficiales?

**App desplegada:** https://vivienrank.vercel.app

## Problema

Quien busca vivienda decide con información asimétrica: el portal muestra el
precio de oferta, pero oculta si el valor por m² es justo frente a la
referencia, si el predio está en zona de amenaza, si el POT lo clasifica como
zona de alta mixtura (ruido/actividad) o si el estrato real implica otros
costos. Vivienrank cruza el anuncio con 5 fuentes oficiales y lo resume en
una ficha auditable (<60 s por inmueble).

## Hallazgo

Con la copia congelada (`data/*.json`, corte dic-2026): la mediana de
referencia por m² (avalúo catastral) varía **13,7× entre barrios** — de
$321.076 (barrio 1616) a $4.410.346 (barrio 1414), con mediana de ciudad
≈ $1.446.240 (58 barrios con n ≥ 5). El barrio cambia el juicio de precio
más que cualquier otro factor: sin este cruce, dos anuncios con el mismo
precio/m² pueden parecer iguales y no serlo. (Avalúo catastral ≠ precio de
mercado; la ficha muestra la desviación % como referencia, no como tasación.)

## Fuentes (licencia + fecha de corte)

| Dato | Fuente | Licencia | Corte |
|---|---|---|---|
| Referencia m² por barrio | MEData Información Predios ⨝ Catastro Construcciones | CC BY-SA 4.0 + citar Catastro | MEData oct-2026 · Construcciones dic-2026 |
| Barrios/comunas (332) | GeoMedellín MAP5_Cartobase, Barrio Vereda | CC BY-SA (Alcaldía) | 2014-12-17 |
| POT usos del suelo | GeoMedellín VM_23, Acuerdo 48 de 2014 | CC BY-SA (DAP) | Acuerdo 48/2014, consultado 2026-12-03 |
| Amenaza masa/inundación | GeoMedellín VM_05 + VM_06 | © Alcaldía–DAP, citar + corte | Adopción 2014-12-16 (dato de 12 años: verificar geotécnico) |
| Estrato predominante | MEData Información Predios | CC BY-SA 4.0 | 2026-10-15 |
| Estaciones SITVA (167) | Metro de Medellín open data | Sin licencia explícita; citar + corte | 2026-12-03 |

Privacidad (Ley 1581): solo agregados por barrio/manzana; celdas n < 5
suprimidas; cero datos personales. Del anuncio solo se extrae
`{operación, precio, área, barrio/ubicación}` + link de retorno (sin fotos
ni textos largos). Cada tarjeta de la ficha cita su fuente + corte. Si la
fuente oficial cae, la app responde con `data/*.json` e indica el corte.

## Cómo correrlo

Requisito: Node 20+ (probado con Node 26).

```bash
npm install
npm run dev      # front local: http://localhost:5173
npm run build    # verifica: tsc + vite build → dist/
npm run preview  # sirve dist/ local para previsualizar el build
```

Sin secretos: el MVP no exige variables de entorno (ver `.env.example`).
Rutas: `/` analizar · `/ficha` diagnóstico · `/ranking` comparador.

> Nota: `npm run dev` sirve solo el front (Vite no ejecuta `/api/*`).
> Para probar extracción por URL y geo en local, usar `npx vercel dev`
> (ejecuta las Functions de `api/` igual que producción).

## Arquitectura (reglas que no se negocian)

- El navegador **nunca** llama a fuentes oficiales ni a portales: todo pasa
  por `/api/*` (`api/extract-url.ts`, `api/geo/*.ts`) con
  `Cache-Control: s-maxage=600` + fallback a `data/*.json`.
- Todo número de la ficha sale de una función determinista (`src/lib/`)
  sobre dato citado. La IA explica, jamás calcula.
- `Score = Σ(wᵢ · subᵢ)` con pesos normalizados (`src/lib/scoring.ts`);
  cambiar pesos recalcula en sesión sin reconsultar fuentes.
- Precisión espacial siempre visible: punto exacto > buffer 200 m >
  polígono de barrio. Agregado barrial jamás se presenta como dato predial.

## Cómo se usó la IA

Agente de IA (OpenCode) como asistente de construcción bajo `PRD.md` v2.1 +
`AGENTS.md`: plan corto aprobado antes de codificar, un commit por avance
funcional, verificación con `npm run build` y pruebas con fuentes caídas
(fallback). La IA escribió front/back/conexión con caché, perfiló y limpió
datos (scripts reproducibles en `scripts/`); el equipo definió reglas de
limpieza, bandas de score y el hallazgo, y revisó cada cambio. Ninguna cifra
mostrada es generada por modelo: todas provienen de funciones auditables
sobre los datos citados arriba.

## Deploy en Vercel

1. `gh repo create vivienrank --public --source=. --push` (sin `.env`; el
   `.gitignore` ya excluye `.env`, `.vercel/`, `node_modules/`, `dist/`).
2. Importar el repo en Vercel (preset Vite, sin envs: el MVP no los exige).
   `vercel.json` ya trae el rewrite SPA (`/((?!api/).*)` → `/index.html`).
3. `npx vercel --prod` → URL pública.
4. Verificar en la URL pública, en celular y PC: `/` (URL + manual),
   `/ficha` (score + 4 tarjetas con fuente + mapa), `/ranking` (ordenar,
   eliminar, link al anuncio). Con la fuente oficial bloqueada (o sin red al
   upstream) la app debe seguir respondiendo con copia e indicar el corte.

## Checklist de entrega (miércoles 2 dic)

- [ ] URL pública en Vercel (abre en celular y PC con datos reales).
- [ ] Repo GitHub con este README (problema, pregunta, fuentes+licencia+
      corte, cómo correrlo, uso de IA). Sin llaves en git.
- [ ] Video 2 min (guion: 1. problema 2. dato/fuentes 3. demo en vivo
      4. hallazgo 13,7×). Sin diapositivas largas: mostrar la app.
- [ ] Nombres de los 5 integrantes (agregar abajo).
- [ ] Rúbrica: dato 25 % · producto 25 % · hallazgo 20 % · técnica 15 % ·
      video+README 15 %. Fecha de corte final: **2026-12-03**.

## Equipo

- Sebastián Cadavid Ahumada — secadavida@unal.edu.co
- Juan Estevan Sinitave Rojas — jsinitave@unal.edu.co
- Tomas Murillo Aristizabal — tmurilloa@unal.edu.co
- Luis Santiago Martínez Duarte — lmartinezdu@unal.edu.co
- Samuel León Serna — sleonse@unal.edu.co
