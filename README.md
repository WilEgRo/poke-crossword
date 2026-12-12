# Poke-Crucigrama

Crucigrama por turnos con Pokémon. Fangame no oficial, hecho por fans,
sin fines de lucro, sin publicidad, sin login obligatorio y sin tracking.

> **Disclaimer:** Poke-Crucigrama es un fangame no oficial. No está
> afiliado a Nintendo, Game Freak ni The Pokémon Company, y no tiene
> ninguna relación comercial con ellos. Pokémon y sus personajes son
> marcas registradas de sus respectivos dueños. Este proyecto es solo
> para aprender y jugar, sin lucro y sin publicidad.

## Cómo se juega

1. Elegí una generación (Gen 1-9, todas disponibles) y una
   dificultad por tamaño de tablero: **Fácil 7x7, Medio 10x10 o
   Difícil 12x12**. El tablero mezcla palabras de las 9
   generaciones: la generación elegida es la de la partida, no
   un filtro del vocabulario. La partida guardada recuerda su
   dificultad.
2. El mazo tiene exactamente **5 cartas**. Arrastrá una carta a una
   casilla blanca del tablero (funciona con mouse y con el dedo, en
   el celular), o tocá una carta para seleccionarla y después tocá
   una casilla. La letra queda **provisoria**: se ve en gris con
   borde punteado y todavía no suma puntos. Antes de validar la
   podés quitar tocándola (vuelve al mazo) o arrastrarla a otra
   casilla. Las letras ya validadas quedan fijas en azul y no se
   pueden mover.
3. Apretá **Validar** (botón verde, con la cantidad de letras
   provisorias). Recién ahí el programa revisa las letras:
   cada letra correcta suma **1 punto** y queda fija; cada letra
   incorrecta **resta 1 punto** (el puntaje no baja de 0) y vuelve
   al mazo. Si con las correctas se completa una palabra, ganás
   puntos extra iguales a su longitud. Después de validar, el mazo
   se rellena de nuevo hasta 5 cartas.
4. **Pasar** cede el turno: el oponente virtual suma 2 puntos y las
   letras provisorias vuelven al mazo sin puntos ni castigo.
   (Pasar ya no renueva el mazo con cartas nuevas: devolver las
   provisorias y a la vez descartar el mazo las haría desaparecer.
   Para cartas nuevas está Cambiar.)
5. **Pista** (bombilla, 1 uso) revela una letra de la palabra
   seleccionada. **Palabra** (lupa, 1 uso) muestra la pista completa
   de la palabra seleccionada. **Cambiar** (1 uso) renueva el mazo y
   el **+** (1 uso) agrega una letra.
6. No hay límite de tiempo ni monedas. La partida se guarda sola en
   tu navegador (localStorage) y el historial queda guardado en tu
   dispositivo. La clave de guardado es `poke-crossword:save:v5`:
   las partidas viejas sin provisorias cargan con provisorias vacías.

Las pistas viven **dentro del tablero**, en casillas de pista
justo antes de cada palabra, como en el crucigrama escandinavo:
un sprite del Pokémon o un texto corto (por ejemplo `TIPO
BICHO`, o `ATAQUE TIPO FUEGO POT 110` para un ataque). La pista
**nunca dice el nombre** de la respuesta: adivinarlo es el
juego. Cuando una palabra se completa, ahí sí se muestra su
nombre.

**No hay lista de preguntas abajo ni panel de palabra
seleccionada**: todo está en la hoja, como en la captura del
original. La fila 0 del tablero (el techo) es toda casillas de
pista SOLO verticales (▼), una por columna, salvo la (0,0), que
es el **logo** (por ahora una Poké Ball dibujada con CSS;
después se sube ahí una torre/imagen). La columna 0 (el
vertical de la izquierda) es toda casillas de pista SOLO
horizontales (▶): NO hay preguntas verticales en la columna 1.
Tocá una casilla de pista para seleccionar su palabra. Las
letras ya colocadas se ven en azul, como en la referencia, y la
palabra seleccionada se resalta en amarillo.

