                                                                                                         Sede Medellín

CÁTEDRA INDUSTRIA TI · RETO PRÁCTICO Cátedra Industria TI

RETO PARA EQUIPOS DE 5

De los datos abiertos al MVP con IA Cómo convertir los datos públicos de
Medellín en un producto web publicado, en una semana y con el agente de
IA que prefieran.

                  1                         2                         3                         4                      5

ENCONTRAR EL ENTENDER Y DEFINIR EL CONSTRUIR DESPLEGAR Y DATO LIMPIAR
MVP CON IA CONTAR MEData · datos.gov.co · Tu agente de IA + Python Chat
de IA + prototipo Claude Code · GitHub · Vercel · SIATA o TypeScript
Antigravity · VS Code · Supabase (opcional) Cursor Mariutsi Alexandra
Osorio Sanabria Juan Camilo Villa Profesora · Ingeniería en Ciencia de
Datos, Estudiante · Ingeniería en Ciencia de Datos, ITM · Equipo PULSO
ITM Medellín

                                                       Sede Medellín
                                                       Cátedra Industria TI

EL RETO

Construyan un producto con datos públicos de Medellín En equipos de 5,
elijan un conjunto de datos abiertos de Medellín, háganle una pregunta
que importe y publiquen un MVP web que la responda, usando un agente de
IA para acelerar la construcción.

Mié 2 dic 5 personas 1 URL 2 min Fecha de entrega Por equipo, con roles
Publicada en Vercel Video pitch

Qué entregan

URL pública Repositorio Video de 2 min La app desplegada en Vercel,
GitHub con README: Problema, dato, demo y que funcione en celular y
pregunta, fuentes, licencias, hallazgo. Sin diapositivas computador.
fecha de corte, cómo correrlo y largas: muestren la app. cómo usaron la
IA.

Temas semilla (o propongan el suyo)

Movilidad Aire y clima Seguridad Incidentes viales, pico y placa,
EnCicla PM2.5 de SIATA, lluvia y alertas para Hurto y convivencia por
comuna, con o cámaras de tránsito. planear el día. agregados que
protejan la privacidad.

Educación Salud Datos sobre los datos Matrícula, deserción y sedes
Atenciones, vacunación o eventos de Qué tan completos y al día están los
educativas por barrio. salud pública por comuna. conjuntos de una
secretaría.

Roles sugeridos para el equipo

Datos Producto Front Back Pitch y QA Encuentra, perfila Brief, alcance y
Pantallas y API, caché, Prueba todo, y limpia el prioridades.
visualizaciones. Supabase y README y video. conjunto. despliegue.

De los datos abiertos al MVP con IA · Cátedra Industria TI 2 EL CASO

Así lo hicimos: PULSO Medellín PULSO es un mapa en vivo de Medellín
construido con datos abiertos de la Alcaldía, SIATA y datos.gov.co, más
una "agencia" de agentes que audita la calidad de esos datos. Lo hicimos
con agentes de IA como asistentes de programación y fue reconocido en la
primera Hackathon de Datos del ITM (noviembre de 2026).

Hallazgo principal Lo que se ve en pulsomedellin.com

92,6 % Mapa 3D con el PM2.5 de SIATA en vivo e incidentes viales y hurto
por comuna.

de los conjuntos de MEData con periodicidad Cámaras públicas de tránsito
y rutas declarada lleva más de 1,5 veces ese plazo sin comparadas por
aire y siniestralidad. actualizarse (313 de 338, catálogo consultado el
10 PulsoBot: responde con la cifra y su fuente, y de noviembre de 2026).
mueve el mapa. Agencia de datos: audita frescura, limpia y propone
mejoras a cada conjunto.

La arquitectura en una línea

Datos abiertos Pipeline Next.js en Vercel Mapa + IA MEData (DKAN),
SIATA, → Descarga, auditoría y → API propia con caché y → MapLibre,
deck.gl y Gemini datos.gov.co, GeoMedellín limpieza reproducibles copia
de respaldo con herramientas

Tres lecciones para su reto

El dato manda La IA no inventa cifras Privacidad por diseño La mejor
idea muere si el dato En PULSO la IA elige la Solo agregados: conteos de
1 a no existe o no está al día. herramienta; cada número sale 4
suprimidos y ningún dato Validen la fuente el primer día. de una función
que se puede personal publicado. verificar.

De los datos abiertos al MVP con IA · Cátedra Industria TI 3 E L M A PA

La ruta en 5 pasos El entregable de cada paso es la entrada del
siguiente. Si un paso no está listo, no avancen: es la forma más rápida
de llegar al final.

1 Pregunta + portales de datos → Conjunto elegido con licencia

2 Conjunto crudo → Dato limpio y script reproducible

3 Dato limpio → Brief y prototipo

