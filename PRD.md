# PRD — Vivienrank (MVP)

**Versión:** 2.1 (decisiones de stack congeladas) — Ver §9 y §12.
**Stack acordado:** Preact + 2 endpoints Vercel (proxy + caché). Detalle en §12.
**Origen:** `brief.md` (propuesta previa al reto) + `statement.md` (reto Cátedra Industria TI) + 9 HU entregadas por el equipo.

---

## 1. Contexto y objetivo

### 1.1 Problema
Quien busca arrendar o comprar vivienda en Medellín decide con información asimétrica: el portal muestra precio de oferta, pero oculta si el valor por m² es justo frente al avalúo de referencia, si el predio está en zona de amenaza por movimiento en masa/inundación, si el POT lo clasifica como zona de alta mixtura (ruido/actividad nocturna) o si el estrato real implica otros costos de servicios e impuestos.

### 1.2 Pregunta del reto (una frase)
¿Este inmueble en Medellín vale lo que piden y qué riesgos o costos oculta según los datos oficiales?

### 1.3 Objetivo del MVP
Permitir que un usuario con 2–5 opciones vistas en portales, redes o avisos físicos obtenga en <60 segundos por inmueble un diagnóstico comparable y auditable, y decida **qué visitar primero y qué descartar**.

### 1.4 No-objetivos
No es un portal inmobiliario, no compite con Fincaraíz/Metrocuadrado/Ciencuadras, no publica catálogo propio, no almacena fotos ni textos largos de terceros, no promete exactitud predial cuando el anuncio solo da barrio.

---

## 2. Usuarios y roles del equipo

### 2.1 Usuario primario
Persona que arrienda o compra en Medellín, ya tiene candidatas y quiere auditarlas. Usa celular. No crea cuenta en el MVP.

### 2.2 Usuarios secundarios
Acompañante familiar, asesor ocasional. Mismo uso, sin cuenta.

### 2.3 Equipo (5, según reto)
Datos (encuentra/perfíla/limpia), Producto (brief y alcance), Front (pantallas y visualización), Back (API, caché, despliegue), Pitch/QA (README, pruebas, video). Este PRD es el insumo de Producto para congelar alcance.

---

## 3. Alcance del MVP

### 3.1 Las 3 funcionalidades (límite del reto, día 3)
El reto exige máximo 3 funcionalidades: una vista principal, un detalle y algo que sorprenda. Se agrupan así:

- **F1. Analizar inmueble:** entrada dual (URL o manual) + cruce con datos oficiales + ficha de diagnóstico con Score 0–100. Cubre HU-02, HU-03, HU-04, HU-05, HU-06, HU-07, HU-08.
- **F2. Personalizar prioridades:** 4 pesos que reordenan el juicio. Cubre HU-01.
- **F3. Comparar y rankear:** guardar en sesión y tabla ordenada por Score con retorno al anuncio. Cubre HU-09. Es el "sorprende": convierte visitas aisladas en decisión.

### 3.2 Fuera del MVP (V2 explícita)
Cuentas/login, histórico persistente en nube, alertas por correo, reportes ciudadanos, distancia por red peatonal real (vs. línea recta + estimación), tiempo real de EnCicla/SITVA, cobro o comisiones, recomendador automático sin input del usuario.

### 3.3 Piloto geográfico
Comuna 11 Laureles-Estadio, Comuna 14 El Poblado y una de ladera (16 Belén o 7 Robledo) para contrastar riesgo geotécnico. Escalar a 249 barrios solo si el piloto valida fuentes y rendimiento. Decisión pendiente: congelar polígonos de barrios/comunas como copia local versionada.

---

## 4. Historias de usuario (alcance comprometido)

### Épica 1 — Preferencias
**HU-01 Personalizar pesos.** Como buscador, quiero ponderar precio, tranquilidad/POT, seguridad física y conectividad, para que el Score refleje mis prioridades.
- CA: 4 controles (slider o Bajo/Medio/Alto); normalización a 100%; default 25% c/u; al cambiar pesos se recalculan scores en sesión sin recargar fuentes.

### Épica 2 — Captura
**HU-02 Pegar URL.** Como usuario de portales, quiero pegar el enlace para no digitar todo.
- CA: valida `http(s)://`; extrae solo metadatos públicos (OpenGraph/JSON-LD: operación, precio, área, barrio/ubicación); si falta un obligatorio, prellena y resalta solo ese campo; si bloquean, mensaje no-técnico + conmuta a HU-03 sin perder lo digitado.
- Restricción legal: no guardar ni mostrar fotos ni descripciones largas de terceros.

**HU-03 Carga manual (respaldo).** Como usuario de aviso físico/red social/portal cerrado, quiero digitar lo básico para auditar igual.
- CA: 5 campos (operación, precio COP, área m², barrio con autocomplete oficial, dirección/punto opcional); precio y área >0; si solo hay barrio, permite continuar con aviso "análisis por polígono de barrio, precisión reducida".