**Abreviaturas (regla de Wilson)**: se acepta UNA sola letra
como respuesta (Pikachu -> P, Mewtwo -> M) y abreviaturas por
INICIALES ("Pueblo Paleta" -> PP, "Bici de Carrera" -> BC,
"Máquina Técnica" -> MT). Las palabras de 1 letra son
LIMITADAS: máximo 2 por tablero (y máximo 3 de 2 letras). Las
palabras de 1 letra se marcan completas pero NO dan bonus: si
dieran, cada letra correcta valdría +2.

## Reglas escandinavas (código propio, en `src/lib/crossword.ts`)

1. **Cada palabra tiene una sola pista**, en la casilla justo
   antes de su primera letra, con flecha ▶ (horizontal) o ▼
   (vertical). Una casilla de pista puede tener DOS pistas (una
   vertical y una horizontal), partidas en dos mitades: siempre
   que la casilla tenga por debajo otra casilla o por la derecha
   otra casilla, van las dos preguntas.
2. **La pista nunca revela la respuesta**: ni el nombre en
   español, ni el N.º. La pista es el sprite (si es Pokémon) o
   un texto corto, más un PATRÓN con la mayoría de las letras
   ocultas y solo 1-2 reveladas: EEVEE -> `E___E`, CHARIZARD ->
   `C________` (corrección de Wilson, 2026-12-12). Para
   abreviaturas de 1-2 letras no se chequea que la pista
   contenga esas letras como subcadena (cualquier texto de 1-2
   letras aparece en casi todo).
3. **Todo tramo de letras de largo ≥ 2 es una palabra
   registrada**, y en los tableros de plantilla cada casilla de
   letra pertenece a al menos una palabra (también los huecos
   de 1 letra): no quedan letras sueltas ni palabras sin pista.
4. **Dos palabras de la misma dirección no comparten casilla de
   pista**, y una casilla de pista nunca es casilla de letra.
   La pista del medio corta AMBAS direcciones: no se pone
   letra encima de una pregunta.
5. **Plantillas corregidas (2026-12-12)**: el tablero es 10x10
   y se llena al 100% (llenado 1,0, cero casillas nulas). La fila
   0 es TODA casillas de pista SOLO verticales (▼) y la columna 0
   es TODA casillas de pista SOLO horizontales (▶), salvo la
   (0,0), que es el logo. Hay 5 plantillas (`Fácil A`, `Fácil B`
   en 7x7; `Clásica`, `Rincón` y `Esquina` en 10x10) con 4-6
   pistas interiores POCAS y dispersas, nunca una fila entera de
   pistas en el medio. Los huecos son en su mayoría LARGOS (5 a
   9 letras, para darle dificultad): máximo 4 huecos de 1 letra
   y máximo 3 de 2 por tablero, y ningún hueco de 3 ni de 4. Una
   palabra puede terminar antes del borde y la siguiente celda es
   una pista. El difícil de 12x12 no tiene plantillas: no existe
   ninguna válida bajo estas reglas, así que usa el generador
   por cruces.
6. **Casillas separadoras**: las `#` de la plantilla que no son
   la pista de ninguna palabra se dibujan azules con un punto,
   sin pista. En las plantillas nuevas no debería haber ninguna
   (salvo el logo, que no cuenta). Se cuentan y el test las
   reporta.