4 Brief + agente de IA → App funcionando en local

5 App en local → URL pública, README y video

Cómo se reparte la semana

Mié 25 Jue 26 Vie 27 Sáb 28 Dom 29 -- Lun Mar 1 Mié 2 dic 30 Hoy Paso 1
Paso 2 Paso 3 Paso 5 Entrega Charla, equipos Elegir y probar Perfilar y
Brief y prototipo Paso 4 Desplegar, URL, y pregunta el dato limpiar
Construir con el README y repositorio y agente video video

Elijan su agente de IA El método funciona con cualquier agente. Lo
importante es darle contexto (BRIEF.md y AGENTS.md), pedirle un plan y
revisar lo que hace.

Agente Qué es Costo para empezar (puede cambiar)

Claude Code Agente en terminal y en VS Code Plan de pago de Claude
claude.com/claude-code

Antigravity IDE con agentes de Google Gratis en vista previa
antigravity.google (Gemini)

VS Code + Copilot Modo agente dentro del editor Gratis para estudiantes
(GitHub code.visualstudio.com Education)

Cursor Editor con agente integrado Plan gratuito limitado cursor.com

Gemini CLI Agente en terminal Nivel gratuito
github.com/google-gemini/gemini- cli

De los datos abiertos al MVP con IA · Cátedra Industria TI 4  PA S O 1 D
E 5

     1               Encontrar el dato                                                                                    Día 1

                     Herramienta: MEData · datos.gov.co · SIATA · medata.app.medellin.gov.co

Qué es Consulta los datos desde la terminal Todo empieza con una
pregunta sobre la ciudad y un curl
https://medata.app.medellin.gov.co/api/ dato público que la pueda
responder. Antes de escribir 1/metastore/schemas/dataset/items código,
el equipo elige el conjunto de datos y revisa si sirve: qué trae, cada
cuánto se actualiza y bajo qué curl
"https://www.datos.gov.co/resource/ha6j- licencia se puede usar.
pa2r.json?\$limit=5"

Cómo hacerlo curl "https://api.open-meteo.com/v1/forecast?
latitude=6.25&longitude=-75.57¤t=temperature\_ 2m" 1 Escriban una
pregunta en una frase. Ejemplo: ¿en qué comunas se concentran los
incidentes viales y a qué hora?

2 Busquen el conjunto en MEData (portal de datos Antes de seguir,
verifica abiertos de la Alcaldía de Medellín) o en La pregunta cabe en
una frase datos.gov.co. Tengo la URL del conjunto y su licencia 3
Revisen la ficha: licencia, periodicidad declarada, Sé cada cuánto se
actualiza el dato fecha de la última actualización y formato (CSV, JSON,
API).

4 Prueben la API o descarguen una muestra con los Tip. El catálogo de
MEData también es comandos de la derecha. un dato: así descubrimos que
la mayoría 5 Si el dato está muy desactualizado o no responde de
conjuntos están desactualizados. la pregunta, cambien de conjunto hoy,
no el día 5.

     ASÍ LO HICIMOS EN PULSO               pulsomedellin.com

      Pregunta                                    Fuentes                                   Primer hallazgo
      ¿Qué tan al día están los datos             Catálogo de MEData (433                   De 338 conjuntos con periodicidad
      abiertos de Medellín y qué se puede         conjuntos), incidentes viales y hurto     declarada, 313 llevaban más de 1,5
      saber hoy con ellos?                        de MEData, PM2.5 de SIATA,                veces ese plazo sin actualizarse.
                                                  Policía en datos.gov.co.

De los datos abiertos al MVP con IA · Cátedra Industria TI 5  PA S O 2 D
E 5

     2                 Entender y limpiar                                                                            Día 2

                       Herramienta: Tu agente de IA + Python o TypeScript · Colab, Jupyter o Node

Qué es Prompt para copiar Los datos públicos llegan con problemas: Actúa
como ingeniero de datos. Descarga una codificaciones raras, columnas
vacías, fechas en muestra de \[URL del conjunto\], describe cada varios
formatos y, a veces, datos personales. En este columna (tipo, nulos,
valores raros), detecta la paso el agente de IA perfila el dato y
escribe un script codificación y las columnas con datos de limpieza que
se puede volver a correr. personales, y propón reglas de limpieza. Luego
escribe un script reproducible que genere un Cómo hacerlo archivo limpio
y un resumen con las cifras clave. No inventes cifras: todo debe salir
del dato. 1 Abran el proyecto en su agente de IA y denle la URL o una
muestra del archivo.

