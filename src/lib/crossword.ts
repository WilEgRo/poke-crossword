/**
 * crossword.ts — Generador de crucigramas estilo escandinavo (código propio).
 *
 * Modelo (aprendido del análisis REA del APK original, ver
 * `notes/crossword-puzzles.md`, sección 9):
 * - El original NO genera niveles en el dispositivo: trae niveles
 *   prearmados en catálogos CMCS (`cmcs_level_*.bytes`, bundles
 *   UnityFS por idioma), cada uno con su `levelSize`, sus `cellData`
 *   y su mapa palabra -> pista (`BuildClueWordMap`, `ClueType`).
 * - Cada palabra tiene UNA sola pista (`TryGetClueType`,
 *   `GetClueTypeForWord`), y cada casilla de pista pertenece a
 *   exactamente una palabra por dirección.
 * - Nosotros generamos el nivel en el dispositivo, pero con las
 *   mismas reglas: una pista por palabra, sin solapamientos.
 *
 * Reglas que este generador GARANTIZA (ver `validatePuzzle`):
 * 1. Cada tramo máximo de letras (horizontal o vertical, largo >= 2)
 *    es una palabra registrada. No hay letras huérfanas: en los
 *    tableros de plantilla, cada casilla de letra pertenece a al
 *    menos una palabra (también los huecos de 1 letra).
 * 2. Cada palabra tiene exactamente UNA casilla de pista, justo
 *    antes de su primera letra (a la izquierda si es horizontal,
 *    arriba si es vertical), con su flecha (▶ / ▼). Una casilla
 *    de pista puede tener DOS pistas (una vertical y una
 *    horizontal), que se muestran partidas: siempre que la
 *    casilla tenga por debajo otra casilla o por la derecha otra
 *    casilla, van las dos preguntas.
 * 3. Una casilla de pista nunca es casilla de letra, y nunca la
 *    comparten dos palabras de la misma dirección. La pista del
 *    medio corta AMBAS direcciones: no se pone letra encima de
 *    una pregunta.
 * 4. La pista NUNCA contiene la respuesta: ni el nombre ni el Nº
 *    del Pokémon. La pista es el sprite solo (sin nombre) o un
 *    texto corto (p. ej. "TIPO BICHO"). El nombre solo se revela
 *    cuando la palabra está completa.
 * 5. PLANTILLAS SIN SEPARADORAS (2026-12-12, corrección de
 *    Wilson tras probar el Fácil 7x7: "sin puntitos"): el tablero
 *    se llena al 100%: cada celda es letra o pista, cero casillas
 *    nulas Y cero separadoras (ninguna casilla de pista sin
 *    pista). La fila 0 es TODA casillas de pista SOLO verticales
 *    (▼), salvo la (0,0), que es el LOGO (por ahora un marcador;
 *    después Wilson sube ahí una torre/imagen). La columna 0 es
 *    TODA casillas de pista SOLO horizontales (▶), salvo la
 *    (0,0). NO hay preguntas verticales en la columna 1. Para
 *    que cada (0,c) y cada (r,0) sea una pista de verdad, la fila
 *    1 y la columna 1 son todas letras. Las plantillas tienen
 *    pistas interiores POCAS y dispersas en la columna 6 y la
 *    fila 6 (nunca una fila entera de pistas en el medio: no se
 *    puede cerrar en el medio con un techo de solo preguntas),
 *    huecos en su mayoría LARGOS (5 a 9 letras, para darle
 *    dificultad), MÁXIMO 4 huecos de 1 letra y MÁXIMO 3 de 2 por
 *    tablero, y huecos de 3-4 PERMITIDOS (2026-12-12, opción (a)
 *    de Wilson: se llenan con cortadas, un trozo de 3-4 letras
 *    de un nombre largo). Una palabra puede terminar antes del
 *    borde y la siguiente celda es una pista (p. ej. una palabra
 *    de 9 termina en la columna 9 y la 10 es una pregunta).
 *
 *    TABLERO ADAPTABLE (2026-12-12, corrección de Wilson: no
 *    regirse por un tamaño fijo; y NO copiar la pobreza del
 *    original: el tablero debe CRECER para que quepan palabras
 *    LARGAS, 5-10 letras, como protagonistas): el generador
 *    prueba las plantillas en orden DESCENDENTE por área (la
 *    más grande primero) y usa la primera que se llene; el 7x7
 *    es el piso, no el objetivo. Con huecos de 3-4 permitidos
 *    hay plantillas que llenan en 8x8 (dos), 9x7 (dos), 10x7
 *    (dos), 9x9 (cuatro) y 10x10 (una, cruz asimétrica). El
 *    12x12 sigue sin plantillas. Si ninguna plantilla se llena
 *    en ningún tamaño, se usa el generador por cruces a 10x10
 *    como respaldo.
 *
 *    DIFICULTAD POR PISTAS (2026-12-12, corrección de Wilson:
 *    la dificultad ya NO es el tamaño del tablero, es lo
 *    ambiguas que son las pistas, sin llegar a imposibles):
 *    Fácil revela hasta 2 letras del patrón, Medio 1 letra,
 *    Difícil 0 con sprite (solo la imagen) y 1 con texto (ver
 *    `DIFFICULTY_REVEAL` en `./words`). Los ataques pierden la
 *    potencia en Medio y quedan solo con el tipo en Difícil; los
 *    Pokémon en Medio/Difícil muestran solo el sprite.
 * 6. ABREVIATURAS (regla de Wilson): se acepta UNA sola letra
 *    como respuesta (Pikachu -> P, Mewtwo -> M) y abreviaturas
 *    por INICIALES ("Pueblo Paleta" -> PP, "Bici de Carrera"
 *    -> BC, "Máquina Técnica" -> MT). Las abreviaturas de 1
 *    letra solo valen en huecos de 1 casilla, las de 2 en
 *    huecos de 2. Con Gen 1-9 las 26 letras tienen abreviaturas.
 *
 * DIFICULTAD POR TAMAÑO: ya NO existe (2026-12-12, corrección
 *    de Wilson: la dificultad es lo ambiguas que son las pistas,
 *    no el tamaño). El tamaño lo elige el generador adaptable:
 *    hay plantillas en 7x7 (tres), 8x8 (dos), 9x7 (dos), 10x7
 *    (dos), 9x9 (cuatro) y 10x10 (una); el 12x12 no tiene
 *    plantillas (no se llena bajo estas reglas; ver la nota en
 *    TEMPLATES). Todas con las mismas reglas del punto 5.
 *
 * NOTA HONESTA (2026-12-12, actualizada con huecos de 3-4): con
 *    las reglas viejas (sin huecos de 3-4) ni con el vocabulario
 *    ampliado a las 9 generaciones (1.973 palabras completas de
 *    5-9 letras) las plantillas densas se llenaban (0/20 por
 *    plantilla, mismo solver). Con huecos de 3-4 permitidos
 *    (opción (a) de Wilson) SÍ se llenan tableros grandes: 8x8,
 *    9x7, 10x7, 9x9 y 10x10 (ver TEMPLATES; medido con el solver
 *    real en scripts/test-generator.ts, 20 intentos por
 *    plantilla). El cuello de botella sigue siendo la densidad
 *    de cruces: el 10x10 solo se llena con una cruz asimétrica
 *    (barra vertical + horizontal) y el 12x12 no se llena. Por
 *    eso `generatePuzzle` prueba las plantillas de mayor a menor
 *    área y, si ninguna se llena, cae al generador por cruces
 *    como respaldo (tablero válido, llenado ~0,56-0,57, cero
 *    palabras de 1 letra).
 *
 * PALABRA RECORTADA (2026-12-12, idea de Wilson: "hacer trampa"
 *    en vez de decir "no se puede"): cuando un hueco no se llena
 *    con nombres completos, el solver prueba recortes y comodines
 *    (ver `fillTemplate`): un hueco de largo L también acepta una
 *    palabra de largo L+1 recortada a sus primeras L letras
 *    (CHARIZARD -> CHARIZAR, la última letra queda fuera del
 *    tablero), o una palabra de largo L con su última letra como
 *    casilla comodín "_" (CHARIZAR_, esa letra la fija la palabra
 *    que la cruza y el jugador la deduce por el cruce). Son una
 *    herramienta más, no la única: primero se prueban palabras
 *    completas y hay un tope de recortes por tablero. La pista
 *    muestra el sprite (si es Pokémon) y el patrón, nunca el
 *    nombre completo en texto (corrección de Wilson, ver
 *    `cluePattern`).
 *
 * PALABRA CORTADA (2026-12-12, corrección de Wilson a la
 *    "trampa" anterior): la cortada se usa SOLO si hace falta,
 *    cuando el crucigrama se atasca en un hueco (ej. quedan 3
 *    casillas y en el medio está la letra M de un cruce, y ningún
 *    Pokémon tiene la M en el medio en esa posición). Ahí se busca
 *    una palabra que tenga esa letra en su vocabulario (ej.
 *    CHARMELEON) y se pone en la pista CHA___LEON (con el dibujo),
 *    mientras en el tablero van solo las 3 letras del trozo: RME
 *    (con la M fijada por el cruce). Regla general: cualquier
 *    palabra puede llenar un hueco con un TROZO CONTIGUO de sus
 *    letras (un substring, que puede empezar en cualquier
 *    posición), y el resto se revela en la pista (prefijo +
 *    sufijo alrededor del trozo) con el dibujo. Cuando la palabra
 *    completa encaja, va completa; la cortada es solo cuando hace
 *    falta. La pista NUNCA revela las letras del trozo.
 *
 * Vocabulario: Gen 1-9 en español (`src/data/words.json`, ver
 * `src/lib/words.ts`): 1.025 Pokémon, 938 ataques, ciudades de
 * Kanto, líderes de gimnasio, objetos y tipos (estos últimos
 * siguen siendo solo Gen 1), más sus abreviaturas. 3.946
 * entradas en total.
 */
import {
  DIFFICULTY_REVEAL,
  initialAvailability,
  makeClueFor,
  type Clue,
  type Difficulty,
  type WordEntry,
} from './words'

export type { Clue, Difficulty }
export { DIFFICULTY_REVEAL }

export type Direction = 'across' | 'down'

/** Cómo se colocó la palabra en el tablero (mecánicas de Wilson,
    2026-12-12: "palabra recortada" y "palabra cortada"). */
export type WordKind = 'full' | 'truncated' | 'wildcard' | 'cortada'

/** La pista (tipo en `./words`): sprite sin nombre, o texto corto. */
export interface PlacedWord {
  id: number
  /** La entrada del vocabulario unificado (Pokémon, ataque, ciudad...). */
  entry: WordEntry
  /** Letras tal como van en el tablero. Para un recorte por prefijo
      es el prefijo (CHARIZAR); para un comodín es el nombre
      completo con la letra de la casilla comodín ya resuelta por
      la palabra que la cruza (p. ej. CHARIZARX si el cruce pone
      una X). Para una palabra completa es el nombre entero. */
  word: string
  row: number
  col: number
  direction: Direction
  number: number
  /** La única pista de esta palabra. */
  clue: Clue
  /** Posición de su casilla de pista (una antes del inicio). */
  clueRow: number
  clueCol: number
  /** Mecánica de colocación (ver arriba). */
  kind: WordKind
  /** Patrón que se muestra en la pista (ver `cluePattern`): nunca
      el nombre completo en texto, solo 1-2 letras reveladas. */
  pattern: string
  /** Índice dentro de `word` de la casilla comodín, solo si
      `kind` es 'wildcard'. Su letra la fija la palabra que la
      cruza; esta palabra se completa con sus letras fijas. */
  wildcardIndex?: number
  /** Posición del trozo dentro del nombre completo, solo si
      `kind` es 'cortada': `word` es
      `entry.word.slice(cutStart, cutStart + word.length)`. */
  cutStart?: number
}