7. **Palabra recortada y palabra cortada (2026-12-12, ideas de
   Wilson: "hacer trampa" en vez de decir "no se puede")**:
   cuando un hueco no se llena con nombres completos, el solver
   prueba recortes, comodines y cortadas, mezclados con palabras
   completas y abreviaturas (las completas primero; hay un tope
   de recortes por tablero, un tercio de los huecos largos, para
   los recortes por prefijo y los comodines, pero NO para las
   cortadas: medido, los llenados que existen las necesitan en
   2/3 o más de los huecos):
   - **Recorte por prefijo**: un hueco de largo L acepta una
     palabra de largo L+1 con sus primeras L letras (CHARIZARD
     -> CHARIZAR). La letra que falta queda fuera del tablero y
     la pista muestra el patrón `CHARIZAR…`.
   - **Comodín**: un hueco de largo L acepta una palabra de
     largo L cuya ÚLTIMA letra es una casilla comodín `_`
     (`CHARIZAR_`): esa letra NO la fija esta palabra, la fija
     la palabra que la cruza y el jugador la deduce por el cruce
     (si el cruce pone una X, el tablero dice CHARIZARX).
     Dos comodines nunca comparten la misma casilla.
   - **Cortada (corrección de Wilson, 2026-12-12)**: un hueco de
     largo L acepta un TROZO CONTIGUO de largo L de una palabra
     más larga, que puede empezar en cualquier posición
     (CHARMELEON aporta RME, HAR, ARM...). Solo se usa cuando el
     hueco se queda sin candidatos completos/recortes: por
     ejemplo, quedan 3 casillas y en el medio está la letra M de
     un cruce, y ningún Pokémon tiene la M en el medio en esa
     posición; ahí se busca un Pokémon que tenga esa letra
     (CHARMELEON) y en el tablero van solo RME, con la M fijada
     por el cruce. La pista muestra el dibujo y el patrón con el
     trozo en blanco (`CHA___LEON`) y nunca revela las letras del
     trozo. Cuando la palabra completa encaja, va completa.
   - **Puntos**: una palabra recortada o cortada se completa con
     sus letras del tablero; el bonus es la cantidad de letras
     del tablero (la casilla comodín no da puntos por sí misma,
     solo cuenta cuando se valida la palabra que la cruza). Sin
     bonus para palabras de 1 letra, como ya estaba.
   - **Pista**: el sprite (si es Pokémon) + el patrón, nunca el
     nombre completo en texto (ver regla 2). El patrón de un
     recorte (`CHARIZAR…`, `CHARIZAR_`) muestra las letras que
     ya están en el tablero, así que no regala nada que el
     jugador no vea en la cuadrícula. El patrón de una cortada
     (`CHA___LEON`) revela solo el prefijo y el sufijo, nunca el
     trozo.

### Resultado del generador de plantillas (medido)

Medido con `scripts/test-generator.ts` (20 intentos por
plantilla, backtracking con el hueco de menos candidatos
primero, en dos fases: palabras largas primero, abreviaturas
de 1 letra después; vocabulario Gen 1-9; con recortes y
comodines desde 2026-12-12, ver regla 7):

- **Fácil A (7x7, 12 huecos: 1x1, 7x5, 4x6): 0/20 (0%)**, 15.882
  nodos por intento. Hueco que mata: vertical de 6 en (1,2),
  en los 20 intentos.
- **Fácil B (7x7, 13 huecos: 1x1, 2x2, 7x5, 3x6): 20/20 (100%)**,
  1.328 nodos por intento. **Primera plantilla densa que se
  llena**: 13 palabras, fill 1,00, 6,7 cortadas y 2,0 recortes
  por partida, 0 comodines, 0 pistas duplicadas, 7 separadoras.
- **Clásica (10x10, 23 huecos: 3x1, 2x2, 3x6, 2x7, 2x8, 11x9):
  0/20 (0%)**, 10.499 nodos por intento. Hueco que mata:
  vertical de 9 en (1,1), en los 20 intentos.
- **Rincón (10x10, 22 huecos: 1x1, 3x2, 1x5, 3x6, 2x8, 12x9):
  0/20 (0%)**, 4.975 nodos por intento. Hueco que mata: vertical
  de 9 en (1,4), en los 20 intentos.