2 Pídanle un perfil: columnas, tipos, nulos, valores Antes de seguir,
verifica atípicos y rango de fechas. Tengo un diccionario de columnas 3
Decidan ustedes las reglas de limpieza; el agente El script se puede
volver a correr las convierte en un script reproducible. No quedan datos
personales expuestos 4 Quiten o agreguen las columnas con datos
personales (nombre, documento, placa, dirección exacta). Tip. Pídanle al
agente que les explique el 5 Guarden el resultado limpio (JSON o CSV) y
código. Si no lo entienden, no lo pueden anoten en el README de dónde
salió cada cifra. defender en el pitch.

     ASÍ LO HICIMOS EN PULSO               pulsomedellin.com

      Descarga parcial                  Perfil                      Privacidad                     Agregados
      Inicio y final del archivo,   →   Codificación, tipos y   →   Datos personales           →   Celdas de 250 m y
      sin bajar todo                    columnas vacías             ocultos y conteos de 1 a       tablas por comuna en
                                                                    4 suprimidos                   JSON

De los datos abiertos al MVP con IA · Cátedra Industria TI 6  PA S O 3 D
E 5

     3               Definir el MVP                                                                            Día 3

                     Herramienta: Chat de IA + prototipo · Claude, Gemini, ChatGPT, Stitch o v0

Qué es Prompt para copiar Con el dato limpio ya saben qué se puede
mostrar. Actúa como product manager. Con esta Ahora definen el producto
mínimo: quién lo usa, qué pregunta y este conjunto de datos abiertos,
arma decisión le ayuda a tomar y qué pantallas necesita. Lo el brief de
un MVP web que un equipo de 5 que no quepa en una semana se anota para
la versión construya en 4 días. Incluye: 1) el problema en 2. una frase,
2) el usuario y la decisión que le ayuda a tomar, 3) máximo 3
funcionalidades, 4) Cómo hacerlo las pantallas y qué dato alimenta cada
una, 5) el hallazgo que queremos mostrar y 6) lo que 1 Peguen en un chat
de IA la pregunta, el diccionario de columnas y el prompt de la derecha.
queda para la versión 2.

2 Recorten a máximo 3 funcionalidades: una vista principal, un detalle y
algo que sorprenda. Antes de seguir, verifica 3 Generen un prototipo de
las pantallas con la El brief cabe en una página herramienta que
prefieran y revísenlo en el celular. Cada pantalla sabe de qué dato vive
4 Repartan el trabajo entre los 5 integrantes (roles El equipo tiene
roles claros en la página 2).

5 Guarden el brief como BRIEF.md en el repositorio: será el contexto del
agente en el paso 4. Tip. Un buen hallazgo vale más que diez gráficos.
Busquen la cifra que nadie conocía.

     ASÍ LO HICIMOS EN PULSO               pulsomedellin.com

       Problema                         Usuario                MVP                           Versión 2
       Los datos de la ciudad           Ciudadanos y           Mapa en vivo · Agencia        Login, reportes
       existen, pero están              funcionarios que       que audita los datos ·        ciudadanos y alertas
       dispersos y no se sabe           quieren entender la    Asistente que cita la         por correo
       si están al día.                 ciudad con datos.      fuente

De los datos abiertos al MVP con IA · Cátedra Industria TI 7  PA S O 4 D
E 5

     4               Construir con IA                                                                    Días 4 a 6
                     Herramienta: Claude Code · Antigravity · VS Code · Cursor · el agente
                     que prefieran

Qué es Prompt para copiar El agente escribe el front, el back y la
conexión con la Construye este MVP con Next.js, TypeScript y API;
ustedes deciden, revisan y prueban. La API se Tailwind siguiendo
BRIEF.md. Consume \[API\] consume desde el servidor con caché, para no
desde el servidor con caché de 10 minutos y usa depender de que la
fuente responda en el momento una copia en JSON si la fuente no
responde. de la demo. Muestra \[visualización\]. Si hay que guardar
datos, usa Supabase con RLS en todas las Cómo hacerlo tablas y las
llaves en variables de entorno. Primero muéstrame el plan y espera mi 1
Creen el repositorio en GitHub y agreguen un archivo AGENTS.md con las
reglas del proyecto y aprobación. el BRIEF.md.

2 Pídanle al agente un plan antes de escribir código Antes de seguir,
verifica y apruébenlo. La app corre en local con datos reales 3 Consuman
la API desde el servidor (route handler) Si la fuente se cae, la app no
se rompe con caché y una copia de respaldo en JSON. Se ve bien en el
celular 4 Si necesitan guardar histórico, usuarios o reportes, agreguen
Supabase con reglas de acceso (RLS).

5 Prueben en local, en el celular y con la fuente Tip. El agente puede
ser cualquiera; el caída. Hagan commit cada vez que algo funcione.
método es el mismo: contexto claro, plan aprobado y pruebas tuyas.

     ASÍ LO HICIMOS EN PULSO               pulsomedellin.com

      Fuentes                           API propia               Visualización                PulsoBot
      MEData, SIATA,                    Route handlers con       Mapa 3D con MapLibre y       Gemini elige la
      datos.gov.co, cámaras      →      caché y copia de     →   deck.gl, sin llaves      →   herramienta; las cifras
      públicas                          respaldo                                              salen de funciones
                                                                                              deterministas

