# Poke-Crucigrama

Crucigrama por turnos con Pokémon. Fangame no oficial, hecho por fans,
sin fines de lucro, sin publicidad, sin login obligatorio y sin tracking.

> **Disclaimer:** Poke-Crucigrama es un fangame no oficial. No está
> afiliado a Nintendo, Game Freak ni The Pokémon Company, y no tiene
> ninguna relación comercial con ellos. Pokémon y sus personajes son
> marcas registradas de sus respectivos dueños. Este proyecto es solo
> para aprender y jugar, sin lucro y sin publicidad.

## Cómo se juega

1. Elegí una generación (en el MVP solo está habilitada la Gen 1 · Kanto).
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
pista, una por columna, salvo la (0,0), que es el **logo**
(por ahora una Poké Ball dibujada con CSS; después se sube ahí
una torre/imagen). La columna 0 (el vertical de la izquierda)
es pista o letra: las letras de (2,0), (4,0), (6,0) y (8,0) son
palabras verticales de 1 letra con su pista en la casilla de
arriba. Tocá una casilla de pista para seleccionar su palabra.
Las letras ya colocadas se ven en azul, como en la referencia,
y la palabra seleccionada se resalta en amarillo.

**Abreviaturas (regla de Wilson)**: se acepta UNA sola letra
como respuesta (Pikachu -> P, Mewtwo -> M) y abreviaturas por
INICIALES ("Pueblo Paleta" -> PP, "Bici de Carrera" -> BC,
"Máquina Técnica" -> MT). Cada letra del tablero es además una
palabra vertical de 1 letra con su propia pista: por eso al
validar una letra correcta se completa también su palabra de
1 letra y da +1 extra de bonus (el bonus de completar una
palabra es su longitud, y una palabra de 1 letra da 1).

## Reglas escandinavas (código propio, en `src/lib/crossword.ts`)

1. **Cada palabra tiene una sola pista**, en la casilla justo
   antes de su primera letra, con flecha ▶ (horizontal) o ▼
   (vertical). Una casilla de pista puede tener DOS pistas (una
   vertical y una horizontal), partidas en dos mitades: siempre
   que la casilla tenga por debajo otra casilla o por la derecha
   otra casilla, van las dos preguntas.
2. **La pista nunca revela la respuesta**: ni el nombre en
   español, ni el N.º. Para abreviaturas de 1-2 letras no se
   chequea que la pista contenga esas letras como subcadena
   (cualquier texto de 1-2 letras aparece en casi todo).
3. **Todo tramo de letras de largo ≥ 2 es una palabra
   registrada**, y en los tableros de plantilla cada casilla de
   letra pertenece a al menos una palabra (también los huecos
   de 1 letra): no quedan letras sueltas ni palabras sin pista.
4. **Dos palabras de la misma dirección no comparten casilla de
   pista**, y una casilla de pista nunca es casilla de letra.
   La pista del medio corta AMBAS direcciones: no se pone
   letra encima de una pregunta.
5. **Plantillas de bandas**: el tablero es 10x10 y se llena al
   100% (llenado 1,0, cero casillas nulas). El interior se parte
   en BANDAS de 1 fila: cada banda es una o dos palabras
   horizontales largas (9 letras, o 4+4), y cada letra de la
   banda es además una palabra vertical de 1 letra (una
   abreviatura por iniciales) con su pista en la fila de
   arriba. La misma plantilla se repite con palabras y pistas
   distintas en cada partida, así ninguna partida se parece a
   otra. Hay 3 plantillas (`Bandas`, `Bandas partidas` y
   `Bandas mixtas` en `TEMPLATES`).
6. **Casillas separadoras**: las `#` de la plantilla que no son
   la pista de ninguna palabra se dibujan azules con un punto,
   sin pista. En `Bandas` no hay ninguna (salvo el logo, que
   no cuenta); en las partidas quedan 2, donde el corte de una
   banda deja una casilla sin pregunta. Se cuentan y el test
   las reporta.

### Resultado del generador de plantillas (medido)

Medido con `scripts/test-generator.ts` (20 intentos por
plantilla, backtracking con el hueco de menos candidatos
primero, en dos fases: palabras largas primero, abreviaturas
de 1 letra después):

- **Bandas (54 huecos): 20/20 (100%)**, 6 nodos por intento,
  54 palabras, 0 separadoras (salvo el logo), fill 1,00,
  0 pistas duplicadas.