- **Esquina (10x10, 22 huecos: 2x1, 2x2, 3x6, 1x7, 3x8, 11x9):
  0/20 (0%)**, 14.070 nodos por intento. Hueco que mata:
  vertical de 9 en (1,2), en los 20 intentos.
- **Difícil 12x12: sin plantillas** (no existe ninguna válida
  bajo estas reglas; ver la nota en `TEMPLATES`).

En 50 partidas por dificultad, **150/150 válidas, 0 errores**:

- **Fácil 7x7: 50/50 con plantilla (100%)**, llenado mediano
  **1,00**, mediana de **13 palabras** por partida, 1 palabra de
  1 letra y 2 de 2, **6,52 cortadas y 2,14 recortes** por partida,
  0 comodines. Longitudes (total 50 partidas): 1:50, 2:100,
  5:350, 6:150.
- **Medio 10x10: 0/50 con plantilla**, llenado mediano **0,56**,
  mediana de **8 palabras** por partida, 0 palabras de 1 letra,
  0 recortes y 0 comodines por partida. Longitudes:
  4:54, 5:58, 6:83, 7:102, 8:58, 9:48.
- **Difícil 12x12: 0/50 con plantilla**, llenado mediano **0,53**,
  mediana de **11 palabras** por partida, 0 palabras de 1 letra,
  0 recortes y 0 comodines por partida. Longitudes:
  4:89, 5:140, 6:94, 7:76, 8:67, 9:48, 10:25, 11:17.

La regresión Starmie sigue OK: ninguna pista ni patrón revela
el nombre.

**Nota honesta: con las cortadas, Fácil B se llena 20/20 y
Fácil juega tableros densos de verdad (fill 1,00).** El 10x10
sigue sin llenarse ni con Gen 2-9 ni con recortes, comodines y
cortadas: el hueco que mata es siempre el primer vertical de
la izquierda (sus letras son las primeras letras de las
horizontales que lo cruzan y ninguna palabra encaja con esa
combinación), y el tope de recortes no es la causa (con el
tope levantado, Fácil A sigue 0/10). Las plantillas de bandas
anteriores sí se llenaban 20/20, pero violaban las reglas de
Wilson (preguntas verticales en la columna 1 y ~45 respuestas
de 1 letra por tablero) y se borraron.

**Ataque al primer vertical (2026-12-12, aprobado por Wilson):
14 diseños nuevos probados, ninguno se llena.** Se probó
acortar el primer vertical (columna 1 corta, vertical de 6 en
10x10 y de 5 en 7x7), que empiece más abajo (barra de pistas en
la columna 1 o 2), partirlo con una pista interior, romper el
rectángulo con escaleras y quiebres centrales (10x10 y 12x12),
liberar celdas del vertical con abreviaturas de 1 letra,
elegir el vertical primero en el solver, recortes de 2 letras
y quitar el tope de recortes: **todos 0/20**. El efecto es
"pegarle al topo": acortar el vertical solo mueve el asesino a
la siguiente columna (con la barra, el asesino pasa a la
columna 2; liberando 2 celdas, la columna 1 se arregla pero el
asesino pasa a la columna 3). El que más se acercó fue la barra
en la columna 1 (10/18 huecos llenos antes de morir), pero
viola la regla de Wilson (pregunta vertical en la columna 1);
entre los que respetan las reglas, el mejor es partir la
columna 2 en la fila 3 (9/19 huecos). **Prueba de
insatisfacibilidad**: Fácil A no tiene ningún llenado ni sin
tope de candidatos ni de recortes (búsqueda exhaustiva, el
árbol se agota en 27.946 nodos); Clásica exploró 1.258.600
nodos en 900 s sin encontrar llenado. La geometría no deja
romper el rectángulo: con 100% de llenado, sin huecos de 3-4
y con tope de 4 de 1 letra y 3 de 2, como mucho se rompen 2-3
columnas y siempre quedan 4 o más columnas completas de 9
letras cruzando 9 horizontales de 9 (un cuadrado de palabras
9x9). Ver `docs/vocabulario-investigacion.md`, última sección,
con la tabla completa de los 14 diseños.