### Épica 3 — Diagnóstico oficial
**HU-04 Precio vs. referencia.** Quiero saber si hay sobreprecio.
- CA: calcula `precio/área`; obtiene mediana de referencia por manzana o barrio de la capa catastral; etiqueta Por debajo/En rango/Por encima + % desviación; cita fuente y fecha de corte.

**HU-05 POT/ruido.** Quiero saber si es zona tranquila o comercial.
- CA: intersecta punto o buffer (~200 m) con POT usos; traduce a lenguaje ciudadano (Baja Mixtura→Residencial tranquila; Alta Mixtura/Centralidad→Alta actividad); si es aproximado, da predominancia (ej. 80% residencial).

**HU-06 Amenaza.** Quiero descartar riesgo estructural/ambiental.
- CA: consulta amenaza DAGRD/planeación; semáforo Verde/Amarillo/Rojo; en Amarillo/Rojo, nota "revisar estudio geotécnico/póliza antes de firmar".

**HU-07 Estrato y transporte.** Quiero estimar servicios y desplazamientos.
- CA: estrato oficial 1–6 + alerta si difiere del anunciado; distancia a estación SITVA (Metro/Tranvía/Metroplús/EnCicla) en m y min a pie estimados, indicando método (línea recta vs. red, pendiente de definición).

### Épica 4 — Decisión
**HU-08 Ficha.** Quiero entender pros/contras en <30 s.
- CA: Score 0–100 prominente + etiqueta; 4 tarjetas (Precio, Entorno/POT, Riesgo, Estrato/Transporte); cada tarjeta cita fuente; mapa ligero centrado en punto o polígono con indicador de incertidumbre.

**HU-09 Ranking.** Quiero ordenar 2–5 candidatas.
- CA: "Guardar en mi ranking" sin registro (sesión local); tabla ordenada desc. por Score; eliminar; enlace externo al anuncio original.

---

## 5. Reglas de negocio (independientes de tecnología)

1. **Pesos:** `Score = Σ(w_i · sub_i)`, `w_i` normalizados, cada `sub_i` 0–100. Cambiar pesos no reconsulta fuentes, solo recalcula.
2. **Sub-scores 0–100:** Precio por desviación vs. mediana (definir bandas: ej. ±10% en rango — pendiente validar con datos piloto); POT por tabla de traducción; Riesgo por semáforo mapeado a puntaje (pendiente: ej. Verde 100 / Amarillo 55 / Rojo 20); Estrato/Transporte combinado (pendiente ponderación interna: ej. 50% coherencia estrato + 50% distancia — a validar).
3. **Incertidumbre espacial:** punto exacto > buffer 200 m > polígono de barrio. Siempre mostrar nivel de precisión junto al Score. Nunca presentar agregado barrial como si fuera predial.
4. **Determinismo:** todo número mostrado proviene de función auditable sobre datos citados. Ningún modelo genera cifras; si se usa IA, solo para traducir/explicar, jamás para calcular.
5. **Etiquetas Score (propuesta a validar):** 85–100 Excelente oportunidad; 70–84 Buena opción; 50–69 Revisar con cuidado; <50 Precaución. Requiere calibración con 10–15 casos piloto.

---

## 6. Datos y fuentes

| Necesidad | Fuente candidata | Uso | Estado |
|---|---|---|---|
| Avalúo/referencia m², manzanas | GeoMedellín (Catastro) | HU-04 | Por verificar: endpoint, licencia, periodicidad, granularidad agregada |
| POT usos del suelo | GeoMedellín (Planeación) | HU-05 | Por verificar vigencia del POT |
| Amenaza/inundación | GeoMedellín / DAGRD / Planeación | HU-06 | Por verificar categorías y fecha |
| Estratificación, barrios/comunas | GeoMedellín y/o MEData | HU-03, HU-07 | Por verificar cuál es canónica; MEData como respaldo |
| Estaciones SITVA | Datos abiertos Metro / SITVA | HU-07 | Por verificar formato (puntos) y EnCicla |
| Anuncio | OpenGraph/JSON-LD del portal | HU-02 | Frágil: validar 3 portales reales; HU-03 es el respaldo obligatorio |

**Exigencias del reto que condicionan datos:** citar cada fuente con licencia y fecha de corte en README y en ficha; limpieza reproducible (script + diccionario de columnas); solo agregados, suprimir celdas 1–4, cero datos personales (Ley 1581 de 2012); copia local congelada como respaldo si la fuente cae (formato y ruta pendientes de decisión técnica).

**Hallazgo para el pitch (a congelar tras perfilado, paso 2):** candidato: % de m² con sobreprecio vs. referencia por barrio piloto, o % del área en amenaza alta por comuna piloto. Sin dato perfilado no hay hallazgo defendible.

---

## 7. Requisitos no funcionales

