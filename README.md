# Poke-Crucigrama

Crucigrama por turnos con Pokémon. Fangame no oficial, hecho por fans,
sin fines de lucro, sin publicidad, sin login obligatorio y sin tracking.

> **Disclaimer:** Poke-Crucigrama es un fangame no oficial. No está
> afiliado a Nintendo, Game Freak ni The Pokémon Company, y no tiene
> ninguna relación comercial con ellos. Pokémon y sus personajes son
> marcas registradas de sus respectivos dueños. Este proyecto es solo
> para aprender y jugar, sin lucro y sin publicidad.

## Cómo se juega

1. Elegí una dificultad **por generaciones**: **Fácil** (solo Gen 1,
   Kanto), **Medio** (Gen 1-3, Kanto, Johto y Hoenn) o **Difícil**
   (Gen 1-9, todas las generaciones). La dificultad NO es el tamaño
   del tablero: el tablero lo construye el generador "Autodefinido"
   (ver "Reglas" abajo) y es 11x11 o 12x12 en Fácil/Medio y **13x13
   en Difícil**. Lo que cambia con la dificultad, además del
   vocabulario, es lo ambiguas que son las pistas (ver regla 7). La
   partida guardada recuerda su dificultad.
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
   dispositivo. La clave de guardado es `poke-crossword:save:v12`:
   las partidas viejas (v11 o anteriores) no cargan, porque el
   formato cambió con el refactor (el tablero ahora tiene
   `photoBlocks` y `cols`).

Las pistas viven **dentro del tablero**, en casillas de pista
justo antes de cada palabra, como en el crucigrama escandinavo:
un sprite del Pokémon o un texto corto (por ejemplo `TIPO
BICHO`, o `ATAQUE\nNORMAL · 40` para un ataque en Fácil). La pista
**nunca dice el nombre** de la respuesta: adivinarlo es el
juego. Cuando una palabra se completa, ahí sí se muestra su
nombre.