/** Patrón que se muestra en la pista de una palabra (corrección
 * de Wilson, 2026-12-12): NUNCA el nombre completo en texto,
 * solo el sprite + un patrón con la mayoría de las letras
 * ocultas y como mucho `maxReveal` reveladas (2026-12-12: revelar
 * lo mínimo, la cosa es no regalar la pregunta; lo ideal es solo
 * la imagen. Fácil: 2, Medio: 1, Difícil: 0 con sprite y 1 con
 * texto; ver `DIFFICULTY_REVEAL` en `./words`).
 * - Palabra completa: primera letra, y la última si es corta
 *   (<= 6 letras) y `maxReveal` lo permite: EEVEE -> E___E
 *   (Fácil), E____ (Medio), _____ (Difícil con sprite).
 * - Recorte por prefijo: las letras colocadas + "…" (la letra
 *   que falta queda fuera del tablero): CHARIZAR…
 * - Comodín: las letras fijas + "_" (esa letra la define el
 *   cruce): CHARIZAR_. El "_" también vale si el recorte es
 *   una casilla que el jugador ya ve en el tablero.
 * Los patrones de recorte y comodín muestran solo letras que ya
 * están en el tablero, así que `maxReveal` no los toca: no
 * regalan nada que el jugador no vea en la cuadrícula.
 * `placed` son las letras en el tablero; para un comodín, la
 * última letra de `placed` es la resuelta por el cruce y se
 * oculta en el patrón (se muestra "_" en su lugar). */
export function cluePattern(placed: string, kind: WordKind, maxReveal = 2): string {
  if (kind === 'truncated') return `${placed}…`
  if (kind === 'wildcard') return `${placed.slice(0, -1)}_`
  if (placed.length <= 1) return '_'
  if (maxReveal <= 0) return '_'.repeat(placed.length)
  if (maxReveal === 1) return placed[0] + '_'.repeat(placed.length - 1)
  // maxReveal >= 2: lo de antes (Fácil).
  // 2 letras: revelar primera y última revelaría la respuesta
  // entera (no hay letra del medio que tapar); se revela solo
  // la primera. Antes devolvía el nombre completo y
  // `validatePuzzle` lo marcaba como que revelaba la respuesta:
  // nunca se vio porque ningún tablero de plantilla se llenaba
  // (los de respaldo no tienen palabras de 2 letras).
  if (placed.length === 2) return placed[0] + '_'
  if (placed.length <= 6) return placed[0] + '_'.repeat(placed.length - 2) + placed[placed.length - 1]
  return placed[0] + '_'.repeat(placed.length - 1)
}

/** Patrón que se muestra en la pista de una palabra CORTADA
 * (corrección de Wilson, 2026-12-12): el prefijo y el sufijo
 * del nombre completo, con el trozo en blanco (nunca revela
 * las letras del trozo). Ej. CHARMELEON con trozo RME en la
 * posición 3: `CHA___LEON`. Si el trozo está en un extremo se
 * revela solo el otro lado (ej. trozo al principio: `___LEON`).
 * El largo del patrón es el del nombre completo. Con
 * `maxReveal` (dificultad, ver `DIFFICULTY_REVEAL`) se revelan
 * como mucho esas letras del prefijo+sufijo, de afuera hacia
 * adentro (primero la primera letra, después la última, después
 * la segunda...): CHA___LEON con maxReveal 2 es `C________N`,
 * con maxReveal 0 es todo blancos. Con el valor por defecto
 * (sin límite) se revela todo el prefijo y el sufijo, como antes. */
export function cortadaPattern(fullWord: string, cutStart: number, length: number, maxReveal = Infinity): string {
  // Se revelan como mucho `maxReveal` letras del prefijo+sufijo,
  // de afuera hacia adentro: primero la primera letra, después la
  // última, después la segunda, después la anteúltima... El trozo
  // nunca se revela (sus posiciones siempre son '_').
  const reveal = new Set<number>()
  let left = 0
  let right = fullWord.length - 1
  let budget = maxReveal
  while (budget > 0 && (left < cutStart || right >= cutStart + length)) {
    if (left < cutStart) {
      reveal.add(left)
      left++
      budget--
      if (budget <= 0) break
    }
    if (right >= cutStart + length) {
      reveal.add(right)
      right--
      budget--
      if (budget <= 0) break
    }
  }
  return fullWord
    .split('')
    .map((ch, i) => (i >= cutStart && i < cutStart + length ? '_' : reveal.has(i) ? ch : '_'))
    .join('')
}

/** Celdas con letra FIJA de una palabra (sin la casilla comodín).
 * Son las que el jugador debe validar para completarla. */
export function fixedWordCells(word: PlacedWord): Array<{ row: number; col: number; letter: string }> {
  return wordCells(word).filter((_, i) => i !== word.wildcardIndex)
}

/** Cantidad de letras fijas de una palabra: lo que vale su bonus
 * al completarla (la casilla comodín no da puntos por sí misma
 * como letra del recorte; solo cuenta cuando se valida la
 * palabra que la cruza). */
export function wordFixedLength(word: PlacedWord): number {
  return fixedWordCells(word).length
}

export type BoardCell =
  | { type: 'letter'; letter: string; wordIds: number[]; number?: number }
  | {
      type: 'clue'
      /** Una pista por dirección (máx. una horizontal y una vertical). */
      clues: Array<{ wordId: number; clue: Clue; direction: Direction }>
      /** Casilla (0,0): el logo, no es una pregunta. */
      logo?: boolean
    }

export interface Puzzle {
  /** Filas del tablero. */
  size: number
  /** Columnas del tablero (en tableros cuadrados es igual a `size`).
   * Los tableros pueden ser RECTANGULARES (corrección de Wilson,
   * 2026-12-12: si hay que hacer el crucigrama más grande para
   * que entren palabras largas, se hace más grande): un tablero
   * ancho (p. ej. 12x7) mantiene el primer vertical en 6 letras
   * (que sí se llena) y las horizontales pasan a ser de 8-11
   * letras. Las partidas guardadas viejas (v8, cuadradas) no
   * traen `cols`: al cargar se usa `cols = size`. */
  cols: number
  /** Rectángulo que ocupa el tablero (letras + pistas). */
  bounds: { minRow: number; maxRow: number; minCol: number; maxCol: number }
  cells: (BoardCell | null)[][]
  words: PlacedWord[]
  /** Nombre de la plantilla usada, si el tablero salió de una. */
  templateName?: string
}

export const GRID_SIZE = 10

/**
 * Una plantilla de tablero: `#` es casilla de pista, `.` es
 * casilla de letra. La fila 0 y la columna 0 son siempre `#`,
 * como en la captura del original: todo el techo y todo el
 * vertical de la izquierda tienen preguntas.
 *
 * Los huecos (tramos de `.` de largo >= 2) son las palabras.
 * Los tramos de largo 1 son letras sueltas en una dirección que
 * pertenecen a una palabra en la otra dirección (cruce).
 */
export interface Template {
  name: string
  rows: string[]
  /** Dificultad a la que pertenece (tamaño del tablero). */
  difficulty: Difficulty
}

/** DIFICULTAD POR PISTAS (2026-12-12, corrección de Wilson: la
 * dificultad ya NO es el tamaño del tablero, es lo ambiguas que
 * son las pistas, sin llegar a imposibles). El tamaño del
 * tablero lo elige el generador adaptable (ver `generatePuzzle`):
 * prueba las plantillas en orden descendente por área (la más
 * grande primero, para que quepan palabras largas) y usa la
 * primera que se llene; si ninguna se llena, cae al generador
 * por cruces. `Difficulty` se define en `./words` (junto con
 * `DIFFICULTY_REVEAL`, cuántas letras revela el patrón). */
export const ADAPTIVE_MIN_SIZE = 7
export const ADAPTIVE_MAX_SIZE = 12

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  facil: 'Fácil · pistas claras',
  medio: 'Medio · pistas ambiguas',
  dificil: 'Difícil · casi solo la imagen',
}

/** Plantillas de un tamaño (dificultad). */
export function templatesFor(difficulty: Difficulty): Template[] {
  return TEMPLATES.filter((t) => t.difficulty === difficulty)
}

