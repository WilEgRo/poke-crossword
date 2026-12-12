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
   dispositivo. La clave de guardado es `poke-crossword:save:v4`:
   las partidas viejas sin provisorias cargan con provisorias vacías.

Las pistas viven **dentro del tablero**, en casillas de pista
justo antes de cada palabra, como en el crucigrama escandinavo:
un sprite del Pokémon o un texto corto con su tipo (por ejemplo
`TIPO BICHO`). La pista **nunca dice el nombre ni el N.º** del
Pokémon: adivinar el nombre es el juego. Cuando una palabra se
completa, ahí sí se muestra su nombre.

**No hay lista de preguntas abajo ni panel de palabra
seleccionada**: todo está en la hoja, como en la captura del
original. La fila 0 del tablero (el techo) es toda casillas de
pista, una por columna, y la columna 0 (el vertical de la
izquierda) es toda casillas de pista, una por fila. Tocá una
casilla de pista para seleccionar su palabra. Las letras ya
colocadas se ven en azul, como en la referencia, y la palabra
seleccionada se resalta en amarillo.

## Reglas escandinavas (código propio, en `src/lib/crossword.ts`)

1. **Cada palabra tiene una sola pista**, en la casilla justo
   antes de su primera letra, con flecha ▶ (horizontal) o ▼
   (vertical).
2. **La pista nunca revela la respuesta**: ni el nombre en inglés
   ni en español, ni el N.º.
3. **Todo tramo de letras de largo ≥ 2 es una palabra
   registrada**: no quedan letras sueltas ni palabras sin pista.
4. **Dos palabras de la misma dirección no comparten casilla de
   pista**, y una casilla de pista nunca es casilla de letra.
5. **Plantillas**: el tablero se genera sobre una plantilla fija
   de casillas de pista (`#`) y de letra (`.`), con la fila 0 y
   la columna 0 todas de pista. La misma plantilla se repite con
   palabras y pistas distintas en cada partida, así ninguna
   partida se parece a otra. Hay 3 plantillas (`Rejilla A/B/C`
   en `TEMPLATES`).
6. **Casillas separadoras**: las `#` de la plantilla que no son
   la pista de ninguna palabra se dibujan azules con un punto,
   sin pista. No son un error, pero se cuentan y el test las
   reporta.

### Resultado honesto del generador de plantillas

Medido con `scripts/test-generator.ts` (20 intentos por
plantilla, backtracking con el hueco de menos candidatos
primero):

- **Rejilla A (9 huecos): 0/20 (0%)**, 28 nodos por intento.
- **Rejilla B (9 huecos): 0/20 (0%)**, 27 nodos por intento.
- **Rejilla C (6 huecos): 0/20 (0%)**, 39 nodos por intento.

28-39 nodos por intento no es falta de intentos: es la prueba
exhaustiva de que no hay nombre que encaje (el presupuesto es
de 20.000 nodos). Cada hueco cruzado queda fijado por 2-3 letras
de palabras ya puestas, y el pool por longitud es chico (10
nombres de 5 letras, 41 de 7, 23 de 9): casi ningún nombre
encaja en el patrón. Con solo 151 nombres de Gen 1, un
crucigrama denso al 100% con una pista por casilla del techo y
de la izquierda no se puede rellenar: el original lo logra
porque su diccionario tiene miles de palabras cortas (de 2 a 4
letras), y acá hay solo 2 nombres de 3 letras y 4 de 4.

Por eso `generatePuzzle` intenta primero las plantillas y, si
ninguna se llena, usa el generador anterior por cruces. En 50
partidas: **50/50 válidas, 0 errores, 0/50 con plantilla**,
llenado mediano **0,56** (p90 0,58, máx 0,60), mediana de
**8 palabras** por partida (máx 10), 0 separadoras. La regresión
Starmie sigue OK: ninguna pista revela el nombre.

El próximo paso, como pidió Wilson, es pensar el algoritmo del
"mejor crucigrama del mundo": lo que más ayudaría es ampliar el
vocabulario (Gen 2-9, tipos, movimientos), porque con un pool
grande los patrones cruzados sí tienen candidatos. Las
plantillas ya están: solo hay que cambiar con qué se rellenan.