El camino para que las plantillas de 10x10 se llenen es ampliar el
vocabulario no-Pokémon (ciudades, líderes y objetos de Gen 2-9,
que hoy siguen siendo solo Gen 1) o aceptar más huecos de 1
letra, como tiene el original (4 en su tablero 7x9). Ninguna de
esas dos decisiones está tomada: hace falta que Wilson elija.
La cortada ya demostró que mueve la aguja (Fácil B 20/20), pero
en 10x10 el primer vertical de 9 sigue siendo el asesino.

El botón **Palabra** muestra **la misma pista que la casilla del
tablero** (una sola fuente de verdad): si la pista es un sprite,
se ve el mismo sprite; si es texto, el mismo texto. No hay una
descripción de Pokédex distinta que contradiga al tablero, ni
panel de palabra seleccionada abajo.

## La dinámica, inspirada sin copiar

La dinámica está inspirada en Crossword Master de Easybrain
(crucigrama por turnos, mazo de letras, puntos por letra y extra por
palabra, pistas, autoguardado), según el análisis clean-room en
`~/workspace/reverse-lab/notes/crossword-puzzles.md` (sección 9).

Lo que el análisis con REA encontró en el APK (sin descompilar
código ni extraer assets, solo listado del zip y `strings` sobre
los metadatos):

- Unity 2022.3.62f2 con IL2CPP; las pantallas viven dentro de
  Unity, no como actividades de Android.
- **Los niveles NO se generan en el dispositivo: vienen
  pre-autorizados.** El APK trae 270 archivos de nivel
  (`assets/BuiltInData/Android/Levels/<idioma>/cmcs_level_<id>_<timestamp>.bytes`,
  20 por idioma) con rejilla `RLevel` / `Cell2`, y descarga
  catálogos remotos desde `s3-ca-cmcs.easybrain.com`.
- Cada palabra tiene **una pista, de un solo tipo** (`ClueType`:
  `ClueVideo`, `ClueOdd`, `ClueConnection`), en un mapa
  palabra→pista (`BuildClueWordMap`).
- Las pistas son objetos dentro de las casillas (`GridCellView`,
  `TextHintObjectsPool`, `ICellHintAnimator`), no un panel aparte.
- El mazo se rellena de forma pseudoaleatoria con las letras que
  quedan (`PseudorandomRefillEasyLettersProvider` /
  `PseudorandomRefillHardLettersProvider`).
- El oponente no juega en vivo: sus jugadas están precalculadas y
  se reproducen con animación (`OpponentMove`,
  `ExtractOpponentMoves`).

Nuestro juego aplica lo mismo con código propio: niveles
generados en el momento (porque no tenemos niveles pre-autorizados),
una pista por palabra dentro de la casilla, mazo pseudoaleatorio y
oponente que hoy solo suma puntos al pasar (el oponente que juega
letras queda para después).

## La interfaz, igual pero diferente

La pantalla del juego sigue la disposición de la captura de
referencia que eligió Wilson (Crossword Master adaptado a Pokémon):
barra superior con atrás y ajustes, marcador **Tú vs Oponente**,
cinta **Poké Cruci / Nivel** en flujo normal sobre el tablero
(sin tapar ninguna casilla), tablero estilo escandinavo con las
pistas dentro de las casillas (sprite o texto corto con flecha),
**toda la fila superior y toda la columna izquierda con
preguntas**, palabra seleccionada resaltada en amarillo, letras
colocadas en azul, letras provisorias en gris con borde punteado,
mazo de 5 fichas beige arrastrables con el botón **+**, y
barra de acciones **Cambiar / Validar / Pasar / Palabra / Pista**:
**Validar** (verde) y **Pasar** son los dos botones principales,
Cambiar / Palabra / Pista tienen 1 uso por partida. **No hay lista
de preguntas abajo ni panel de palabra seleccionada**: todo está
en la hoja.