export const TEMPLATES: Template[] = [
  // ---- 7x7 SIN SEPARADORAS (2026-12-12, corrección de Wilson:
  // sin puntitos) ----
  // Cada `#` es pista de al menos una palabra (cero separadoras,
  // verificado con `scripts/test-generator.ts`): la fila 1 y la
  // columna 1 son todas letras, así cada (0,c) es la pista del
  // vertical que empieza en (1,c) y cada (r,0) es la pista del
  // horizontal que empieza en (r,1). Las pistas interiores están
  // en la columna 6 y en la fila 6 (abajo/derecha), donde parten
  // los huecos en 5-6 letras más huecos cortos de 1-2 (las
  // abreviaturas de Wilson). Huecos de cada una: 4 de 1, 2 de 2,
  // 4 de 5 y 6 de 6 (16 palabras, fill 1,00). Las tres llenan
  // 5/5 intentos con el solver actual (con cortadas).
  // 8x8 y más grandes: con las reglas viejas (sin huecos de
  // 3-4) NO tenían plantillas sin separadoras: con la fila 1 y
  // la columna 1 todas letras, la columna 1 siempre es un hueco
  // de largo size-1 (7 en 8x8, 8 en 9x9, 9 en 10x10) y ese hueco
  // no se llenaba dentro del presupuesto de nodos (medido: 0/24
  // en 8x8 y 0/24 en 9x9; con presupuesto GRANDE de 120.000
  // nodos TAMPOCO: los árboles se agotan en 11.000-41.000 nodos,
  // o sea que NO EXISTE llenado para esos diseños, prueba, no
  // falta de tiempo). CORRECCIÓN 2026-12-12 (huecos de 3-4
  // permitidos, opción (a) de Wilson): con una BARRA de pistas
  // interiores que parte las filas en 3-4 + 3-4 SÍ se llenan
  // 8x8, 9x7, 10x7 y 9x9 (ver las plantillas de abajo; el 10x10
  // sigue sin llenarse). El generador adaptable prueba las
  // plantillas en orden descendente por área (la más grande
  // primero) y, si ninguna se llena, cae al generador por cruces
  // a 10x10.
  {
    name: 'Fácil A',
    difficulty: 'facil',
    rows: [
      '#######',
      '#......',
      '#.....#',
      '#......',
      '#.....#',
      '#......',
      '#.#.#..',
    ],
  },
  {
    name: 'Fácil B',
    difficulty: 'facil',
    rows: [
      '#######',
      '#......',
      '#.....#',
      '#......',
      '#.....#',
      '#......',
      '#.#..#.',
    ],
  },
  {
    name: 'Fácil C',
    difficulty: 'facil',
    rows: [
      '#######',
      '#......',
      '#......',
      '#.....#',
      '#......',
      '#.....#',
      '#..#.#.',
    ],
  },
  // ---- 8x8, 9x7, 10x7 y 9x9 CON huecos de 3-4 (2026-12-12,
  // opción (a) de Wilson: permitir huecos de 3-4 letras) ----
  // Con huecos de 3-4 llenables por cortadas (un trozo de 3-4
  // letras de un nombre largo) SÍ se llenan tableros más grandes
  // que 7x7. El diseño que funciona es la BARRA: una columna de
  // pistas interiores que parte las filas en 3-4 + 3-4 (8x8) o
  // 4+3 / 4+4 (rectángulos de 7 de alto), con los verticales de
  // 6-7 letras como protagonistas y los 9x9 con una pista extra
  // que parte la última fila. Medido en Python con el solver
  // réplica (presupuesto 10.000 nodos, 2-3 intentos): 8x8 A 2/2,
  // 8x8 B 3/3, 9x7 A 2/2, 9x7 B 3/3, 10x7 A 2/2, 10x7 B 3/3,
  // 9x9 A 3/3. La 8x8 C (barra solo filas 2-4) no se probó en
  // Python: llena 18/20 con el solver real (ver test-generator).
  // NOTA HONESTA: los tableros grandes se llenan, pero ~70% de
  // las palabras son cortadas (trozo de un nombre largo): en
  // 10x10 A, de 10 partidas, los huecos de 9 son 22% completos,
  // 70% cortadas y 8% recortes, y los de 4 son 89% cortadas y
  // 0% completos. Los nombres largos son protagonistas en las
  // PISTAS (sprite + patrón del nombre entero), mientras el
  // tablero guarda sobre todo trozos de 4 letras. Sigue siendo
  // muy distinto de la pobreza del original (media 3,55 letras
  // con diccionario de palabras cortas): acá los trozos vienen
  // de nombres de 7-17 letras y hay 6 huecos de 9 por tablero.
  // El 10x10 se llena con una cruz asimétrica (ver '10x10 A'
  // abajo): con la barra las columnas quedan de 9 y
  // el primer vertical mata el tablero en los diseños simétricos
  // (árboles agotados en 1.300-5.800 nodos; la cruz con hueco
  // crea 6 huecos de 1, más que el tope de 4). Ver
  // docs/vocabulario-investigacion.md y scripts/test-generator.ts
  // (20 intentos por plantilla con el solver real).
  {
    name: '8x8 A',
    difficulty: 'facil',
    rows: [
      '########',
      '#.......',
      '#...#...',
      '#...#...',
      '#...#...',
      '#...#...',
      '#...#...',
      '#.......',
    ],
  },
  {
    name: '8x8 B',
    difficulty: 'facil',
    rows: [
      '########',
      '#.......',
      '#...#...',
      '#...#...',
      '#...#...',
      '#...#...',
      '#.......',
      '#.......',
    ],
  },
  {
    name: '8x8 C',
    difficulty: 'facil',
    rows: [
      '########',
      '#.......',
      '#...#...',
      '#...#...',
      '#...#...',
      '#.......',
      '#.......',
      '#.......',
    ],
  },
  {
    name: '9x7 A',
    difficulty: 'facil',
    rows: [
      '#########',
      '#........',
      '#....#...',
      '#....#...',
      '#....#...',
      '#....#...',
      '#........',
    ],
  },
  {
    name: '9x7 B',
    difficulty: 'facil',
    rows: [
      '#########',
      '#........',
      '#...#....',
      '#...#....',
      '#...#....',
      '#...#....',
      '#........',
    ],
  },
  {
    name: '10x7 A',
    difficulty: 'facil',
    rows: [
      '##########',
      '#.........',
      '#....#....',
      '#....#....',
      '#....#....',
      '#....#....',
      '#.........',
    ],
  },
  {
    name: '10x7 B',
    difficulty: 'facil',
    rows: [
      '##########',
      '#.........',
      '#....#....',
      '#....#....',
      '#....#....',
      '#....#....',
      '#......#..',
    ],
  },
  {
    name: '9x9 A',
    difficulty: 'facil',
    rows: [
      '#########',
      '#........',
      '#....#...',
      '#....#...',
      '#....#...',
      '#....#...',
      '#....#...',
      '#....#...',
      '#..#.....',
    ],
  },
  // ---- 9x9 B/C/D y 10x10 A: de la BÚSQUEDA ALEATORIA ----
  // (2026-12-12): 96 diseños aleatorios alrededor del motivo de
  // la barra (barra, cruz, escalera, doble barra), 1 intento
  // cada uno; 4 llenaron y se confirmaron 5/5 con presupuesto
  // 20.000 nodos (el mismo del solver real). El 10x10 A es el
  // PRIMER 10x10 que se llena: una cruz asimétrica (barra
  // vertical en col 5 + barra horizontal en fila 5 con #s en
  // 3,4,5,7,8; el cruce (5,5) pregunta en horizontal). La fila 5
  // tiene 5 pistas de 9 celdas: no es "solo preguntas" (tiene 4
  // letras), así que no viola la regla del techo en el medio,
  // pero es el precio del 10x10. La escalera (9x9 D) parte el
  // tablero con una sola pista interior por fila.
  {
    name: '9x9 B',
    difficulty: 'facil',
    rows: [
      '#########',
      '#........',
      '#...#....',
      '#...#..#.',
      '#...#....',
      '#...#....',
      '#...#....',
      '#...#....',
      '#....#...',
    ],
  },
  {
    name: '9x9 C',
    difficulty: 'facil',
    rows: [
      '#########',
      '#........',
      '#....#...',
      '#....#...',
      '#....#...',
      '#.##.#...',
      '#....#...',
      '#....#...',
      '#........',
    ],
  },
  {
    name: '9x9 D',
    difficulty: 'facil',
    rows: [
      '#########',
      '#........',
      '#....#...',
      '#....#...',
      '#...#....',
      '#....#...',
      '#.....#..',
      '#.....#..',
      '#...#....',
    ],
  },
  {
    name: '10x10 A',
    difficulty: 'facil',
    rows: [
      '##########',
      '#.........',
      '#....#....',
      '#....#....',
      '#....#....',
      '#..###.##.',
      '#....#....',
      '#....#....',
      '#....#....',
      '#.........',
    ],
  },
  // ---- 12x12: SIN plantillas (ver arriba) ----
  // El 10x10 no se llena ni con huecos de 3-4: con la barra las
  // columnas quedan de 9 y el primer vertical mata el tablero
  // (árboles agotados, no falta de tiempo). La cruz (barra
  // vertical + horizontal con hueco en el cruce) tampoco sirve:
  // crea 6 huecos de 1 letra, más que el tope de 4. El generador
  // adaptable las salta (no hay plantillas de esos tamaños) y usa
  // el respaldo por cruces si ninguna plantilla menor se llena
  // (que hoy no pasa: hay plantillas que llenan en 8x8, 9x7,
  // 10x7 y 9x9).
]

interface Slot {
  row: number
  col: number
  length: number
  direction: Direction
  clueRow: number
  clueCol: number
}

/** Huecos de una plantilla: tramos de `.` de largo >= 1.
 *
 * Un hueco solo existe si tiene casilla de pista justo antes
 * (a la izquierda si es horizontal, arriba si es vertical) y
 * esa casilla está dentro del tablero y es `#`.
 *
 * Los huecos de 1 letra son las abreviaturas de Wilson: una
 * casilla sola cuya respuesta es la inicial (Pikachu -> P,
 * Mewtwo -> M). Su letra la fija la palabra que la cruza, o es
 * libre si no la cruza ninguna.
 */
export function slotsFromTemplate(template: Template): Slot[] {
  // El tablero puede ser RECTANGULAR (W x H): las filas son
  // `rows.length` y las columnas el largo de cada fila. Antes se
  // usaba `rows.length` para las dos dimensiones y las columnas
  // de más se ignoraban en silencio (bug encontrado 2026-12-12
  // al probar rectángulos anchos: un 12x7 se resolvía como 7x7).
  const rows = template.rows.length
  const cols = template.rows[0]?.length ?? rows
  const isClue = (r: number, c: number): boolean =>
    r >= 0 && c >= 0 && r < rows && c < cols && template.rows[r][c] === '#'
  const slots: Slot[] = []
  for (let r = 0; r < rows; r++) {
    let c = 0
    while (c < cols) {
      if (template.rows[r][c] !== '.') {
        c++
        continue
      }
      const start = c
      while (c < cols && template.rows[r][c] === '.') c++
      if (isClue(r, start - 1)) {
        slots.push({ row: r, col: start, length: c - start, direction: 'across', clueRow: r, clueCol: start - 1 })
      }
    }
  }
  for (let c = 0; c < cols; c++) {
    let r = 0
    while (r < rows) {
      if (template.rows[r][c] !== '.') {
        r++
        continue
      }
      const start = r
      while (r < rows && template.rows[r][c] === '.') r++
      if (isClue(start - 1, c)) {
        slots.push({ row: start, col: c, length: r - start, direction: 'down', clueRow: start - 1, clueCol: c })
      }
    }
  }
  return slots
}

function slotCells(slot: Slot): Array<{ row: number; col: number }> {
  const out: Array<{ row: number; col: number }> = []
  for (let i = 0; i < slot.length; i++) {
    out.push({
      row: slot.direction === 'down' ? slot.row + i : slot.row,
      col: slot.direction === 'across' ? slot.col + i : slot.col,
    })
  }
  return out
}

/**
 * Rellena una plantilla con el vocabulario unificado de Gen 1-9
 * por backtracking (el hueco con menos candidatos primero, como
 * en un crucigrama de verdad).
 *
 * Los huecos de 2 letras se llenan con ABREVIATURAS de 2 letras
 * (PP, BC, MT...): no hay palabras completas de 2 letras.
 * Los huecos de 1 letra (abreviaturas) no restringen a los demás:
 * su letra la fija la palabra que los cruza, o es libre.
 *
 * Fase 1: huecos de largo >= 2. Cada uno lleva una entrada
 * distinta, y las letras de los cruces tienen que coincidir.
 * Candidatos por hueco de largo L, en este orden (las completas
 * primero, los recortes después):
 * - COMPLETA: una palabra de largo exacto L.
 * - RECORTE POR PREFIJO ("truncated"): una palabra de largo L+1
 *   de la que se colocan sus primeras L letras (CHARIZARD ->
 *   CHARIZAR). La letra que falta queda fuera del tablero y la
 *   pista muestra el patrón CHARIZAR…
 * - COMODÍN ("wildcard"): una palabra de largo L cuya ÚLTIMA
 *   letra es una casilla comodín "_": esa letra NO la fija esta
 *   palabra, la fija la palabra que la cruza (CHARIZAR_, y si el
 *   cruce pone una X el tablero dice CHARIZARX). La pista
 *   muestra CHARIZAR_ y el jugador deduce esa letra por el
 *   cruce. Dos comodines nunca comparten la misma casilla.
 * - CORTADA ("cortada", corrección de Wilson 2026-12-12): un
 *   TROZO CONTIGUO de largo L de una palabra más larga, que
 *   puede empezar en cualquier posición (CHARMELEON aporta RME,
 *   HAR, ARM...). Solo se prueba cuando el hueco se queda sin
 *   candidatos completos/recortes (los huecos de 3-4 letras son
 *   los que más la necesitan: hay poquísimas palabras completas
 *   de 3-4, pero cientos de trozos de 3-4 de palabras largas).
 *   La pista muestra el prefijo y el sufijo con el trozo en
 *   blanco (CHA___LEON) y nunca revela las letras del trozo.
 * Hay un TOPE de recortes por tablero para los recortes por
 * prefijo y los comodines (por defecto, un tercio de los huecos
 * largos): son una herramienta más, no la única; sin tope el
 * tablero saldría todo de recortes. Las CORTADAS no tienen ese
 * tope (2026-12-12, medido): son la mecánica de Wilson para que
 * el tablero se llene, y los llenados que existen las necesitan
 * en 2/3 o más de los huecos (Fácil B se llena con 6-8 cortadas
 * de 12 huecos largos; con el tope de un tercio no se llena
 * ninguna plantilla). El orden igual las pone últimas: primero
 * completas, después recortes/comodines, y cortadas solo cuando
 * el hueco se queda sin candidatos. Las palabras se eligen
 * entre las más baratas en "escasez": una palabra es cara
 * si tiene letras que pocas abreviaturas pueden responder (I, J,
 * Z, W, O tienen pocas entradas; con Gen 1-9 todas las letras
 * tienen alguna). Una palabra larga solo se descarta por una
 * letra sin abreviatura si esa letra cae en una casilla de un
 * hueco de 1 letra (ahí sí hace falta la abreviatura); en
 * cualquier otro cruce la letra la fija la palabra que cruza,
 * sin abreviatura. Entre las más baratas se elige al azar, así
 * cada partida es distinta.
 *
 * Fase 2: huecos de 1 letra. Para cada casilla, su letra ya
 * está fijada por la palabra que la cruza (o es libre, como
 * las de la columna 0). Se le asigna una abreviatura no usada
 * con esa inicial, empezando por las letras más escasas. Si
 * no queda ninguna entrada libre con esa inicial, se reutiliza
 * una ya usada (la misma pista dos veces, contado en
 * `duplicateClues`); eso casi nunca pasa con la fase 1
 * eligiendo palabras baratas.
 *
 * Devuelve null si la plantilla no se puede llenar. `deadSlot`
 * es el hueco que más veces se quedó sin candidatos (el que
 * mata la plantilla, para el diagnóstico del test).
 */