El panel inferior muestra **la misma pista que la casilla del
tablero** (una sola fuente de verdad): si la pista es un sprite,
se ve el mismo sprite; si es texto, el mismo texto. No hay una
descripción de Pokédex distinta en el panel que contradiga al
tablero. El botón **Palabra** muestra esa pista en el mensaje
de estado; no hay panel de palabra seleccionada abajo.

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
    pokemon-data.ts   CAPA DE DATOS: getPokemonById, getPokemonByGeneration,
                      searchPokemon (único punto de acceso a datos)
    crossword.ts      Generador de crucigramas (código propio)
    game.ts           Puntos, mazo, pistas, autoguardado e historial
  data/
    gen1.json         Base local Gen 1 (generada con el seed, no a mano)
scripts/
  seed-pokeapi.mjs   Genera src/data/gen1.json desde PokéAPI (una sola vez)
  test-generator.ts  Valida las reglas escandinavas en muchas partidas
  components/
    CrosswordBoard.tsx   Tablero 10x10 estilo escandinavo, pistas dentro de las casillas
    LetterDeck.tsx       Mazo de 5 fichas beige + botón +
    GenerationSelector.tsx  Selector de generación
    HistoryPanel.tsx     Historial local de partidas
```

## Capa de datos (decisión de arquitectura)

**MVP: JSON local.** Para la Gen 1 el JSON local está bien: son 151
Pokémon, unos cientos de KB. No vale la pena una base de datos
todavía.

**El acceso a datos está aislado detrás de una capa:**
`src/lib/pokemon-data.ts`, con funciones como `getPokemonById`,
`getPokemonByGeneration` y `searchPokemon`. El juego y la UI nunca
leen el JSON directamente ni llaman a ninguna API: todo pasa por
esa capa.

**Migración a base de datos, decidida después:** cuando estén las
9 generaciones (más de 1.000 Pokémon), la fuente podrá cambiar a
SQLite, Postgres o IndexedDB. Solo cambiará `pokemon-data.ts`
(y, si la fuente pasa a ser asíncrona, el punto de carga en
`App.newGame`). El generador de crucigramas, las reglas del juego
y la UI no se tocan.

## Cómo funciona la generación de pistas (datos locales, sin llamadas en vivo a PokéAPI)

**El juego no llama a PokéAPI al jugar: cero llamadas en vivo.**
Todos los datos viven en `src/data/gen1.json`, una base local con,
por cada Pokémon de la Gen 1: id, nombre en español e inglés, tipos,
altura, peso, descripción de Pokédex en español, URL del sprite,
generación y evoluciones básicas.

Esa base se genera **una sola vez** con el script:

```bash
node scripts/seed-pokeapi.mjs
```

El script descarga los datos desde PokéAPI (https://pokeapi.co),
una API REST pública y gratuita, y escribe `src/data/gen1.json`.
Respeta su límite (100 peticiones por minuto) con holgura: espera
700 ms entre peticiones (~85/min) y reintenta si falla. Son 2
peticiones por Pokémon (especie + Pokémon) x 151, unos 4 minutos.
El script es solo para regenerar la base, no se corre al jugar.

Si el JSON no existe (por ejemplo, en un clon fresco sin correr el
seed), el juego usa un catálogo embebido de 29 Pokémon de la Gen 1
en `src/lib/pokemon.ts`, con pistas propias basadas en su tipo y
rasgos, así que siempre se puede jugar sin conexión. Los sprites se
cargan de la URL pública de sprites de PokéAPI cuando hay red; sin
red, el juego funciona igual, solo sin la imagen.

## Qué queda para después

- **El algoritmo del "mejor crucigrama del mundo"** (lo próximo
  que pidió Wilson): las plantillas ya existen y se repiten con
  palabras distintas, pero con Gen 1 no se llenan (0/20 en las
  tres). Lo que más ayudaría es ampliar el vocabulario: Gen 2-9,
  tipos, movimientos u otras palabras del mundo Pokémon, para
  que los patrones cruzados tengan candidatos.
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