**Sin monedas**: no hay píldora de monedas ni tienda, por decisión
de Wilson.

No se copió su código, sus assets, sus gráficos ni su interfaz pixel
por pixel: la disposición se reproduce con componentes, colores y
textos propios, y la lógica es código nuestro.

## Cómo correrlo

Requisitos: Node.js 20+ y npm.

```bash
npm install
npm run dev
```

Abrí http://localhost:5173 en el navegador.

Para producción:

```bash
npm run build
npm run preview
```

## Estructura

```
src/
  main.tsx            Entrada de React
  App.tsx             Pantalla principal y flujo del juego
  index.css           Estilos (Tailwind)
  lib/
    pokemon.ts        Tipos + catálogo embebido de respaldo
    pokemon-data.ts   Capa de datos de Pokémon (legado; el juego usa words.ts)
    words.ts          CAPA DE DATOS: getWordPool, makeClueFor,
                      initialAvailability (único punto de acceso a palabras)
    crossword.ts      Generador de crucigramas (código propio)
    game.ts           Puntos, mazo, pistas, autoguardado e historial
  data/
    gen1.json         Base local Gen 1 (generada con el seed, no a mano)
    words.json        Vocabulario unificado Gen 1-9 (3.946 entradas, con abreviaturas)
scripts/
  seed-pokeapi.mjs   Genera src/data/gen1.json desde PokéAPI (una sola vez)
  fetch-gen2-9.mjs  Descarga los CSV oficiales de PokéAPI (una sola vez) y genera gen2-9-pokemon.json + all-moves-es.json
  seed-words.mjs     Genera src/data/words.json (Pokémon + ataques + listas manuales)
  gen1-moves-es.json Ataques Gen 1 en español (fuente del seed de palabras)
  gen2-9-pokemon.json Pokémon Gen 2-9 en español (874, fuente del seed de palabras)
  all-moves-es.json  Ataques 1-920 en español (fuente del seed de palabras)
  test-generator.ts  Valida las reglas escandinavas en muchas partidas
  test-validate.ts   Valida Validar/Pasar con letras provisorias
  components/
    CrosswordBoard.tsx   Tablero estilo escandinavo, pistas dentro de las casillas (tamaño según dificultad)
    LetterDeck.tsx       Mazo de 5 fichas beige + botón +
    GenerationSelector.tsx  Selector de generación
    DifficultySelector.tsx  Selector de dificultad (Fácil 7x7 / Medio 10x10 / Difícil 12x12)
    HistoryPanel.tsx     Historial local de partidas
```

## Capa de datos (decisión de arquitectura)

**MVP: JSON local.** El vocabulario unificado es `src/data/words.json`:
3.946 entradas de Gen 1-9 en español (1.025 Pokémon, 938 ataques, 11
ciudades, 8 líderes, 15 objetos, 15 tipos), cada una con su
abreviatura por iniciales (1.973 abreviaturas: 1.460 de 1 letra, 504
de 2 y 9 de 3). Un solo archivo de 1,4 MB; el build lo embebe en el
bundle JS (1,17 MB, 157 KB gzip), carga razonable, así que no se
partió por generación. Las ciudades, líderes, objetos y tipos
siguen siendo solo Gen 1.

**El acceso a datos está aislado detrás de una capa:**
`src/lib/words.ts`, con `getWordPool`, `makeClueFor` e
`initialAvailability`. El juego y la UI nunca leen el JSON
directamente ni llaman a ninguna API: todo pasa por esa capa.