export interface FillResult {
  puzzle: Puzzle | null
  /** Nodos explorados por el backtracking. */
  nodes: number
  /** Pistas de 1 letra reutilizadas (misma pista dos veces). */
  duplicateClues: number
  /** Recortes por prefijo usados (0 si no se llenó). */
  truncated: number
  /** Comodines usados (0 si no se llenó). */
  wildcard: number
  /** Palabras cortadas (trozo de un nombre más largo) usadas (0 si no se llenó). */
  cortada: number
  /** Hueco que más veces se quedó sin candidatos en la búsqueda. */
  deadSlot?: { length: number; direction: Direction; row: number; col: number }
}

export function fillTemplate(
  template: Template,
  pool: WordEntry[],
  nodeBudget = 20000,
  options?: { maxRecortes?: number; difficulty?: Difficulty },
): FillResult {
  const difficulty = options?.difficulty ?? 'facil'
  const slots = slotsFromTemplate(template)
  const full = pool.filter((e) => !e.isAbbrev)
  const abbrevs = pool.filter((e) => e.isAbbrev && e.word.length === 1)
  const availability = initialAvailability()
  const rows = template.rows.length
  const cols = template.rows[0]?.length ?? rows

  // Cada hueco tiene que tener su casilla de pista dentro del tablero.
  for (const s of slots) {
    if (s.clueRow < 0 || s.clueCol < 0)
      return { puzzle: null, nodes: 0, duplicateClues: 0, truncated: 0, wildcard: 0, cortada: 0 }
  }

  const longSlots = slots.filter((s) => s.length >= 2)
  const shortSlots = slots.filter((s) => s.length === 1)

  const byLength = new Map<number, WordEntry[]>()
  for (const e of full) {
    const list = byLength.get(e.word.length) ?? []
    list.push(e)
    byLength.set(e.word.length, list)
  }
  // Huecos de 2 letras: solo hay abreviaturas de 2 (PP, BC, MT...),
  // ninguna palabra completa de 2 letras.
  const abbrevByLength = new Map<number, WordEntry[]>()
  for (const e of pool.filter((e) => e.isAbbrev)) {
    const list = abbrevByLength.get(e.word.length) ?? []
    list.push(e)
    abbrevByLength.set(e.word.length, list)
  }
  // Casillas que pertenecen a un hueco de 1 letra: solo las letras
  // que caen ahí necesitan una abreviatura que las responda (si
  // no, ese hueco de 1 no se podría llenar). En cualquier otro
  // cruce la letra la fija la palabra que cruza, sin abreviatura.
  const oneLetterCells = new Set<string>()
  for (const s of shortSlots) {
    for (const cell of slotCells(s)) oneLetterCells.add(`${cell.row},${cell.col}`)
  }
  // Tope de recortes por tablero (recortes por prefijo y
  // comodines; las cortadas NO cuentan para este tope, ver
  // arriba). Las completas van primero y las cortadas solo
  // cuando el hueco se queda sin candidatos.
  const maxRecortes = options?.maxRecortes ?? Math.max(2, Math.ceil(longSlots.length / 3))

  /** Un candidato para un hueco: la entrada, cómo se coloca y
      las letras que van al tablero. `placed` es lo que se escribe
      en el tablero (prefijo si es recorte; nombre completo si es
      comodín, con la última letra provisional hasta que el cruce
      la resuelva; trozo contiguo si es cortada, con `cutStart`
      = su posición dentro del nombre completo). */
  interface Candidate {
    entry: WordEntry
    kind: WordKind
    placed: string
    wildcardIndex?: number
    cutStart?: number
  }
  const fixedLettersOf = (c: Candidate): string =>
    c.wildcardIndex === undefined ? c.placed : c.placed.slice(0, c.wildcardIndex)
  const usable = (c: Candidate, slot: (typeof longSlots)[number]): boolean =>
    slotCells(slot).every((cell, i) => {
      if (i === c.wildcardIndex) return true // la letra la fija el cruce
      return !oneLetterCells.has(`${cell.row},${cell.col}`) || (availability.get(c.placed[i]) ?? 0) > 0
    })
  const scarcityCost = (c: Candidate): number =>
    [...fixedLettersOf(c)].reduce((acc, ch) => acc + 1 / (availability.get(ch) ?? 0.01), 0)

  // Candidatos por largo de hueco, pre-ordenados UNA sola vez
  // (completas primero, luego recortes; dentro de cada grupo por
  // escasez). Antes se reordenaban en cada nodo del backtracking
  // y con recortes el espacio es mucho mayor: eso hacía cada
  // intento 10-50 veces más lento. Filtrar por patrón y por uso
  // es lo único que se hace por nodo.
  //
  // ÍNDICE por (posición, letra) (2026-12-12, con las cortadas):
  // con cortadas el árbol es mucho más grande y cada nodo evalúa
  // todos los huecos sin asignar; escanear la lista entera por
  // hueco y por nodo hacía cada intento de Clásica 80 s. Con el
  // índice, un hueco con letras fijadas por los cruces solo
  // escanea el balde de su letra fijada más rara (que contiene
  // TODOS los candidatos que pueden encajar ahí). Sin letras
  // fijadas se escanea la lista desde el principio y el bucle
  // corta enseguida al llegar a los 6+6.
  interface CandidateData {
    list: Candidate[]
    index: Map<string, Candidate[]>
  }
  const candidatesByLength = new Map<number, CandidateData>()
  const allCandidatesForLength = (L: number): CandidateData => {
    const cached = candidatesByLength.get(L)
    if (cached) return cached
    const list: Candidate[] = []
    for (const e of byLength.get(L) ?? []) list.push({ entry: e, kind: 'full', placed: e.word })
    for (const e of byLength.get(L + 1) ?? []) list.push({ entry: e, kind: 'truncated', placed: e.word.slice(0, L) })
    for (const e of byLength.get(L) ?? []) list.push({ entry: e, kind: 'wildcard', placed: e.word, wildcardIndex: L - 1 })
    const rank = (k: WordKind): number => (k === 'full' ? 0 : k === 'truncated' ? 1 : 2)
    list.sort((a, b) => rank(a.kind) - rank(b.kind) || scarcityCost(a) - scarcityCost(b))
    const index = new Map<string, Candidate[]>()
    for (const c of list) {
      for (let pos = 0; pos < L; pos++) {
        const key = `${pos}:${c.placed[pos]}`
        const bucket = index.get(key) ?? []
        bucket.push(c)
        index.set(key, bucket)
      }
    }
    const data: CandidateData = { list, index }
    candidatesByLength.set(L, data)
    return data
  }
  // CORTADAS: trozos contiguos de largo L de palabras más largas
  // (hasta L+8: CHARMELEON de 10 aporta RME de 3, con un gap de 7;
  // más allá el trozo es tan chico frente a la palabra que la
  // pista revela casi todo y no vale la pena). Lista APARTE de la
  // de arriba: son miles por largo y solo se consultan cuando el
  // hueco se queda sin candidatos completos/recortes (ver
  // `candidatesFor`); si estuvieran en la lista principal, cada
  // nodo del backtracking escanearía miles de trozos sin necesidad.
  // Se desduplica por trozo (el mismo trozo sale de muchas
  // palabras): se queda la primera en orden de escasez, que es
  // la misma para el mismo trozo. Se acota a las 4.000 más baratas
  // por largo: escanear listas más grandes en cada nodo hacía
  // cada intento de plantilla 10 veces más lento sin mejorar el
  // tablero (las baratas son las que encajan).
  //
  // ÍNDICE por (posición, letra): para no escanear toda la lista
  // en cada nodo, cada trozo se indexa por cada una de sus letras
  // (`${pos}:${letra}`); cuando el hueco ya tiene letras fijadas
  // por los cruces, solo se escanea el balde de la letra fijada
  // más rara (el más chico), que contiene TODOS los trozos que
  // pueden encajar ahí. Los baldes conservan el orden de escasez.
  interface CortadaData {
    list: Candidate[]
    index: Map<string, Candidate[]>
  }
  const cortadaByLength = new Map<number, CortadaData>()
  const cortadaDataForLength = (L: number): CortadaData => {
    const cached = cortadaByLength.get(L)
    if (cached) return cached
    const list: Candidate[] = []
    const seen = new Set<string>()
    for (let N = L + 1; N <= L + 8; N++) {
      for (const e of byLength.get(N) ?? []) {
        for (let s = 0; s + L <= N; s++) {
          const placed = e.word.slice(s, s + L)
          if (seen.has(placed)) continue
          seen.add(placed)
          list.push({ entry: e, kind: 'cortada', placed, cutStart: s })
        }
      }
    }
    list.sort((a, b) => scarcityCost(a) - scarcityCost(b))
    const capped = list.slice(0, 4000)
    const index = new Map<string, Candidate[]>()
    for (const c of capped) {
      for (let pos = 0; pos < L; pos++) {
        const key = `${pos}:${c.placed[pos]}`
        const bucket = index.get(key) ?? []
        bucket.push(c)
        index.set(key, bucket)
      }
    }
    const data: CortadaData = { list: capped, index }
    cortadaByLength.set(L, data)
    return data
  }

  const cellToSlots = new Map<string, number[]>()
  longSlots.forEach((s, i) => {
    for (const cell of slotCells(s)) {
      const key = `${cell.row},${cell.col}`
      const list = cellToSlots.get(key) ?? []
      list.push(i)
      cellToSlots.set(key, list)
    }
  })
  const assigned: Array<Candidate | null> = longSlots.map(() => null)
  const usedWords = new Set<string>()
  const usedPlaced = new Set<string>()
  const usedSources = new Set<string>()
  // Casillas comodín ya reclamadas por un comodín (dos comodines
  // nunca comparten la misma casilla: si no, esa letra quedaría
  // sin nadie que la fije).
  const wildcardCells = new Set<string>()
  let recortesUsed = 0
  let nodes = 0
  const deadCounts = new Map<number, number>()

  const candidatesFor = (i: number, allowRecortes: boolean): Candidate[] => {
    const slot = longSlots[i]
    if (slot.length === 2) {
      return (abbrevByLength.get(2) ?? [])
        .filter((e) => !usedWords.has(e.word))
        .map((e) => ({ entry: e, kind: 'full' as WordKind, placed: e.word }))
    }
    // Patrón de letras ya fijadas por los cruces asignados. Una
    // casilla comodín de otro comodín NO fija letra (es libre).
    const pattern: Array<string | null> = slotCells(slot).map((cell) => {
      for (const j of cellToSlots.get(`${cell.row},${cell.col}`) ?? []) {
        if (j === i || !assigned[j]) continue
        const other = longSlots[j]
        const idx = other.direction === 'across' ? cell.col - other.col : cell.row - other.row
        if (idx === assigned[j]!.wildcardIndex) return null
        return assigned[j]!.placed[idx]
      }
      return null
    })
    const out: Candidate[] = []
    const fits = (c: Candidate): boolean =>
      !usedWords.has(c.entry.word) &&
      !usedPlaced.has(c.placed) &&
      usable(c, slot) &&
      pattern.every((ch, k) => ch === null || c.placed[k] === ch) &&
      (c.wildcardIndex === undefined ||
        !wildcardCells.has(`${slotCells(slot)[c.wildcardIndex].row},${slotCells(slot)[c.wildcardIndex].col}`))
    // Si el hueco ya tiene letras fijadas por los cruces, solo se
    // escanea el balde del índice de su letra fijada más rara
    // (ver `allCandidatesForLength`): todo candidato que encaje
    // tiene que estar ahí. Sin letras fijadas se escanea la lista
    // desde el principio.
    const data = allCandidatesForLength(slot.length)
    let mainPool: Candidate[] = data.list
    let rarestMain: { pos: number; letter: string } | null = null
    let rarestMainSize = Infinity
    for (let pos = 0; pos < pattern.length; pos++) {
      const ch = pattern[pos]
      if (ch === null) continue
      const bucket = data.index.get(`${pos}:${ch}`)
      const size = bucket?.length ?? 0
      if (size < rarestMainSize) {
        rarestMainSize = size
        rarestMain = { pos, letter: ch }
      }
    }
    if (rarestMain) mainPool = data.index.get(`${rarestMain.pos}:${rarestMain.letter}`) ?? []
    // Se toman los 6 más baratos completos y los 6 más baratos
    // recortes (la lista ya viene ordenada, así que se corta
    // temprano). Para el MRV basta el conteo acotado a 12: si un
    // hueco tiene más de 12 candidatos no es el mínimo, salvo
    // que todos tengan más de 12, y ahí da igual cuál se elija.
    let fullTaken = 0
    let recTaken = 0
    for (const c of mainPool) {
      if (c.kind === 'full') {
        if (fullTaken >= 6) continue
      } else if (!allowRecortes || recTaken >= 6) {
        continue
      }
      if (!fits(c)) continue
      out.push(c)
      if (c.kind === 'full') fullTaken++
      else recTaken++
      if (fullTaken >= 6 && recTaken >= 6) break
    }
    // CORTADAS (solo si hacen falta): si el hueco se quedó con
    // menos de 6 recortes, se completa la lista con trozos de
    // palabras más largas (los más baratos en escasez). Así los
    // huecos de 3-4 letras, que casi no tienen palabras completas
    // (2 de 3, 25 de 4 en Gen 1-9), consiguen candidatos de los
    // cientos de trozos de palabras largas. Las cortadas NO
    // cuentan para el tope de recortes (ver arriba): el tope es
    // solo para recortes por prefijo y comodines.
    if (recTaken < 6) {
      // Para no escanear miles de trozos por nodo, si el hueco ya
      // tiene letras fijadas por los cruces se usa el balde del
      // índice de la letra fijada más rara (ver arriba): solo esos
      // trozos pueden encajar. Sin letras fijadas se escanea la
      // lista desde el principio (los primeros 6 que encajan
      // cortan el bucle enseguida).
      const data = cortadaDataForLength(slot.length)
      let pool: Candidate[] = data.list
      let rarest: { pos: number; letter: string } | null = null
      let rarestSize = Infinity
      for (let pos = 0; pos < pattern.length; pos++) {
        const ch = pattern[pos]
        if (ch === null) continue
        const bucket = data.index.get(`${pos}:${ch}`)
        const size = bucket?.length ?? 0
        if (size < rarestSize) {
          rarestSize = size
          rarest = { pos, letter: ch }
        }
      }
      if (rarest) pool = data.index.get(`${rarest.pos}:${rarest.letter}`) ?? []
      for (const c of pool) {
        if (recTaken >= 6) break
        if (!fits(c)) continue
        out.push(c)
        recTaken++
      }
    }
    return out
  }

  const solve = (): boolean => {
    nodes++
    if (nodes > nodeBudget) return false
    if (assigned.every((a) => a !== null)) return true
    const allowRecortes = recortesUsed < maxRecortes
    let best = -1
    let bestCandidates: Candidate[] = []
    for (let i = 0; i < longSlots.length; i++) {
      if (assigned[i]) continue
      const cands = candidatesFor(i, allowRecortes)
      if (cands.length === 0) {
        deadCounts.set(i, (deadCounts.get(i) ?? 0) + 1)
        return false
      }
      if (best === -1 || cands.length < bestCandidates.length) {
        best = i
        bestCandidates = cands
        if (cands.length === 1) break
      }
    }
    // Completas primero, recortes después; dentro de cada grupo,
    // entre las más baratas en escasez, al azar (variedad). La
    // lista ya viene ordenada por `candidatesFor`, acá solo se
    // baraja dentro de cada grupo.
    const shuffled = <T>(arr: T[]): T[] => {
      const a = [...arr]
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[a[i], a[j]] = [a[j], a[i]]
      }
      return a
    }
    const ordered = [
      ...shuffled(bestCandidates.filter((c) => c.kind === 'full')),
      ...shuffled(bestCandidates.filter((c) => c.kind !== 'full')),
    ]
    for (const e of ordered) {
      assigned[best] = e
      usedWords.add(e.entry.word)
      usedPlaced.add(e.placed)
      usedSources.add(e.entry.sourceId ?? e.entry.id)
      let wildcardKey: string | null = null
      if (e.wildcardIndex !== undefined) {
        const cell = slotCells(longSlots[best])[e.wildcardIndex]
        wildcardKey = `${cell.row},${cell.col}`
        wildcardCells.add(wildcardKey)
      }
      // El tope de recortes cuenta solo recortes por prefijo y
      // comodines; las cortadas no cuentan (ver arriba).
      if (e.kind === 'truncated' || e.kind === 'wildcard') recortesUsed++
      if (solve()) return true
      assigned[best] = null
      usedWords.delete(e.entry.word)
      usedPlaced.delete(e.placed)
      usedSources.delete(e.entry.sourceId ?? e.entry.id)
      if (wildcardKey) wildcardCells.delete(wildcardKey)
      if (e.kind === 'truncated' || e.kind === 'wildcard') recortesUsed--
      if (nodes > nodeBudget) return false
    }
    return false
  }

  if (!solve() || nodes > nodeBudget) {
    let deadSlot: FillResult['deadSlot']
    let maxDead = 0
    for (const [i, n] of deadCounts) {
      if (n > maxDead) {
        maxDead = n
        const s = longSlots[i]
        deadSlot = { length: s.length, direction: s.direction, row: s.row, col: s.col }
      }
    }
    return { puzzle: null, nodes, duplicateClues: 0, truncated: 0, wildcard: 0, cortada: 0, deadSlot }
  }

  // Fase 2: huecos de 1 letra (abreviaturas).
  const grid: (BoardCell | null)[][] = Array.from({ length: rows }, () =>
    Array<BoardCell | null>(cols).fill(null),
  )
  const words: PlacedWord[] = longSlots.map((slot, i) => {
    const cand = assigned[i]!
    const clue = makeClueFor(cand.entry, i, difficulty)
    // Cuántas letras revela el patrón: según la dificultad y si
    // la pista tiene sprite o es texto (ver DIFFICULTY_REVEAL).
    const maxReveal = DIFFICULTY_REVEAL[difficulty][clue.kind === 'sprite' ? 'sprite' : 'text']
    // La pista de una cortada muestra el prefijo y el sufijo con
    // el trozo en blanco (CHA___LEON) y nunca revela el trozo.
    clue.pattern =
      cand.kind === 'cortada'
        ? cortadaPattern(cand.entry.word, cand.cutStart ?? 0, cand.placed.length, maxReveal)
        : cluePattern(cand.placed, cand.kind, maxReveal)
    return {
      id: i,
      entry: cand.entry,
      // Para un comodín, `word` es provisional: su última letra
      // es la del nombre y se resuelve abajo con la del cruce.
      // Para una cortada, `word` es el trozo que va en el tablero.
      word: cand.placed,
      row: slot.row,
      col: slot.col,
      direction: slot.direction,
      number: 0,
      clue,
      clueRow: slot.clueRow,
      clueCol: slot.clueCol,
      kind: cand.kind,
      pattern: clue.pattern,
      ...(cand.wildcardIndex !== undefined ? { wildcardIndex: cand.wildcardIndex } : {}),
      ...(cand.cutStart !== undefined ? { cutStart: cand.cutStart } : {}),
    }
  })
  // Se escriben solo las letras FIJAS. La casilla comodín NO se
  // escribe acá: su letra la pone la palabra que la cruza
  // (larga, en este bucle, o de 1 letra, en la fase 2).
  for (const w of words) {
    for (const [idx, cell] of wordCells(w).entries()) {
      if (idx === w.wildcardIndex) continue
      const existing = grid[cell.row]?.[cell.col]
      if (existing && existing.type === 'letter') {
        if (!existing.wordIds.includes(w.id)) existing.wordIds.push(w.id)
      } else {
        grid[cell.row][cell.col] = { type: 'letter', letter: cell.letter, wordIds: [w.id] }
      }
    }
  }
  // Resuelve la letra de cada comodín con la que ya puso el
  // cruce en la cuadrícula (y registra la palabra en esa
  // casilla). Devuelve true si quedó algún comodín sin resolver
  // (su cruce es un hueco de 1 letra: se resuelve después de
  // la fase 2).
  const resolveWildcards = (): boolean => {
    let pending = false
    for (const w of words) {
      if (w.kind !== 'wildcard' || w.wildcardIndex === undefined) continue
      const cell = wordCells(w)[w.wildcardIndex]
      const existing = grid[cell.row]?.[cell.col]
      if (existing && existing.type === 'letter') {
        w.word = w.word.slice(0, w.wildcardIndex) + existing.letter + w.word.slice(w.wildcardIndex + 1)
        if (!existing.wordIds.includes(w.id)) existing.wordIds.push(w.id)
      } else {
        pending = true
      }
    }
    return pending
  }
  resolveWildcards()

  // Abreviaturas libres por inicial (las de fuentes ya usadas, fuera).
  const abbrevByInitial = new Map<string, WordEntry[]>()
  for (const e of abbrevs) {
    if (usedSources.has(e.sourceId ?? '')) continue
    const list = abbrevByInitial.get(e.word) ?? []
    list.push(e)
    abbrevByInitial.set(e.word, list)
  }
  let duplicateClues = 0
  const shortCells: Array<{ slot: (typeof shortSlots)[number]; letter: string }> = shortSlots.map((slot) => {
    const cell = slotCells(slot)[0]
    const letter = grid[cell.row]?.[cell.col]?.type === 'letter' ? (grid[cell.row][cell.col] as Extract<BoardCell, { type: 'letter' }>).letter : null
    return { slot, letter: letter ?? '' }
  })
  // Letras escasas primero (las que tienen menos abreviaturas).
  shortCells.sort((a, b) => (availability.get(a.letter) ?? 99) - (availability.get(b.letter) ?? 99))
  shortCells.forEach(({ slot, letter }, k) => {
    let entry: WordEntry | undefined
    let chosenLetter = letter
    if (!chosenLetter) {
      // Hueco libre (columna 0): cualquier inicial con abreviaturas.
      const keys = [...abbrevByInitial.keys()].filter((key) => (abbrevByInitial.get(key) ?? []).length > 0)
      if (keys.length === 0) return
      chosenLetter = keys[Math.floor(Math.random() * keys.length)]
    }
    const list = abbrevByInitial.get(chosenLetter) ?? []
    entry = list.pop()
    if (!entry) {
      // Último recurso: reutilizar una abreviatura de esa inicial
      // (la misma pista dos veces). Casi nunca pasa.
      entry = abbrevs.find((e) => e.word === chosenLetter)
      duplicateClues++
      if (!entry) return
    } else {
      usedSources.add(entry.sourceId ?? entry.id)
    }
    const id = words.length
    const clue = makeClueFor(entry, id, difficulty)
    clue.pattern = cluePattern(chosenLetter, 'full', DIFFICULTY_REVEAL[difficulty].text)
    const placed: PlacedWord = {
      id,
      entry,
      word: chosenLetter,
      row: slot.row,
      col: slot.col,
      direction: slot.direction,
      number: 0,
      clue,
      clueRow: slot.clueRow,
      clueCol: slot.clueCol,
      kind: 'full',
      pattern: clue.pattern,
    }
    words.push(placed)
    const cell = grid[slot.row]?.[slot.col]
    if (cell && cell.type === 'letter') {
      if (!cell.wordIds.includes(id)) cell.wordIds.push(id)
    } else {
      grid[slot.row][slot.col] = { type: 'letter', letter: chosenLetter, wordIds: [id] }
    }
    void k
  })
  // Los comodines cuyo cruce es un hueco de 1 letra se resuelven
  // ahora que la fase 2 ya escribió esas letras.
  resolveWildcards()

  // Casillas de pista: una por palabra, y la casilla (0,0) es el logo.
  for (const w of words) {
    const existing = grid[w.clueRow]?.[w.clueCol]
    if (existing && existing.type === 'clue') {
      if (!existing.clues.some((x) => x.wordId === w.id)) {
        existing.clues.push({ wordId: w.id, clue: w.clue, direction: w.direction })
      }
    } else {
      grid[w.clueRow][w.clueCol] = {
        type: 'clue',
        clues: [{ wordId: w.id, clue: w.clue, direction: w.direction }],
      }
    }
  }
  // El resto de `#` de la plantilla son separadoras azules sin pista
  // (en las plantillas de bandas no debería haber ninguna).
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (template.rows[r][c] === '#' && !grid[r][c]) {
        grid[r][c] = { type: 'clue', clues: [] }
      }
    }
  }
  // La casilla (0,0) es el logo, no una pregunta.
  grid[0][0] = { type: 'clue', clues: [], logo: true }
  const starts = [...words].sort((a, b) => a.row - b.row || a.col - b.col)
  starts.forEach((w, i) => {
    w.number = i + 1
  })
  const puzzle: Puzzle = {
    size: rows,
    cols,
    bounds: { minRow: 0, maxRow: rows - 1, minCol: 0, maxCol: cols - 1 },
    cells: grid,
    words,
    templateName: template.name,
  }
  return {
    puzzle,
    nodes,
    duplicateClues,
    truncated: words.filter((w) => w.kind === 'truncated').length,
    wildcard: words.filter((w) => w.kind === 'wildcard').length,
    cortada: words.filter((w) => w.kind === 'cortada').length,
  }
}