- **Bandas partidas (54 huecos): 20/20 (100%)**, 8 nodos,
  54 palabras, 2 separadoras, fill 1,00, 0 duplicadas.
- **Bandas mixtas (54 huecos): 20/20 (100%)**, 8 nodos,
  54 palabras, 2 separadoras, fill 1,00, 0 duplicadas.

En 50 partidas: **50/50 válidas, 0 errores, 50/50 con
plantilla**, llenado mediano **1,00**, mediana de **54
palabras** por partida. La regresión Starmie sigue OK:
ninguna pista revela el nombre.

Cómo se logró, después de que las plantillas anteriores
(Rejilla A/B/C, todos los huecos de 9 letras) dieran 0/20:
el problema no era solo el vocabulario, eran los huecos.
Con las reglas de Wilson (abreviaturas de 1 letra, pistas
en el medio que parten las bandas), cada letra es además una
palabra vertical de 1 letra, y esas palabras no restringen a
las largas: su letra la fija la palabra que las cruza. Por
eso el tablero denso sí se llena. Las letras Q, U, X, Y no
tienen ninguna entrada en Gen 1 que empiece por ellas, así
que las palabras largas que las contienen se descartan al
generar; las palabras se eligen además entre las más baratas
en "escasez" (I, J, Z, W, O tienen pocas abreviaturas).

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
    words.json        Vocabulario unificado Gen 1 (730 entradas, con abreviaturas)
scripts/
  seed-pokeapi.mjs   Genera src/data/gen1.json desde PokéAPI (una sola vez)
  seed-words.mjs     Genera src/data/words.json (Pokémon + ataques + listas manuales)
  gen1-moves-es.json Ataques Gen 1 en español (fuente del seed de palabras)
  test-generator.ts  Valida las reglas escandinavas en muchas partidas
  test-validate.ts   Valida Validar/Pasar con letras provisorias
  components/
    CrosswordBoard.tsx   Tablero 10x10 estilo escandinavo, pistas dentro de las casillas
    LetterDeck.tsx       Mazo de 5 fichas beige + botón +
    GenerationSelector.tsx  Selector de generación
    HistoryPanel.tsx     Historial local de partidas
```

## Capa de datos (decisión de arquitectura)

**MVP: JSON local.** El vocabulario unificado es `src/data/words.json`:
730 entradas de Gen 1 en español (151 Pokémon, 165 ataques, 11
ciudades, 8 líderes, 15 objetos, 15 tipos), cada una con su
abreviatura por iniciales (365 abreviaturas: 291 de 1 letra y
73 de 2, más 1 de 3). Unos cientos de KB; no vale la pena una
base de datos todavía.

**El acceso a datos está aislado detrás de una capa:**
`src/lib/words.ts`, con `getWordPool`, `makeClueFor` e
`initialAvailability`. El juego y la UI nunca leen el JSON
directamente ni llaman a ninguna API: todo pasa por esa capa.

**Migración a base de datos, decidida después:** cuando estén las
9 generaciones (más de 1.000 Pokémon), la fuente podrá cambiar a
SQLite, Postgres o IndexedDB. Solo cambiará `words.ts`
(y, si la fuente pasa a ser asíncrona, el punto de carga en
`App.newGame`). El generador de crucigramas, las reglas del juego
y la UI no se tocan.

## Cómo funciona la generación de pistas (datos locales, sin llamadas en vivo a PokéAPI)

**El juego no llama a PokéAPI al jugar: cero llamadas en vivo.**
Todos los datos viven en `src/data/words.json`, una base local
generada **una sola vez** con el script:

```bash
node scripts/seed-words.mjs
```

El script lee `src/data/gen1.json` (Pokémon, generado con
`seed-pokeapi.mjs`: 2 peticiones por Pokémon x 151, 700 ms entre
peticiones, unos 4 minutos) y `scripts/gen1-moves-es.json`
(ataques en español, descargados una sola vez de PokéAPI; con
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
  que pidió Wilson): las plantillas de bandas ya se llenan al
  100% con Gen 1 (20/20 en las tres). Lo que sigue es más
  variedad: más plantillas, y ampliar el vocabulario a Gen 2-9
  para que haya más palabras largas y más iniciales (hoy Q, U,
  X, Y no tienen ninguna entrada).
- Generaciones 2 a 9 (el selector ya las lista como "próximamente").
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