**No hay lista de preguntas abajo ni panel de palabra
seleccionada**: todo está en la hoja, como en la captura del
original. Las casillas de pista llevan flecha ▶ (horizontal) o ▼
(vertical), y una misma casilla puede llevar DOS pistas (una
vertical y una horizontal), partidas en dos mitades. Tocá una
casilla de pista para seleccionar su palabra. Las letras ya
colocadas se ven en azul, como en la referencia, y la palabra
seleccionada se resalta en amarillo. Las casillas que no son
letra ni pista quedan oscuras y bloqueadas (el tablero no se
llena al 100%: el llenado mediano es ~0,75, ver "Resultado del
generador (medido)").

**Bloques de foto (PhotoBlocks, refactor de Wilson,
2026-12-12)**: en las esquinas del tablero hay 4 bloques grandes
con el artwork oficial en HD del Pokémon: 3 son las palabras
protagonistas de la partida (se eligen entre las más largas y se
marcan `featured`) y el 4.º es decorativo, con el emblema de Poké
Cruci. El bloque ocupa 2x2 o 3x3 casillas y su palabra se juega
igual que las demás (su pista es la imagen grande).

**Abreviaturas y palabras cortas (regla de Wilson, y lo que
quedó de ella)**: el vocabulario (`src/data/words.json`) sigue
teniendo abreviaturas por INICIALES ("Pueblo Paleta" -> PP,
"Bici de Carrera" -> BC, "Máquina Técnica" -> MT) y respuestas de
1 letra (Pikachu -> P, Mewtwo -> M), pero **el generador
Autodefinido NO las coloca en el tablero**: filtra las
abreviaturas (`!w.isAbbrev`) y `validatePuzzle` exige que toda
palabra no-micro tenga 3 o más letras. En el tablero no hay
palabras de 1 letra. Los cruces cortos los resuelven las
palabras **micro** (ver regla 6): siglas y términos técnicos
de 2 a 5 letras (PS, PP, MT, MO, PC, KO, EV, IV, ASH, OAK...),
con su pista escrita a mano. El código de puntos todavía
contempla el caso de 1 letra (completar una palabra de 1 letra
no da bonus), pero en la práctica no se da.

## Reglas (código propio, en `src/lib/crossword.ts`)

El refactor de Wilson (commit 37b24693, 2026-12-12) eliminó las
plantillas (`TEMPLATES`, `fillTemplate`, `slotsFromTemplate`,
`countSeparators`, `cortadaPattern`) y los recortes, comodines y
cortadas: **todas las palabras del tablero son completas**
(`kind: 'full'`, `word === entry.word`). El tablero lo construye
el generador **Autodefinido** por intentos, no por plantilla.

1. **Cada palabra tiene una sola pista**, en la casilla justo
   antes de su primera letra, con flecha ▶ (horizontal) o ▼
   (vertical), o en un bloque de foto si es protagonista. Una
   casilla de pista puede tener DOS pistas (una vertical y una
   horizontal), partidas en dos mitades. Una casilla de pista
   nunca es casilla de letra.
2. **La pista nunca revela la respuesta**: ni el nombre en
   español, ni el N.º. La pista es el sprite (si es Pokémon) o
   un texto corto, más un PATRÓN con la mayoría de las letras
   ocultas. **Revelar lo mínimo (2026-12-12, corrección de
   Wilson: la cosa es no regalar la pregunta; lo ideal es solo
   la imagen)**: el patrón revela como mucho lo que permite la
   dificultad: Fácil 2 letras, Medio 1 letra, Difícil 0 letras
   con sprite (solo la imagen) y 1 letra con texto (para que no
   sea imposible). Ejemplos: EEVEE -> `E___E` (Fácil), `E____`
   (Medio), `_____` (Difícil con sprite); CHARIZARD ->
   `C________` (Fácil). Para Pokémon y palabras micro el patrón
   es vacío (`''`): solo se ve la imagen o el texto de la pista,
   sin letras. `validatePuzzle` rechaza cualquier tablero cuya
   pista o patrón revele el nombre.
3. **Todo tramo de letras de largo ≥ 2 es una palabra
   registrada**: no quedan letras sueltas ni palabras sin pista.
   Cada casilla de letra pertenece a una o dos palabras (las que
   se cruzan ahí).
4. **Dos palabras de la misma dirección no comparten casilla de
   pista**, y una casilla de pista nunca es casilla de letra.
5. **Autodefinido (2026-12-12, refactor de Wilson)**: el tablero
   se construye por intentos, sin plantilla fija. Hay presets de
   tamaño (`BOARD_PRESETS`): 11x11 con esquinas 2x2, 11x11 con
   esquinas 3x3, 12x12 con esquinas 3x3 y 13x13 con esquinas 2x2
   (solo Difícil). Cada intento (`buildAutodefinidoAttempt`)
   coloca 3 protagonistas largas en los bordes (2 horizontales y
   1 vertical), después palabras Pokémon y extras de 3-5 letras
   que cruzan con ellas, y por último palabras micro para cerrar
   los huecos que quedan. Se hacen hasta 90 intentos por preset
   y se queda el mejor tablero válido, por puntaje
   `fill * 200 + pokémon * 16 + cruces * 5`. Si ningún intento
   vale, se prueba el siguiente preset. Difícil siempre es
   13x13; Fácil y Medio prueban 11x11 y 12x12 en orden aleatorio.
   El tablero final es rectangular o cuadrado según el preset
   (`Puzzle` tiene `size` y `cols`).
6. **Palabras micro (2026-12-12, refactor de Wilson)**: siglas
   y términos técnicos del mundo Pokémon para los cruces cortos
   (2-5 letras): PS, PP, MT, MO, PC, KO, EV, IV, TM, HM, DT,
   TCG, GTS, ASH, OAK, RED, ELM, GARY, LANCE... Son 148
   entradas construidas en el código (`POKE_EXTRA_SHORT_RAW` en
   `src/lib/words.ts`), no están en `words.json`. Su pista es un
   texto corto escrito a mano ("Puntos de\nSalud", "Máquina\n
   Técnica", "Entrenador\nde Paleta") que no contiene la sigla.
   El 2026-12-12 se corrigieron 3 pistas micro que sí la
   contenían y regalaban la respuesta: EX ("Carta\nPokémon EX"),
   GX ("Carta\nPokémon GX") y GO ("Pokémon\nGO"); ahora son
   "Carta\nPokémon de la era XY", "Carta\nPokémon de Alola" y
   "Pokémon\npara el móvil".
7. **Dificultad por generación y por pista ambigua
   (2026-12-12)**: la dificultad ya NO es el tamaño del tablero,
   es el vocabulario que se usa y lo ambiguas que son las pistas,
   sin llegar a imposibles:
   - **Fácil**: solo Gen 1 (151 Pokémon). Pokémon: siempre el
     sprite. Ataque: tipo + potencia (`ATAQUE\nNORMAL · 40`).
     El patrón revela hasta 2 letras.
   - **Medio**: Gen 1-3 (385 Pokémon). Pokémon: solo el sprite,
     nunca el texto de tipo. Ataque: tipo sin potencia
     (`ATAQUE\nNORMAL`). El patrón revela 1 letra como mucho.
   - **Difícil**: Gen 1-9 (1.024 Pokémon) y tablero 13x13.
     Pokémon: solo el sprite y el patrón sin letras. Ataque:
     solo el tipo abreviado (`ATQ.\nNORMAL`). Las ciudades,
     líderes, objetos y tipos no tienen variantes ambiguas en los
     datos (su texto descriptivo es el mismo en las tres
     dificultades y la ambigüedad ahí la da el patrón):
     variantes ambiguas escritas a mano para esas categorías
     quedan pendientes. Ejemplo de pista ambigua que pidió
     Wilson: "¿cómo se llama el pueblo en el que iniciás?"
     (Pueblo Paleta, según se trabaje con el anime o con el
     juego).
8. **Sin separadoras**: no hay casillas de pista vacías con un
   puntito (se quitaron el 2026-12-12, corrección de Wilson:
   "sin puntitos"). Las casillas que no son letra ni pista son
   celdas nulas oscuras, no separadoras: `validatePuzzle`
   rechaza tableros con tramos de letras sin palabra registrada,
   palabras sin pista, letras inconsistentes con la grilla y
   patrones que revelan el nombre.

### Resultado del generador (medido)

Medido con `scripts/test-generator.ts` (30 partidas por
dificultad, `getWordPoolForDifficulty` + `generatePuzzle`,
2026-12-12, tras el refactor de Wilson). **90/90 partidas
válidas, 0 errores, 0 fugas de nombre, 100% palabras
completas, 4 bloques de foto en todas**:

- **Fácil (pool 1.100, 151 Pokémon Gen 1): 30/30 válidas**,
  llenado mediano **0,75** (0,69-0,80), mediana de **16,5
  palabras** por partida (13-21), **9 Pokémon** (8-11),
  **6,5 micro**, **0 de otras categorías**, **18 casillas de
  cruce**, **4 bloques de foto**. Tamaño final: 11x11 en 22,
  12x12 en 8. Longitudes (total 30 partidas): 2:175, 3:61,
  4:34, 5:64, 6:69, 7:52, 8:6, 9:34, 10:8.
- **Medio (pool 1.334, 385 Pokémon Gen 1-3): 30/30 válidas**,
  llenado mediano **0,78** (0,73-0,83), mediana de **16
  palabras** por partida (12-20), **9,5 Pokémon** (8-12),
  **6,5 micro**, **0 de otras categorías**, **18 casillas de
  cruce**, **4 bloques de foto**. Tamaño final: 11x11 en 16,
  12x12 en 14. Longitudes: 2:160, 3:37, 4:36, 5:75, 6:71,
  7:44, 8:24, 9:22, 10:14.
- **Difícil (pool 1.973, 1.024 Pokémon Gen 1-9): 30/30
  válidas**, llenado mediano **0,71** (0,66-0,75), mediana de
  **24 palabras** por partida (20-29), **12 Pokémon** (10-15),
  **13 micro**, **0 de otras categorías**, **26 casillas de
  cruce**, **4 bloques de foto**. Tamaño final: 13x13 en 30.
  Longitudes: 2:309, 3:58, 4:58, 5:44, 6:47, 7:88, 8:75, 9:19,
  10:4, 11:31, 12:1.

La regresión Starmie sigue OK: ninguna pista ni patrón revela
el nombre (el test lo comprueba en las 90 partidas).

**Nota honesta (2026-12-12, tras el refactor): el Autodefinido
funciona y siempre entrega un tablero válido, pero hay que
decirlo sin vueltas:**

- **El tablero es solo Pokémon + micro.** En 90 partidas
  (1.720 palabras) no entró NI UN ataque, NI UNA ciudad, NI UN
  líder, NI UN objeto, NI UN tipo: mediana 0 en las tres
  dificultades. El vocabulario tiene 3.946 entradas, pero el
  generador solo coloca Pokémon y micro: los extras se prueban
  en la fase 2, pero las micro de la fase 3 y el puntaje (que
  premia Pokémon y llenado) hacen que casi nunca queden. Si el
  tablero tiene que tener ataques y ciudades, hay que tocar el
  generador (ver "Qué queda para después").
- **~40% del tablero son palabras de 2 letras.** Las micro de
  2 letras son 175/503 en Fácil, 160/483 en Medio y 309/734
  en Difícil. Los nombres largos de Pokémon (9-12 letras) son
  minoría: 42/503 en Fácil, 36/483 en Medio y 55/734 en
  Difícil. Las palabras largas entran como protagonistas (3 por
  tablero, con su bloque de foto), no como el grueso del
  tablero.
- **El llenado es ~0,75, no 1,00.** El Autodefinido deja
  casillas oscuras vacías: el tablero ya no se llena al 100%
  como con las plantillas viejas. A cambio, el 100% de las
  palabras son completas (antes ~70% eran cortadas).
- **El comentario del código dice "~85% Pokémon" y no se
  cumple**: medido, los Pokémon son ~55% de las palabras
  (287/503 en Fácil, 287/483 en Medio, 353/734 en Difícil).
  El resto son micro.

Wilson corrigió la dirección el 2026-12-12: NO copiar la
pobreza del original. El estudio REA mostró que el original
usa palabras de **3,55 letras en promedio** y tableros de 7x9,
y eso es pobre, paupérrimo: la mayoría son palabras de
4 letras. Nuestro juego es de Pokémon, con nombres largos
(Charizard, Charmeleon, 7-10 letras), y si hay que hacer el
crucigrama MÁS GRANDE para que entren palabras largas, se hace
más grande. La idea del original (niveles pre-construidos
offline) es buena, pero no su pobreza de letras. El refactor
de Wilson va en esa línea: palabras 100% completas, nombres
largos como protagonistas con su foto grande, y dificultad por
generación y por pista ambigua, no por achicar el tablero.

**Historia breve (lo que se eliminó en el refactor de Wilson,
2026-12-12, commit 37b24693):** antes el tablero se armaba con
15 plantillas fijas (`TEMPLATES`, `fillTemplate`,
`slotsFromTemplate`, `countSeparators`) de 7x7 a 10x10, con
recortes por prefijo, comodines y cortadas ("palabra cortada":
un trozo contiguo de un nombre largo llenaba el hueco y el
resto se revelaba en la pista). Ese sistema llegó a llenar
19-20/20 por plantilla con fill 1,00, pero ~70% de las palabras
eran cortadas y el 12x12 nunca se llenó; el ataque al primer
vertical (14 diseños probados, 0/20 todos) mostró que la
geometría de las plantillas no dejaba crecer más. Wilson lo
reescribió desde cero: sin plantillas, tablero fijo 11x11
(13x13 en Difícil) con constructor Autodefinido, dificultad
por generación, PhotoBlocks y palabras micro. La historia
completa de la investigación (REA, vocabulario, plantillas,
cortadas y las decisiones de Wilson) queda en
`docs/vocabulario-investigacion.md`.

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
generados en el momento con el Autodefinido (porque no tenemos
niveles pre-autorizados), una pista por palabra dentro de la
casilla, mazo pseudoaleatorio y oponente que hoy solo suma puntos
al pasar (el oponente que juega letras queda para después).

## La interfaz, igual pero diferente

La pantalla del juego sigue la disposición de la captura de
referencia que eligió Wilson (Crossword Master adaptado a Pokémon):
barra superior con atrás y ajustes, marcador **Tú vs Oponente**,
cinta **Poké Cruci / Nivel** en flujo normal sobre el tablero
(sin tapar ninguna casilla), tablero estilo escandinavo con las
pistas dentro de las casillas (sprite o texto corto con flecha),
**bloques de foto grandes en las esquinas** con el artwork
oficial del Pokémon protagonista, palabra seleccionada resaltada
en amarillo, letras colocadas en azul, letras provisorias en gris
con borde punteado, mazo de 5 fichas beige arrastrables con el
botón **+**, y barra de acciones **Cambiar / Validar / Pasar /
Palabra / Pista**: **Validar** (verde) y **Pasar** son los dos
botones principales, Cambiar / Palabra / Pista tienen 1 uso por
partida. **No hay lista de preguntas abajo ni panel de palabra
seleccionada**: todo está en la hoja.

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

### Tests

```bash
npm run build
npx tsx scripts/test-validate.ts
npx tsx scripts/test-generator.ts
```

- `scripts/test-validate.ts`: Validar/Pasar con letras provisorias
  (+1 correcta, −1 incorrecta, piso 0, bonus por completar
  palabra, sin bonus para 1 letra), pistas por dificultad con
  `makeClueFor` (Pokémon siempre sprite; ataque Fácil tipo +
  potencia, Medio tipo, Difícil solo tipo), el patrón por
  dificultad (`cluePattern`), que el tablero Autodefinido sea
  válido y completo (palabras 100% completas, 4 bloques de foto,
  3 protagonistas, patrón dentro del límite), que
  `validatePuzzle` detecte tableros inválidos (letra
  inconsistente, palabra sin pista, patrón que revela el nombre)
  y el guardado v12 (round-trip con photoBlocks).
- `scripts/test-generator.ts`: 30 partidas por dificultad con
  `getWordPoolForDifficulty` + `generatePuzzle`, y reporta por
  dificultad partidas válidas, fill ratio, palabras, Pokémon,
  micro, otras categorías, casillas de cruce, tamaño final y
  bloques de foto, más la regresión Starmie (ninguna pista ni
  patrón revela el nombre).

## Estructura

```
src/
  main.tsx            Entrada de React
  App.tsx             Pantalla principal y flujo del juego
  index.css           Estilos (Tailwind)
  lib/
    pokemon.ts        Tipos + catálogo embebido de respaldo
    pokemon-data.ts   Capa de datos de Pokémon (legado; el juego usa words.ts)
    words.ts          CAPA DE DATOS: getWordPool, getWordPoolForDifficulty,
                      DIFFICULTY_MAX_GEN, makeClueFor, getPokemonShortExtras
                      (palabras micro), getOfficialArtworkUrl
    crossword.ts      Generador Autodefinido (código propio): BOARD_PRESETS,
                      generatePuzzle, validatePuzzle, fillRatio, makeClue,
                      cluePattern, PhotoBlock
    game.ts           Puntos, mazo, pistas, autoguardado (v12) e historial
  data/
    gen1.json         Base local Gen 1 (generada con el seed, no a mano)
    words.json        Vocabulario unificado Gen 1-9 (3.946 entradas, con abreviaturas)
  components/
    CrosswordBoard.tsx   Tablero Autodefinido (11x11/12x12/13x13), pistas dentro
                         de las casillas y bloques de foto (grid span 2x2/3x3)
    LetterDeck.tsx       Mazo de 5 fichas beige + botón +
    DifficultySelector.tsx  Selector de dificultad por generaciones
                            (Fácil Gen 1 / Medio Gen 1-3 / Difícil Gen 1-9)
    GenerationSelector.tsx  Legado, sin uso: el selector de generación se
                            eliminó en el refactor (la dificultad elige la generación)
    HistoryPanel.tsx     Historial local de partidas
scripts/
  seed-pokeapi.mjs   Genera src/data/gen1.json desde PokéAPI (una sola vez)
  fetch-gen2-9.mjs  Descarga los CSV oficiales de PokéAPI (una sola vez) y genera gen2-9-pokemon.json + all-moves-es.json
  seed-words.mjs     Genera src/data/words.json (Pokémon + ataques + listas manuales)
  gen1-moves-es.json Ataques Gen 1 en español (fuente del seed de palabras)
  gen2-9-pokemon.json Pokémon Gen 2-9 en español (874, fuente del seed de palabras)
  all-moves-es.json  Ataques 1-920 en español (fuente del seed de palabras)
  test-generator.ts  30 partidas por dificultad: válidas, fill, palabras,
                     Pokémon, micro, cruces, tamaño, bloques de foto
  test-validate.ts   Validar/Pasar, pistas por dificultad, Autodefinido,
                     validatePuzzle y guardado v12
```

## Capa de datos (decisión de arquitectura)

**MVP: JSON local.** El vocabulario unificado es `src/data/words.json`:
3.946 entradas de Gen 1-9 en español (1.025 Pokémon, 938 ataques, 11
ciudades, 8 líderes, 15 objetos, 15 tipos), cada una con su
abreviatura por iniciales (1.973 abreviaturas: 1.460 de 1 letra, 504
de 2 y 9 de 3). Un solo archivo de 1,4 MB; el build lo embebe en el
bundle JS (1,17 MB, 159 KB gzip). Las ciudades, líderes, objetos y
tipos siguen siendo solo Gen 1. Las palabras **micro** (148
siglas y términos, PS, MT, ASH, OAK...) NO están en el JSON: se
construyen en el código (`POKE_EXTRA_SHORT_RAW` en
`src/lib/words.ts`).

**El acceso a datos está aislado detrás de una capa:**
`src/lib/words.ts`, con `getWordPool`, `getWordPoolForDifficulty`
(pool por dificultad: Fácil 1.100 entradas, Medio 1.334,
Difícil 1.973), `DIFFICULTY_MAX_GEN` (1/3/9), `makeClueFor`,
`getPokemonShortExtras` y `getOfficialArtworkUrl`. El juego y la
UI nunca leen el JSON directamente ni llaman a ninguna API: todo
pasa por esa capa.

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
red, el juego funciona igual, solo sin la imagen. El artwork HD de
los bloques de foto sale de la URL oficial de artwork de PokéAPI
(`getOfficialArtworkUrl`).

## Qué queda para después

- **Variedad de categorías en el tablero (medido 2026-12-12)**:
  hoy el Autodefinido solo coloca Pokémon y palabras micro:
  en 90 partidas no entró ni un ataque, ni una ciudad, ni un
  líder, ni un objeto, ni un tipo. El vocabulario los tiene
  (938 ataques, 11 ciudades, 8 líderes, 15 objetos, 15 tipos),
  pero el generador los prueba en la fase 2 y las micro de la
  fase 3 los terminan desplazando. Si el tablero tiene que
  mezclar ataques y ciudades como pedía Wilson, hay que tocar
  `buildAutodefinidoAttempt` (por ejemplo, reservar huecos para
  extras o subir su peso en el puntaje). No está decidido.
- **Variantes ambiguas a mano para ciudades/líderes/objetos/
  tipos**: su texto descriptivo es el mismo en las tres
  dificultades; la ambigüedad ahí hoy la da solo el patrón.
  Queda pendiente escribir variantes por dificultad, como se
  hizo con los ataques.
- **Catálogo pregenerado (lo que hace el original, visto con
  REA)**: el original NO resuelve el problema de llenado con un
  algoritmo: trae 270 niveles prearmados en paquetes UnityFS y
  elige uno del catálogo (ver `notes/crossword-puzzles.md`,
  sección 9, en el repo `re-lab`). Nuestra respuesta es otra:
  generación en vivo con el Autodefinido (90/90 partidas
  válidas). El catálogo pregenerado queda como opción de
  variedad (tableros generados fuera de línea con el solver y
  embarcados como datos, con distribución secuencial o por
  rotación como el original), no como necesidad. No está
  decidido ni implementado.
- Oponente virtual completo, como en el original (hoy solo suma
  2 puntos cuando se pasa el turno).
- Modo contra un amigo (local o en línea).
- Ocultar las respuestas de verificación hasta terminar la partida
  (hoy hay una sección `<details>` con las respuestas debajo del
  tablero).
- Más variedad de pistas (silueta del Pokémon, pista por evolución o rasgos).
- Guardado en la nube con login opcional (hoy el historial es local).

## Licencia y notas legales

Código propio del proyecto, para uso no comercial. Los datos de
Pokémon provienen de PokéAPI (descargados una sola vez con el seed
y guardados en local, sin llamadas en vivo al jugar); los sprites
se cargan desde la URL pública de sprites de PokéAPI. No se
incluyen assets, código ni gráficos del juego original.