/** Casillas de pista sin ninguna pista (separadoras azules). La
    casilla (0,0) es el logo, no cuenta como separadora. En las
    plantillas nuevas no debería haber ninguna: cada `#` es la
    pista de al menos una palabra (la que empieza justo después).
    Son celdas azules llenas, no huecos vacíos. */
export function countSeparators(puzzle: Puzzle): number {
  let n = 0
  for (const row of puzzle.cells) {
    for (const cell of row) {
      if (cell && cell.type === 'clue' && cell.clues.length === 0 && !cell.logo) n++
    }
  }
  return n
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function emptyGrid(size: number): (BoardCell | null)[][] {
  return Array.from({ length: size }, () => Array<BoardCell | null>(size).fill(null))
}

/** Pista de una palabra (delegado a `./words`): sprite sin nombre o texto corto. */
export function makeClue(entry: WordEntry, index: number): Clue {
  return makeClueFor(entry, index)
}

function isLetterCell(cell: BoardCell | null | undefined): cell is Extract<BoardCell, { type: 'letter' }> {
  return !!cell && cell.type === 'letter'
}

/** ¿Se puede colocar `word` en (row, col) con `direction` sin chocar? */
function canPlace(
  grid: (BoardCell | null)[][],
  word: string,
  row: number,
  col: number,
  direction: Direction,
  clueTaken: Map<string, Set<Direction>>,
): { crossings: number } | null {
  const size = grid.length
  const dr = direction === 'down' ? 1 : 0
  const dc = direction === 'across' ? 1 : 0
  const endRow = row + dr * (word.length - 1)
  const endCol = col + dc * (word.length - 1)
  if (row < 0 || col < 0 || endRow >= size || endCol >= size) return null

  // La casilla de pista debe existir dentro del tablero y no ser letra.
  // También se reserva: dos palabras de la misma dirección no pueden
  // compartir casilla de pista (regla 3).
  const clueRow = row - dr
  const clueCol = col - dc
  if (clueRow < 0 || clueCol < 0) return null
  if (isLetterCell(grid[clueRow]?.[clueCol])) return null
  const taken = clueTaken.get(`${clueRow},${clueCol}`)
  if (taken?.has(direction)) return null

  // La celda anterior y la posterior al tramo no pueden ser letras
  // (si no, el tramo no sería máximo: se pegaría a otra palabra).
  const beforeRow = row - dr
  const beforeCol = col - dc
  // (before es la casilla de pista: ya se verificó que no es letra)
  void beforeRow
  void beforeCol
  const afterRow = endRow + dr
  const afterCol = endCol + dc
  if (afterRow < size && afterCol < size && isLetterCell(grid[afterRow]?.[afterCol])) return null

  let crossings = 0
  for (let i = 0; i < word.length; i++) {
    const r = row + dr * i
    const c = col + dc * i
    const cell = grid[r]?.[c]
    if (cell) {
      if (!isLetterCell(cell) || cell.letter !== word[i]) return null
      crossings++
      continue
    }
    // Sin letras pegadas en paralelo: si no, se formaría un tramo
    // vertical/horizontal no registrado (regla 1).
    const side1Row = r + (direction === 'across' ? -1 : 0)
    const side1Col = c + (direction === 'across' ? 0 : -1)
    const side2Row = r + (direction === 'across' ? 1 : 0)
    const side2Col = c + (direction === 'across' ? 0 : 1)
    if (isLetterCell(grid[side1Row]?.[side1Col])) return null
    if (isLetterCell(grid[side2Row]?.[side2Col])) return null
  }
  return { crossings }
}

function placeWord(
  grid: (BoardCell | null)[][],
  word: string,
  row: number,
  col: number,
  direction: Direction,
  wordId: number,
): void {
  const dr = direction === 'down' ? 1 : 0
  const dc = direction === 'across' ? 1 : 0
  for (let i = 0; i < word.length; i++) {
    const r = row + dr * i
    const c = col + dc * i
    const existing = grid[r]?.[c]
    if (isLetterCell(existing)) {
      if (!existing.wordIds.includes(wordId)) existing.wordIds.push(wordId)
    } else {
      grid[r][c] = { type: 'letter', letter: word[i], wordIds: [wordId] }
    }
  }
}

interface Draft {
  grid: (BoardCell | null)[][]
  words: PlacedWord[]
  clueTaken: Map<string, Set<Direction>>
}

function tryPlace(
  draft: Draft,
  entry: WordEntry,
  row: number,
  col: number,
  direction: Direction,
  difficulty: Difficulty = 'facil',
): PlacedWord | null {
  const word = entry.word
  const ok = canPlace(draft.grid, word, row, col, direction, draft.clueTaken)
  if (!ok) return null
  const id = draft.words.length
  placeWord(draft.grid, word, row, col, direction, id)
  const dr = direction === 'down' ? 1 : 0
  const dc = direction === 'across' ? 1 : 0
  const clueRow = row - dr
  const clueCol = col - dc
  const key = `${clueRow},${clueCol}`
  const set = draft.clueTaken.get(key) ?? new Set<Direction>()
  set.add(direction)
  draft.clueTaken.set(key, set)
  const clue = makeClueFor(entry, id, difficulty)
  const maxReveal = DIFFICULTY_REVEAL[difficulty][clue.kind === 'sprite' ? 'sprite' : 'text']
  const placed: PlacedWord = {
    id,
    entry,
    word,
    row,
    col,
    direction,
    number: 0,
    clue: { ...clue, pattern: cluePattern(word, 'full', maxReveal) },
    clueRow,
    clueCol,
    kind: 'full',
    pattern: cluePattern(word, 'full', maxReveal),
  }
  draft.words.push(placed)
  return placed
}

function tryBuild(pool: WordEntry[], targetCount: number, size: number, difficulty: Difficulty = 'facil'): Draft | null {
  const draft: Draft = { grid: emptyGrid(size), words: [], clueTaken: new Map() }
  // Subconjunto aleatorio y acotado de candidatos (2026-12-12): con
  // Gen 1-9 el pool tiene ~1.973 palabras completas y recorrerlo
  // entero en cada intento (más el shuffle del pool completo en la
  // fase de llenado) hacía cada intento 10-50 veces más lento, sin
  // mejorar el tablero: solo hacen falta ~6 palabras por intento.
  // 150 candidatas aleatorias sobran para colocarlas y llenar.
  const chosen = shuffle(pool)
    .filter((p) => !p.isAbbrev && p.word.length >= 4 && p.word.length <= size)
    .slice(0, 150)
  if (chosen.length === 0) return null

  const first = chosen[0]
  const startRow = Math.floor(size / 2)
  const startCol = Math.max(1, Math.floor((size - first.word.length) / 2))
  if (!tryPlace(draft, first, startRow, startCol, 'across', difficulty)) return null

  for (let idx = 1; idx < chosen.length && draft.words.length < targetCount; idx++) {
    const entry = chosen[idx]
    const word = entry.word
    const candidates: Array<{ row: number; col: number; direction: Direction; crossings: number }> = []
    for (const placed of draft.words) {
      for (let i = 0; i < placed.word.length; i++) {
        for (let j = 0; j < word.length; j++) {
          if (placed.word[i] !== word[j]) continue
          // La letra j de la palabra nueva va EXACTAMENTE sobre la
          // letra i de la palabra colocada (aquí estaba el bug del MVP).
          const direction: Direction = placed.direction === 'across' ? 'down' : 'across'
          const row = direction === 'down' ? placed.row - j : placed.row + i
          const col = direction === 'down' ? placed.col + i : placed.col - j
          const ok = canPlace(draft.grid, word, row, col, direction, draft.clueTaken)
          if (ok && ok.crossings >= 1) candidates.push({ row, col, direction, crossings: ok.crossings })
        }
      }
    }
    if (candidates.length === 0) continue
    const best = shuffle(candidates).sort((a, b) => b.crossings - a.crossings)[0]
    tryPlace(draft, entry, best.row, best.col, best.direction, difficulty)
  }

  if (draft.words.length < 4) return null

  // Fase de llenado: buscar tramos (verticales u horizontales) con
  // huecos dentro del rectángulo ocupado y completarlos con palabras
  // que encajen en el patrón (letras ya puestas en los cruces).
  // Así una columna no queda con una sola palabra corta y huecos:
  // se apilan otras palabras con su propia pista, como en el
  // crucigrama de periódico.
  //
  // Importante: el tramo completo suele cruzar todo el tablero
  // (las casillas vacías cuentan como libres), así que se prueban
  // SUB-TRAMOS dentro de él: la palabra debe quedar aislada, con
  // la casilla anterior y la posterior sin letra, para no formar
  // tramos no registrados.
  for (let iter = 0; iter < 30; iter++) {
    let progress = false
    for (const run of findRuns(draft.grid)) {
      if (progress) break
      for (let len = 4; len <= run.length && !progress; len++) {
        for (let off = 0; off + len <= run.length && !progress; off++) {
          const sr = run.direction === 'down' ? run.row + off : run.row
          const sc = run.direction === 'across' ? run.col + off : run.col
          const beforeR = run.direction === 'down' ? sr - 1 : sr
          const beforeC = run.direction === 'across' ? sc - 1 : sc
          const afterR = run.direction === 'down' ? sr + len : sr
          const afterC = run.direction === 'across' ? sc + len : sc
          if (isLetterCell(draft.grid[beforeR]?.[beforeC])) continue
          if (isLetterCell(draft.grid[afterR]?.[afterC])) continue
          let pattern = ''
          let hasLetter = false
          let hasEmpty = false
          for (let i = 0; i < len; i++) {
            const r = run.direction === 'down' ? sr + i : sr
            const c = run.direction === 'across' ? sc + i : sc
            const cell = draft.grid[r]?.[c]
            if (isLetterCell(cell)) {
              pattern += cell.letter
              hasLetter = true
            } else {
              pattern += '.'
              hasEmpty = true
            }
          }
          if (!hasLetter || !hasEmpty) continue
          const re = new RegExp(`^${pattern}$`)
          const used = new Set(draft.words.map((w) => w.word))
          // Se busca en el mismo subconjunto acotado de candidatas
          // (ver arriba): barajar el pool completo acá era el
          // cuello de botella con Gen 1-9.
          const cand = shuffle(chosen).find(
            (p) => p.word.length === len && re.test(p.word) && !used.has(p.word),
          )
          if (!cand) continue
          if (tryPlace(draft, cand, sr, sc, run.direction, difficulty)) progress = true
        }
      }
    }
    if (!progress) break
  }

  return draft
}

/** Tramos máximos de celdas (letra o vacía) de largo >= 2. */
function findRuns(grid: (BoardCell | null)[][]): Array<{ direction: Direction; row: number; col: number; length: number }> {
  const size = grid.length
  const out: Array<{ direction: Direction; row: number; col: number; length: number }> = []
  const isFree = (r: number, c: number): boolean => {
    if (r < 0 || c < 0 || r >= size || c >= size) return false
    const cell = grid[r]?.[c]
    return !cell || isLetterCell(cell)
  }
  for (let r = 0; r < size; r++) {
    let c = 0
    while (c < size) {
      if (!isFree(r, c)) {
        c++
        continue
      }
      const start = c
      while (c < size && isFree(r, c)) c++
      if (c - start >= 2) out.push({ direction: 'across', row: r, col: start, length: c - start })
    }
  }
  for (let c = 0; c < size; c++) {
    let r = 0
    while (r < size) {
      if (!isFree(r, c)) {
        r++
        continue
      }
      const start = r
      while (r < size && isFree(r, c)) r++
      if (r - start >= 2) out.push({ direction: 'down', row: start, col: c, length: r - start })
    }
  }
  return out
}

/** Rectángulo que ocupan letras + pistas. */
function computeBounds(draft: Draft, size: number): Puzzle['bounds'] {
  let minRow = size
  let maxRow = -1
  let minCol = size
  let maxCol = -1
  const mark = (r: number, c: number): void => {
    minRow = Math.min(minRow, r)
    maxRow = Math.max(maxRow, r)
    minCol = Math.min(minCol, c)
    maxCol = Math.max(maxCol, c)
  }
  for (const w of draft.words) {
    for (let i = 0; i < w.word.length; i++) {
      mark(w.direction === 'down' ? w.row + i : w.row, w.direction === 'across' ? w.col + i : w.col)
    }
    mark(w.clueRow, w.clueCol)
  }
  if (maxRow < 0) return { minRow: 0, maxRow: size - 1, minCol: 0, maxCol: size - 1 }
  return { minRow, maxRow, minCol, maxCol }
}

/** Proporción de casillas del rectángulo que son letra o pista. */
export function fillRatio(puzzle: Puzzle): number {
  const { minRow, maxRow, minCol, maxCol } = puzzle.bounds
  let filled = 0
  let total = 0
  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      total++
      if (puzzle.cells[r]?.[c]) filled++
    }
  }
  return total === 0 ? 0 : filled / total
}