De los datos abiertos al MVP con IA · Cátedra Industria TI 8  PA S O 5 D
E 5

     5               Desplegar y contar                                                                                    Día 7

                     Herramienta: GitHub · Vercel · Supabase (opcional) · vercel.com

Qué es Publica desde la terminal Un MVP no existe hasta que tiene un
link. Publiquen la gh repo create mi-mvp --public --source=. --p app en
Vercel, documenten las fuentes en el README ush y graben un video corto
que cuente la pregunta, el dato y el hallazgo. npx vercel --prod

Cómo hacerlo npx vercel env add GOOGLE_GENERATIVE_AI_API_K EY 1 Suban el
código a GitHub (sin archivos .env ni llaves).

2 Importen el repositorio en Vercel y configuren las variables de
entorno. Antes de seguir, verifica La app abre con una URL pública 3
Abran la URL en el celular y prueben cada pantalla en producción. El
README cita fuentes y licencias Ninguna llave secreta quedó en GitHub 4
Completen el README: pregunta, fuentes con licencia y fecha de corte,
cómo correrlo y cómo usaron la IA. Tip. Los datos de MEData son CC BY-SA
5 Graben un video de 2 minutos: problema, dato, 4.0: se pueden usar,
siempre citando la demo y hallazgo. fuente.

     ASÍ LO HICIMOS EN PULSO               pulsomedellin.com

                   https://pulsomedellin.com


      GitHub       código abierto (MIT)   →      Vercel      deploy en cada merge   →         Dominio   pitch y video en la final

De los datos abiertos al MVP con IA · Cátedra Industria TI 9 REFERENCIA

Portales de datos y reglas de juego Fuente Qué tiene Licencia

MEData Datos abiertos de la Alcaldía de Medellín (API CC BY-SA 4.0 en la
medata.app.medellin.gov.co DKAN) mayoría

datos.gov.co Portal nacional (API Socrata con filtros SoQL) Revisar cada
conjunto datos.gov.co

SIATA Calidad del aire, lluvia y cámaras del Valle de Citar la fuente
siata.gov.co Aburrá

GeoMedellín Capas geográficas: comunas, barrios, vías Citar la fuente
geomedellin-m- medellin.opendata.arcgis.com

Open-Meteo Clima y calidad del aire sin llave CC BY 4.0 open-meteo.com

Cómo los vamos a evaluar

Peso Criterio Qué miramos

25 % Uso del dato Fuente pública real, citada con licencia y fecha de
corte; limpieza explicada.

25 % Producto URL pública que funciona en celular y computador, con
datos reales.

20 % Hallazgo Una pregunta clara y una cifra o patrón que aporte algo
nuevo.

15 % Calidad técnica API desde el servidor, caché, manejo de errores,
llaves fuera del código.

15 % Video y README Video de 2 minutos claro; README con cómo correrlo y
cómo usaron la IA.

Buenas prácticas

        Citen cada fuente con su licencia y fecha de                        No publiquen datos personales (Ley 1581 de
        corte.                                                              2012): solo agregados.
        Consuman las APIs desde el servidor, con                            Si usan Supabase, activen RLS en todas las
        caché.                                                              tablas.
        Guarden las llaves en variables de entorno;                         Declaren en el README cómo usaron la IA.
        nunca en GitHub.

De los datos abiertos al MVP con IA · Cátedra Industria TI 10  1 2 3 4 5

ENCONTRAR EL ENTENDER Y DEFINIR EL MVP CONSTRUIR CON DESPLEGAR Y DATO
LIMPIAR Chat de IA + prototipo IA CONTAR MEData · datos.gov.co · Tu
agente de IA + Python Claude Code · Antigravity GitHub · Vercel · SIATA
o TypeScript · VS Code · Cursor Supabase (opcional)

              Ahora les toca a ustedes
                          Elijan una pregunta, encuentren el dato y recorran los 5 pasos.
                               La IA no reemplaza el criterio del ingeniero: lo acelera.



                Lista de entrega · miércoles 2 de diciembre
                     URL pública en Vercel
                     Repositorio en GitHub con README completo
                     Video de 2 minutos
                     Nombres de los 5 integrantes




                Mariutsi Alexandra Osorio Sanabria                                       Juan Camilo Villa
                                  Profesora                                                     Estudiante
                    Ingeniería en Ciencia de Datos · ITM                          Ingeniería en Ciencia de Datos · ITM




                                                          Sede Medellín
                                                          Cátedra Industria TI