- **Entregables del reto (fijos):** URL pública, repo con README (problema, pregunta, fuentes+licencia+fecha corte, cómo correrlo, uso de IA), video 2 min (problema, dato, demo, hallazgo). Funciona en celular y PC.
- **Rendimiento:** análisis con datos reales <5 s en 4G degradado cuando hay caché/copia; mapa ligero; sin dependencia de que la fuente responda en vivo durante la demo.
- **Disponibilidad:** si la fuente oficial cae, la app responde con copia congelada e indica "datos al corte X".
- **Privacidad/seguridad:** sin cuentas en MVP; sin secretos en cliente ni en repo; variables de entorno solo en servidor de despliegue; si V2 usa base en nube, exigir reglas por fila.
- **Accesibilidad/usabilidad:** táctil primero, contraste legible, sliders operables con una mano, mensajes de error en lenguaje ciudadano.

---

## 8. UX y pantallas (sin framework decidido)

Tres vistas, cada una sabe de qué dato vive (exigencia del paso 3):
1. **Analizar:** campo URL + alternancia a manual + 4 pesos visibles + aviso de precisión.
2. **Ficha:** Score + etiqueta + 4 tarjetas con fuente + mapa con incertidumbre.
3. **Ranking:** tabla comparativa ordenada, eliminar, volver al anuncio.
Prototipo en celular antes de codificar (paso 3). Herramienta de prototipo y de mapa pendientes.

---

## 9. Supuestos, riesgos y preguntas abiertas

**Supuestos:** existe al menos una capa agregada usable por barrio/manzana para HU-04; POT y amenaza tienen categorías documentadas; SITVA publica estaciones como puntos.

**Riesgos mayores:** (1) HU-02 bloqueada por anti-bot → mitigación: HU-03 siempre disponible; (2) Catastro sin agregado público → HU-04 se degrada a "referencia barrial aproximada" o se recorta; (3) geocodificación exacta inexistente → operar por barrio + buffer con aviso; (4) alcance de 9 HU en 4 días → mitigación: F1–F3 son el techo, V2 fuera.

**Decisiones tecnológicas pendientes de validación en spike de 1 día (no cerrar hasta probar):** método exacto de distancia a estaciones (línea recta vs. red), geocodificador definitivo y vigencia del POT. Estrategia base ya decidida en §12: el navegador nunca llama directo a fuentes oficiales ni a portales; siempre pasa por `/api/*` con fallback a copia congelada.

---

## 12. Stack decidido (acuerdo equipo)

- **Frontend:** Preact + TypeScript + Vite + CSS vanilla (sin Tailwind). Tokens globales mínimos en `src/styles/` (variables, reset, breakpoints). **Cada componente vive en su propia carpeta con todo colocalizado:** markup + comportamiento (`Componente.tsx`), estilos (`Componente.css`), y assets/test propios (ej. `form-analizar/FormAnalizar.tsx`, `FormAnalizar.css`, `icon.svg`). Prohibido CSS centralizado por vista o estilos sueltos en `src/` fuera de su componente (salvo tokens). Router ligero (wouter o preact-router), mapa MapLibre GL sin llaves. Despliegue estático en Vercel. Estado en cliente + `localStorage` para ranking (sin login, sin Supabase en MVP).
- **Backend mínimo (exigido por reto y por HU-02):** 2 Vercel Functions en TypeScript:
  - `POST /api/extract-url` — proxy con timeout para OpenGraph/JSON-LD, valida y normaliza `{operación, precio, área, barrio/ubicación}`, falla amable hacia carga manual.
  - `GET /api/geo/*` — proxy a GeoMedellín/MEData/SITVA con `Cache-Control: s-maxage=600` (10 min) + fallback a `data/*.json` congelado con fecha de corte visible.
- **Datos congelados:** `data/barrios.json` (autocomplete + polígonos piloto), `data/referencia-m2.json`, `data/pot.json`, `data/amenaza.json`, `data/estrato.json`, `data/estaciones-sitva.json`. Formato pendiente del spike del paso 2.
- **Lo que no se usa en MVP:** Next.js completo, Supabase/RDS, auth, SSR. Si V2 lo pide, se reabre con RLS.

---

## 10. Criterios de aceptación del MVP (para QA y pitch)

- [ ] Flujo completo con datos reales en móvil y PC desde URL pública.
- [ ] HU-01–HU-09 verificadas según sus CA sin atajos de maqueta.
- [ ] Cada cifra de la ficha rastrea a fuente + corte; pesos recalculan sin reconsultar.
- [ ] Con fuentes caídas, la app sigue respondiendo con copia e indica el corte.
- [ ] README y video cumplen el contenido exigido por el reto.
- [ ] Evaluación interna: Uso del dato 25% / Producto 25% / Hallazgo 20% / Técnica 15% / Video+README 15%.

---

## 11. Trazabilidad con el reto (5 pasos)
Paso 1 → §6 (conjunto+licencia); Paso 2 → script/diccionario de limpieza (artefacto pendiente, fuera de este PRD); Paso 3 → este PRD + prototipo (guardar como `BRIEF.md` operativo si el equipo lo exige); Paso 4 → plan del agente antes de codificar + reglas en `AGENTS.md`; Paso 5 → URL, README, video.