/**
 * Valida las 5 reglas. Devuelve la lista de errores (vacía = válido).
 * Se usa en el test y se puede usar al generar.
 */
export function validatePuzzle(puzzle: Puzzle): string[] {
  const errors: string[] = []
  const { minRow, maxRow, minCol, maxCol } = puzzle.bounds
  // Filas = `size`, columnas = `cols` (los tableros pueden ser
  // rectangulares; las partidas viejas no traen `cols` y se usa
  // `size` para las dos dimensiones).
  const rows = puzzle.size
  const cols = puzzle.cols ?? puzzle.size

  // Reglas 5-7 (solo tableros de plantilla, corrección 2026-12-12):
  // la fila 0 es TODA casillas de pista SOLO verticales (▼) y la
  // columna 0 es TODA casillas de pista SOLO horizontales (▶), la
  // (0,0) es el logo, no hay casillas nulas (llenado 1,0), ninguna
  // fila ni columna interior es toda pistas (no se puede cerrar
  // en el medio con un techo de solo preguntas), hay MÁXIMO 4
  // palabras de 1 letra y MÁXIMO 3 de 2 por tablero, y cada
  // casilla de letra pertenece a al menos una palabra registrada
  // (así los huecos de 1 letra también quedan cubiertos).
  // SIN PUNTITOS (2026-12-12, corrección de Wilson tras probar el
  // Fácil 7x7): ninguna casilla de pista puede quedar sin pista
  // (separadora azul con un punto): cada celda es pista o letra,
  // nada vacío. Las separadoras desperdician espacio: una palabra
  // existía en el tablero pero no tenía pregunta porque su
  // casilla era un punto. Si un tablero de plantilla tiene
  // separadoras, es inválido (las plantillas nuevas se diseñaron
  // sin ninguna: cada `#` es pista de al menos una palabra).
  if (puzzle.templateName) {
    const seps = countSeparators(puzzle)
    if (seps > 0) errors.push(`Hay ${seps} casillas separadoras sin pista (deben ser 0).`)
    for (let c = 0; c < cols; c++) {
      const cell = puzzle.cells[0]?.[c]
      if (!cell || cell.type !== 'clue') errors.push(`La fila 0, columna ${c}, no es casilla de pista.`)
    }
    const logo = puzzle.cells[0]?.[0]
    if (!logo || logo.type !== 'clue' || !logo.logo) {
      errors.push('La casilla (0,0) no es el logo.')
    }
    // Fila 0: solo pistas verticales. Columna 0: solo horizontales.
    for (let c = 1; c < cols; c++) {
      const cell = puzzle.cells[0]?.[c]
      if (cell?.type === 'clue') {
        for (const x of cell.clues) {
          if (x.direction !== 'down') errors.push(`La pista de la fila 0, columna ${c}, no es vertical.`)
        }
      }
    }
    for (let r = 1; r < rows; r++) {
      const cell = puzzle.cells[r]?.[0]
      if (cell?.type === 'clue') {
        for (const x of cell.clues) {
          if (x.direction !== 'across') errors.push(`La pista de la columna 0, fila ${r}, no es horizontal.`)
        }
      }
    }
    // Ninguna fila ni columna interior es toda pistas.
    for (let r = 1; r < rows; r++) {
      if (puzzle.cells[r]?.every((cell) => cell?.type === 'clue')) {
        errors.push(`La fila ${r} es toda casillas de pista (techo en el medio).`)
      }
    }
    for (let c = 1; c < cols; c++) {
      if (puzzle.cells.every((row) => row[c]?.type === 'clue')) {
        errors.push(`La columna ${c} es toda casillas de pista.`)
      }
    }
    // Palabras de 1 letra: máximo 4 por tablero. De 2: máximo 3.
    const ones = puzzle.words.filter((w) => w.word.length === 1).length
    if (ones > 4) errors.push(`Hay ${ones} palabras de 1 letra (máximo 4).`)
    const twos = puzzle.words.filter((w) => w.word.length === 2).length
    if (twos > 3) errors.push(`Hay ${twos} palabras de 2 letras (máximo 3).`)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!puzzle.cells[r]?.[c]) errors.push(`Casilla vacía en (${r},${c}).`)
      }
    }
    const covered = new Set<string>()
    for (const w of puzzle.words) {
      for (const cell of wordCells(w)) covered.add(`${cell.row},${cell.col}`)
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (isLetterCell(puzzle.cells[r]?.[c]) && !covered.has(`${r},${c}`)) {
          errors.push(`La letra en (${r},${c}) no pertenece a ninguna palabra.`)
        }
      }
    }
  }

  // Regla 5 (tableros sin plantilla): las casillas que no son
  // letra ni pista son bloqueadas (azul, sin contenido), como en
  // la referencia. No hay nada que validar acá: el tablero las
  // dibuja así y nunca como casillas de letra vacías. El llenado
  // se mide con fillRatio().
  void minRow
  void maxRow
  void minCol
  void maxCol

  // Regla 1: cada tramo máximo de letras es una palabra registrada.
  const wordKeys = new Set(
    puzzle.words.map((w) => `${w.direction}:${w.row},${w.col}:${w.word.length}`),
  )
  const checkRuns = (direction: Direction): void => {
    const size = rows
    const sizeCols = cols
    if (direction === 'across') {
      for (let r = 0; r < size; r++) {
        let c = 0
        while (c < sizeCols) {
          if (!isLetterCell(puzzle.cells[r]?.[c])) {
            c++
            continue
          }
          const start = c
          while (c < sizeCols && isLetterCell(puzzle.cells[r]?.[c])) c++
          if (c - start >= 2 && !wordKeys.has(`across:${r},${start}:${c - start}`)) {
            errors.push(`Tramo horizontal en fila ${r} (largo ${c - start}) sin palabra registrada.`)
          }
        }
      }
    } else {
      for (let c = 0; c < sizeCols; c++) {
        let r = 0
        while (r < size) {
          if (!isLetterCell(puzzle.cells[r]?.[c])) {
            r++
            continue
          }
          const start = r
          while (r < size && isLetterCell(puzzle.cells[r]?.[c])) r++
          if (r - start >= 2 && !wordKeys.has(`down:${start},${c}:${r - start}`)) {
            errors.push(`Tramo vertical en columna ${c} (largo ${r - start}) sin palabra registrada.`)
          }
        }
      }
    }
  }
  checkRuns('across')
  checkRuns('down')

  // Reglas 2, 3 y 4: una pista por palabra, sin solapamientos, sin respuesta.
  const clueOwner = new Map<string, Direction[]>()
  for (const w of puzzle.words) {
    const cell = puzzle.cells[w.clueRow]?.[w.clueCol]
    if (!cell || cell.type !== 'clue') {
      errors.push(`La palabra ${w.word} no tiene casilla de pista en (${w.clueRow},${w.clueCol}).`)
      continue
    }
    const entry = cell.clues.find((x) => x.wordId === w.id)
    if (!entry) errors.push(`La casilla de pista de ${w.word} no contiene su pista.`)
    if (entry && entry.direction !== w.direction) {
      errors.push(`La pista de ${w.word} apunta en dirección incorrecta.`)
    }
    const key = `${w.clueRow},${w.clueCol}`
    const dirs = clueOwner.get(key) ?? []
    if (dirs.includes(w.direction)) errors.push(`Dos palabras ${w.direction} comparten la pista (${key}).`)
    dirs.push(w.direction)
    clueOwner.set(key, dirs)
    // Regla 4: la pista no revela la respuesta. Para palabras
    // de 1-2 letras (abreviaturas) no se chequea que la pista
    // contenga la palabra: cualquier texto de 1-2 letras aparece
    // como subcadena en casi todo ("P" en "Pueblo", "OT" en
    // "POT"). Lo que nunca puede aparecer es el nombre completo
    // de la respuesta.
    const clueText = `${w.clue.text ?? ''}`.toUpperCase()
    const display = w.entry.displayName.toUpperCase()
    const reveals =
      clueText.includes(display) ||
      (w.word.length >= 4 && clueText.replace(/\s+/g, '').includes(w.word))
    if (reveals) {
      errors.push(`La pista de ${w.word} revela el nombre de la respuesta.`)
    }
    // El patrón tampoco revela el nombre: con los blancos
    // quitados nunca puede ser el nombre completo ni el
    // displayName, y su largo es el de las letras en el tablero
    // (+1 por el "…" del recorte por prefijo; para una cortada
    // es el del nombre completo, prefijo + trozo en blanco +
    // sufijo, ej. CHA___LEON).
    const pattern = w.pattern ?? w.clue.pattern ?? ''
    const patternBare = pattern.replace(/[_\u2026]/g, '')
    if (patternBare === w.entry.word || patternBare === display) {
      errors.push(`El patrón de ${w.word} revela el nombre de la respuesta.`)
    }
    const expectedPatternLen =
      w.kind === 'truncated' ? w.word.length + 1 : w.kind === 'cortada' ? w.entry.word.length : w.word.length
    if (pattern.length !== expectedPatternLen) {
      errors.push(`El patrón de ${w.word} no tiene el largo esperado (${pattern.length} vs ${expectedPatternLen}).`)
    }
    // Una cortada es un trozo contiguo del nombre completo: su
    // `word` es el trozo y su patrón es prefijo + blancos +
    // sufijo, sin revelar el trozo. El trozo nunca es el nombre
    // entero (si no, sería una palabra completa).
    if (w.kind === 'cortada') {
      if (w.entry.word.length <= w.word.length) {
        errors.push(`La cortada ${w.word} no viene de una palabra más larga que el trozo.`)
      } else if (
        w.cutStart === undefined ||
        !Number.isInteger(w.cutStart) ||
        w.cutStart < 0 ||
        w.cutStart + w.word.length > w.entry.word.length ||
        w.entry.word.slice(w.cutStart, w.cutStart + w.word.length) !== w.word
      ) {
        errors.push(`La cortada ${w.word} no es un trozo contiguo de ${w.entry.word} en la posición ${w.cutStart}.`)
      } else if (
        // El patrón es prefijo + blancos + sufijo, pero con la
        // dificultad puede revelar SOLO PARTE del prefijo/sufijo
        // (maxReveal): cada posición del trozo es '_' y cada
        // posición de fuera es '_' o su letra (nunca otra letra).
        ![...pattern].every(
          (ch, i) =>
            (i >= w.cutStart! && i < w.cutStart! + w.word.length ? ch === '_' : ch === '_' || ch === w.entry.word[i]),
        )
      ) {
        errors.push(`El patrón de la cortada ${w.word} no es prefijo + blancos + sufijo.`)
      }
    }
    // Un recorte por prefijo es una palabra de largo L+1 en un
    // hueco de L; un comodín es una palabra de largo L con su
    // última letra fijada por el cruce. La casilla comodín
    // pertenece a la palabra que la cruza (su letra está en el
    // tablero y es la de esa palabra, no la del nombre).
    if (w.kind === 'truncated' && w.entry.word.length !== w.word.length + 1) {
      errors.push(`El recorte ${w.word} no viene de una palabra de ${w.word.length + 1} letras.`)
    }
    if (w.kind === 'wildcard') {
      if (w.entry.word.length !== w.word.length || w.wildcardIndex !== w.word.length - 1) {
        errors.push(`El comodín ${w.word} no tiene su última letra como casilla comodín.`)
      }
      const wc = wordCells(w)[w.word.length - 1]
      const wcCell = puzzle.cells[wc.row]?.[wc.col]
      if (!wcCell || wcCell.type !== 'letter' || wcCell.letter !== wc.letter) {
        errors.push(`La casilla comodín de ${w.word} no tiene la letra del cruce.`)
      }
    }
  }
  return errors
}