**Migración a base de datos, decidida después:** las 9 generaciones
ya están en el JSON (más de 1.000 Pokémon) y el archivo único de
1,4 MB sigue siendo razonable, así que la fuente todavía es el
JSON. Si el vocabulario crece (más ciudades, líderes u objetos de
otras generaciones), la fuente podrá cambiar a SQLite, Postgres o
IndexedDB. Solo cambiará `words.ts` (y, si la fuente pasa a ser
asíncrona, el punto de carga en `App.newGame`). El generador de
crucigramas, las reglas del juego y la UI no se tocan.

## Cómo funciona la generación de pistas (datos locales, sin llamadas en vivo a PokéAPI)

**El juego no llama a PokéAPI al jugar: cero llamadas en vivo.**
Todos los datos viven en `src/data/words.json`, una base local
generada **una sola vez** con el script:

```bash
node scripts/seed-words.mjs
```

El script lee `src/data/gen1.json` (Pokémon, generado con
`seed-pokeapi.mjs`: 2 peticiones por Pokémon x 151, 700 ms entre
peticiones, unos 4 minutos), `scripts/gen2-9-pokemon.json`
(Pokémon Gen 2-9, generado con `fetch-gen2-9.mjs` desde los CSV
oficiales de PokéAPI: una sola descarga, sin peticiones
individuales), `scripts/gen1-moves-es.json` y
`scripts/all-moves-es.json` (ataques en español; con
`--fetch-moves` se vuelven a descargar: 165 peticiones, 350 ms
entre peticiones), y suma las listas manuales de ciudades,
líderes, objetos y tipos con sus pistas en español. El script es
solo para regenerar la base, no se corre al jugar.

Si el JSON no existe (por ejemplo, en un clon fresco sin correr el
seed), el juego usa un catálogo embebido de 29 Pokémon de la Gen 1
en `src/lib/pokemon.ts`, con pistas propias basadas en su tipo y
rasgos, así que siempre se puede jugar sin conexión. Los sprites se
cargan de la URL pública de sprites de PokéAPI cuando hay red; sin
red, el juego funciona igual, solo sin la imagen.

## Qué queda para después

- **El algoritmo del "mejor crucigrama del mundo"** (lo próximo
  que pidió Wilson): las plantillas de bandas se borraron el
  2026-12-12 porque violaban sus reglas (preguntas verticales
  en la columna 1 y ~45 respuestas de 1 letra por tablero). Las
  plantillas nuevas (`Fácil A/B`, `Clásica`, `Rincón`,
  `Esquina`) dan 0/20 también con Gen 2-9: cada palabra larga
  cruza 5-9 palabras largas y el sistema queda sobre-restringido
  aunque el vocabulario sea 5 veces más grande. La búsqueda
  exhaustiva lo prueba (hasta el patrón sin pistas interiores
  falla). El difícil de 12x12 no tiene plantillas: no existe
  ninguna válida bajo estas reglas (las únicas que salen por
  annealing son tableros degenerados con ~58 separadoras). Lo
  que sigue es una decisión de Wilson: ampliar el vocabulario
  no-Pokémon (ciudades, líderes, objetos de Gen 2-9) para dar
  más palabras largas, o aceptar más huecos de 1 letra, como
  tiene el original (4 en su tablero 7x9).
- Oponente virtual completo, como en el original (hoy solo suma
  2 puntos cuando se pasa el turno).
- Modo contra un amigo (local o en línea).
- Ocultar las respuestas de verificación hasta terminar la partida.
- Más variedad de pistas (silueta del Pokémon, pista por evolución o rasgos).
- Guardado en la nube con login opcional (hoy el historial es local).

## Licencia y notas legales

Código propio del proyecto, para uso no comercial. Los datos de
Pokémon provienen de PokéAPI (descargados una sola vez con el seed
y guardados en local, sin llamadas en vivo al jugar); los sprites
se cargan desde la URL pública de sprites de PokéAPI. No se
incluyen assets, código ni gráficos del juego original.