function finishDraft(draft: Draft, size: number): Puzzle {
  // Numeración en orden de lectura.
  const starts = [...draft.words].sort((a, b) => a.row - b.row || a.col - b.col)
  starts.forEach((w, i) => {
    w.number = i + 1
  })
  for (const w of draft.words) {
    const cell = draft.grid[w.row]?.[w.col]
    if (isLetterCell(cell)) cell.number = w.number
  }
  // Materializar las casillas de pista en la cuadrícula.
  const grid = draft.grid
  for (const w of draft.words) {
    const existing = grid[w.clueRow]?.[w.clueCol]
    if (existing && existing.type === 'clue') {
      if (!existing.clues.some((x) => x.wordId === w.id)) {
        existing.clues.push({ wordId: w.id, clue: w.clue, direction: w.direction })
      }
    } else if (!existing) {
      grid[w.clueRow][w.clueCol] = {
        type: 'clue',
        clues: [{ wordId: w.id, clue: w.clue, direction: w.direction }],
      }
    }
  }
  const bounds = computeBounds(draft, size)
  return { size, cols: size, bounds, cells: grid, words: draft.words }
}

/** Genera un crucigrama de la dificultad pedida (la dificultad
 * ya NO es el tamaño: es lo ambiguas que son las pistas, ver
 * `DIFFICULTY_REVEAL`). TABLERO ADAPTABLE (2026-12-12,
 * corrección de Wilson: no regirse por un tamaño fijo, y NO
 * copiar la pobreza del original: el tablero debe CRECER para
 * que quepan palabras LARGAS, 5-10 letras, como protagonistas):
 * se prueban las plantillas en orden DESCENDENTE por área (la
 * más grande primero) y se usa la primera que se llene
 * (tablero denso, fila 0 y columna 0 con pistas, llenado 1,0,
 * cero separadoras). El 7x7 es el PISO, no el objetivo: si una
 * plantilla grande se llena, el juego la prefiere. Cuando a un
 * tamaño le faltan casillas para que quepa una palabra entera,
 * el tablero crece (se prueba el tamaño siguiente) en vez de
 * fallar o dejar huecos. Por área se prueban como mucho 3
 * plantillas (barajadas): un intento de plantilla con cortadas
 * tarda 0,5-9 s y probar todas haría "Nueva partida" demasiado
 * lenta. Si ninguna plantilla se llena en ningún tamaño, se usa
 * el generador anterior por cruces a 10x10.
 *
 * TECHO HONESTO (2026-12-12, medido): con huecos de 3-4
 * permitidos (opción (a) de Wilson) se llenan 8x8, 9x7, 10x7,
 * 9x9 y 10x10 (ver TEMPLATES). El 10x10 solo se llena con una
 * cruz asimétrica (barra vertical + horizontal, '10x10 A'):
 * con diseños simétricos el primer vertical de 9 mata el
 * tablero (árboles agotados en 1.300-5.800 nodos, no falta de
 * tiempo); la cruz con hueco en el cruce crea 6 huecos de 1
 * letra, más que el tope de 4. El 12x12 sigue sin plantillas.
 * Para un 12x12 con palabras de 7-10 letras enteras quedaría
 * permitir la barra en la columna 1 (hoy prohibida) o aceptar
 * el 10x10 como techo (ver README). */
export function generatePuzzle(
  pool: WordEntry[],
  difficulty: Difficulty = 'medio',
  targetCount = 5,
): Puzzle {
  // Plantillas por área, de mayor a menor: se prefiere el
  // tablero más grande que se llene (palabras largas primero).
  const areaOf = (t: Template): number => t.rows.length * (t.rows[0]?.length ?? t.rows.length)
  const byArea = new Map<number, Template[]>()
  for (const t of TEMPLATES) {
    const rows = t.rows.length
    const cols = t.rows[0]?.length ?? rows
    if (rows < ADAPTIVE_MIN_SIZE || rows > ADAPTIVE_MAX_SIZE) continue
    if (cols < ADAPTIVE_MIN_SIZE || cols > ADAPTIVE_MAX_SIZE) continue
    const list = byArea.get(areaOf(t)) ?? []
    list.push(t)
    byArea.set(areaOf(t), list)
  }
  const areas = [...byArea.keys()].sort((a, b) => b - a)
  for (const area of areas) {
    const shuffledTemplates = shuffle([...(byArea.get(area) ?? [])]).slice(0, 3)
    for (const template of shuffledTemplates) {
      // Un solo intento por plantilla: la búsqueda agota el árbol
      // (nodos ~1000, muy por debajo del presupuesto de 20.000), así
      // que reintentar con otro orden aleatorio no cambia el
      // resultado; dos intentos solo duplicaban el tiempo de
      // "Nueva partida" (cada intento con recortes tarda 0,5-2,5 s).
      const { puzzle, nodes } = fillTemplate(template, pool, 20000, { difficulty })
      void nodes
      if (!puzzle) continue
      const errors = validatePuzzle(puzzle)
      if (errors.length === 0) return puzzle
    }
  }
  // Fallback: generador anterior por cruces a 10x10 (válido,
  // pero con casillas bloqueadas y sin plantilla). Antes el
  // respaldo era al tamaño de la dificultad; ahora que el tamaño
  // es adaptable, el respaldo es siempre 10x10.
  const size = 10
  let best: Puzzle | null = null
  let bestScore = -1
  for (let attempt = 0; attempt < 150; attempt++) {
    const draft = tryBuild(pool, targetCount, size, difficulty)
    if (!draft) continue
    const puzzle = finishDraft(draft, size)
    const errors = validatePuzzle(puzzle)
    // Puntuación: válido primero, luego más lleno y con más palabras.
    // La fase de llenado puede apilar palabras por encima del objetivo.
    const score = (errors.length === 0 ? 1000 : 0) + fillRatio(puzzle) * 100 + puzzle.words.length
    if (score > bestScore) {
      best = puzzle
      bestScore = score
    }
    if (errors.length === 0 && fillRatio(puzzle) >= 0.7) break
  }
  if (!best) throw new Error('No se pudo generar el crucigrama con estas palabras.')
  return best
}

export function cellKey(row: number, col: number): string {
  return `${row},${col}`
}

/** Letras de una palabra colocada, en orden. */
export function wordCells(word: PlacedWord): Array<{ row: number; col: number; letter: string }> {
  const out: Array<{ row: number; col: number; letter: string }> = []
  for (let i = 0; i < word.word.length; i++) {
    out.push({
      row: word.direction === 'down' ? word.row + i : word.row,
      col: word.direction === 'across' ? word.col + i : word.col,
      letter: word.word[i],
    })
  }
  return out
}
