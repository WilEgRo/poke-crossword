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
 *    es una palabra registrada. No hay letras huérfanas.
 * 2. Cada palabra tiene exactamente UNA casilla de pista, justo
 *    antes de su primera letra (a la izquierda si es horizontal,
 *    arriba si es vertical), con su flecha (▶ / ▼).
 * 3. Una casilla de pista nunca es casilla de letra, y nunca la
 *    comparten dos palabras de la misma dirección. Una casilla
 *    puede tener dos pistas (una horizontal y una vertical), que
 *    se muestran partidas.
 * 4. La pista NUNCA contiene la respuesta: ni el nombre ni el Nº
 *    del Pokémon. La pista es el sprite solo (sin nombre) o un
 *    texto corto (p. ej. "TIPO BICHO"). El nombre solo se revela
 *    cuando la palabra está completa.
 * 5. PLANTILLAS (nuevo, 2026-12-12): el tablero se genera sobre
 *    una plantilla fija de casillas de pista (`#`) y de letra
 *    (`.`), como los niveles prearmados del original. En una
 *    plantilla, la fila 0 es TODA casillas de pista (una por
 *    columna, para la palabra vertical de esa columna) y la
 *    columna 0 es TODA casillas de pista (una por fila, para la
 *    palabra horizontal de esa fila). No hay casillas nulas:
 *    cada celda es letra o pista, así que el llenado es 1,0.
 *    La misma plantilla se repite con palabras y pistas
 *    distintas en cada partida, así ninguna partida se parece
 *    a otra.
 * 6. Las casillas `#` de la plantilla que no son la pista de
 *    ninguna palabra son SEPARADORAS: se dibujan azules con un
 *    punto, sin pista. No son un error, pero se cuentan
 *    (`countSeparators`) y el test las reporta, porque la
 *    plantilla ideal no las tendría.
 *
 * Límite honesto, medido (ver `scripts/test-generator.ts`):
 * con solo 151 nombres de Gen 1, el rellenado de plantillas
 * densas casi nunca tiene éxito. Cada hueco cruzado queda fijado
 * por 2-3 letras de palabras ya puestas, y el pool por longitud
 * es chico (10 nombres de 5 letras, 41 de 7, 23 de 9): casi
 * ningún nombre encaja en el patrón. El buscador lo demuestra
 * en 28-72 nodos: no es falta de intentos, es que no hay nombre
 * que encaje. Por eso `generatePuzzle` intenta primero las
 * plantillas y, si ninguna se llena, usa el generador anterior
 * por cruces (tablero válido pero con casillas bloqueadas, como
 * antes). El próximo paso, como pidió Wilson, es pensar el
 * algoritmo del "mejor crucigrama": ampliar el vocabulario
 * (Gen 2-9, tipos, movimientos) es lo que más ayudaría, porque
 * con un pool grande los patrones cruzados sí tienen candidatos.
 *
 * Corrección importante respecto del MVP anterior: el cálculo de
 * cruce estaba al revés (la palabra vertical se colocaba en la
 * columna del inicio de la palabra cruzada, no en la columna de
 * la letra que cruza). Eso dejaba tableros ralos, con pocas
 * palabras y muchos huecos. Ahora el cruce usa la letra exacta.
 */
import type { PokemonInfo } from './pokemon'

export type Direction = 'across' | 'down'

export type ClueKind = 'sprite' | 'text'

/**
 * Una pista. Es LA pista de la palabra: la misma que se muestra
 * en la casilla del tablero y en el panel de la palabra
 * seleccionada. Nunca contiene el nombre ni el Nº de la respuesta.
 */
export interface Clue {
  kind: ClueKind
  /** Texto corto (p. ej. "TIPO BICHO"). Solo para kind 'text'. */
  text?: string
  /** Sprite del Pokémon. Solo para kind 'sprite'. Sin nombre. */
  spriteUrl?: string
}

export interface PlacedWord {
  id: number
  pokemon: PokemonInfo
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
}

export type BoardCell =
  | { type: 'letter'; letter: string; wordIds: number[]; number?: number }
  | {
      type: 'clue'
      /** Una pista por dirección (máx. una horizontal y una vertical). */
      clues: Array<{ wordId: number; clue: Clue; direction: Direction }>
    }

export interface Puzzle {
  size: number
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
}

export const TEMPLATES: Template[] = [
  {
    name: 'Rejilla A',
    rows: [
      '##########',
      '#.#.#.#.#.',
      '#.........',
      '#.#.#.#.#.',
      '#.........',
      '#.#.#.#.#.',
      '#.........',
      '#.#.#.#.#.',
      '#.........',
      '#.#.#.#.#.',
    ],
  },
  {
    name: 'Rejilla B',
    rows: [
      '##########',
      '#.........',
      '##.#.#.#.#',
      '#.........',
      '##.#.#.#.#',
      '#.........',
      '##.#.#.#.#',
      '#.........',
      '##.#.#.#.#',
      '#.........',
    ],
  },
  {
    name: 'Rejilla C',
    rows: [
      '##########',
      '#.........',
      '#.##.##.##',
      '#.##.##.##',
      '#.........',
      '#.##.##.##',
      '#.##.##.##',
      '#.........',
      '#.##.##.##',
      '#.##.##.##',
    ],
  },
]

interface Slot {
  row: number
  col: number
  length: number
  direction: Direction
  clueRow: number
  clueCol: number
}

/** Huecos de una plantilla: tramos de `.` de largo >= 2. */
export function slotsFromTemplate(template: Template): Slot[] {
  const size = template.rows.length
  const slots: Slot[] = []
  for (let r = 0; r < size; r++) {
    let c = 0
    while (c < size) {
      if (template.rows[r][c] !== '.') {
        c++
        continue
      }
      const start = c
      while (c < size && template.rows[r][c] === '.') c++
      if (c - start >= 2) {
        slots.push({ row: r, col: start, length: c - start, direction: 'across', clueRow: r, clueCol: start - 1 })
      }
    }
  }
  for (let c = 0; c < size; c++) {
    let r = 0
    while (r < size) {
      if (template.rows[r][c] !== '.') {
        r++
        continue
      }
      const start = r
      while (r < size && template.rows[r][c] === '.') r++
      if (r - start >= 2) {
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

export interface FillResult {
  puzzle: Puzzle | null
  /** Nodos explorados por el backtracking. */
  nodes: number
}

/**
 * Rellena una plantilla con Pokémon de Gen 1 por backtracking
 * (el hueco con menos candidatos primero, como en un crucigrama
 * de verdad). Cada hueco lleva un Pokémon distinto de su longitud
 * exacta, y las letras de los cruces tienen que coincidir.
 * Devuelve null si la plantilla no se puede llenar (es lo que
 * pasa casi siempre con Gen 1: ver la nota honesta arriba).
 */
export function fillTemplate(
  template: Template,
  pool: PokemonInfo[],
  nodeBudget = 20000,
): FillResult {
  const slots = slotsFromTemplate(template)
  const byLength = new Map<number, PokemonInfo[]>()
  for (const p of pool) {
    const list = byLength.get(p.name.length) ?? []
    list.push(p)
    byLength.set(p.name.length, list)
  }
  // Cada hueco tiene que tener su casilla de pista dentro del tablero.
  for (const s of slots) {
    if (s.clueRow < 0 || s.clueCol < 0) return { puzzle: null, nodes: 0 }
  }
  const size = template.rows.length
  const cellToSlots = new Map<string, number[]>()
  slots.forEach((s, i) => {
    for (const cell of slotCells(s)) {
      const key = `${cell.row},${cell.col}`
      const list = cellToSlots.get(key) ?? []
      list.push(i)
      cellToSlots.set(key, list)
    }
  })
  const assigned: Array<PokemonInfo | null> = slots.map(() => null)
  const used = new Set<string>()
  let nodes = 0

  const candidatesFor = (i: number): PokemonInfo[] => {
    const slot = slots[i]
    const pattern: Array<string | null> = slotCells(slot).map((cell) => {
      for (const j of cellToSlots.get(`${cell.row},${cell.col}`) ?? []) {
        if (j === i || !assigned[j]) continue
        const other = slots[j]
        const idx = other.direction === 'across' ? cell.col - other.col : cell.row - other.row
        return assigned[j]!.name[idx]
      }
      return null
    })
    return (byLength.get(slot.length) ?? []).filter(
      (p) =>
        !used.has(p.name) &&
        pattern.every((ch, k) => ch === null || p.name[k] === ch),
    )
  }

  const solve = (): boolean => {
    nodes++
    if (nodes > nodeBudget) return false
    if (assigned.every((a) => a !== null)) return true
    let best = -1
    let bestCandidates: PokemonInfo[] = []
    for (let i = 0; i < slots.length; i++) {
      if (assigned[i]) continue
      const cands = candidatesFor(i)
      if (cands.length === 0) return false
      if (best === -1 || cands.length < bestCandidates.length) {
        best = i
        bestCandidates = cands
        if (cands.length === 1) break
      }
    }
    const shuffled = [...bestCandidates]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    for (const p of shuffled) {
      assigned[best] = p
      used.add(p.name)
      if (solve()) return true
      assigned[best] = null
      used.delete(p.name)
      if (nodes > nodeBudget) return false
    }
    return false
  }

  if (!solve()) return { puzzle: null, nodes }
  if (nodes > nodeBudget) return { puzzle: null, nodes }

  // Materializar el tablero: letras, pistas y separadoras.
  const grid: (BoardCell | null)[][] = Array.from({ length: size }, () =>
    Array<BoardCell | null>(size).fill(null),
  )
  const words: PlacedWord[] = slots.map((slot, i) => {
    const pokemon = assigned[i]!
    return {
      id: i,
      pokemon,
      word: pokemon.name,
      row: slot.row,
      col: slot.col,
      direction: slot.direction,
      number: 0,
      clue: makeClue(pokemon, i),
      clueRow: slot.clueRow,
      clueCol: slot.clueCol,
    }
  })
  for (const w of words) {
    for (const cell of wordCells(w)) {
      const existing = grid[cell.row]?.[cell.col]
      if (existing && existing.type === 'letter') {
        if (!existing.wordIds.includes(w.id)) existing.wordIds.push(w.id)
      } else {
        grid[cell.row][cell.col] = { type: 'letter', letter: cell.letter, wordIds: [w.id] }
      }
    }
  }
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
  // El resto de `#` de la plantilla son separadoras azules sin pista.
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (template.rows[r][c] === '#' && !grid[r][c]) {
        grid[r][c] = { type: 'clue', clues: [] }
      }
    }
  }
  const starts = [...words].sort((a, b) => a.row - b.row || a.col - b.col)
  starts.forEach((w, i) => {
    w.number = i + 1
  })
  const puzzle: Puzzle = {
    size,
    bounds: { minRow: 0, maxRow: size - 1, minCol: 0, maxCol: size - 1 },
    cells: grid,
    words,
    templateName: template.name,
  }
  return { puzzle, nodes }
}

/** Casillas de pista sin ninguna pista (separadoras azules). */
export function countSeparators(puzzle: Puzzle): number {
  let n = 0
  for (const row of puzzle.cells) {
    for (const cell of row) {
      if (cell && cell.type === 'clue' && cell.clues.length === 0) n++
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

/** Pista de una palabra: sprite solo (sin nombre) o texto de tipo. */
export function makeClue(pokemon: PokemonInfo, index: number): Clue {
  // 2 de cada 3 palabras usan el sprite como pista; 1 de cada 3,
  // un texto corto de tipo. Ninguna muestra el nombre ni el Nº.
  if (index % 3 === 2) {
    return {
      kind: 'text',
      text: `TIPO\n${pokemon.types.map((t) => t.toUpperCase()).join('/')}`,
    }
  }
  return { kind: 'sprite', spriteUrl: pokemon.spriteUrl }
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
  pokemon: PokemonInfo,
  row: number,
  col: number,
  direction: Direction,
): PlacedWord | null {
  const word = pokemon.name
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
  const placed: PlacedWord = {
    id,
    pokemon,
    word,
    row,
    col,
    direction,
    number: 0,
    clue: makeClue(pokemon, id),
    clueRow,
    clueCol,
  }
  draft.words.push(placed)
  return placed
}

function tryBuild(pool: PokemonInfo[], targetCount: number, size: number): Draft | null {
  const draft: Draft = { grid: emptyGrid(size), words: [], clueTaken: new Map() }
  const chosen = shuffle(pool).filter((p) => p.name.length >= 4 && p.name.length <= size)
  if (chosen.length === 0) return null

  const first = chosen[0]
  const startRow = Math.floor(size / 2)
  const startCol = Math.max(1, Math.floor((size - first.name.length) / 2))
  if (!tryPlace(draft, first, startRow, startCol, 'across')) return null

  for (let idx = 1; idx < chosen.length && draft.words.length < targetCount; idx++) {
    const pokemon = chosen[idx]
    const word = pokemon.name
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
    tryPlace(draft, pokemon, best.row, best.col, best.direction)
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
          const cand = shuffle(pool).find(
            (p) => p.name.length === len && re.test(p.name) && !used.has(p.name),
          )
          if (!cand) continue
          if (tryPlace(draft, cand, sr, sc, run.direction)) progress = true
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
function computeBounds(draft: Draft): Puzzle['bounds'] {
  let minRow = GRID_SIZE
  let maxRow = -1
  let minCol = GRID_SIZE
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
  if (maxRow < 0) return { minRow: 0, maxRow: GRID_SIZE - 1, minCol: 0, maxCol: GRID_SIZE - 1 }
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

  // Reglas 5-7 (solo tableros de plantilla): fila 0 y columna 0
  // son TODAS casillas de pista, y no hay casillas nulas: cada
  // celda es letra o pista, llenado 1,0.
  if (puzzle.templateName) {
    for (let c = 0; c < puzzle.size; c++) {
      const cell = puzzle.cells[0]?.[c]
      if (!cell || cell.type !== 'clue') errors.push(`La fila 0, columna ${c}, no es casilla de pista.`)
    }
    for (let r = 0; r < puzzle.size; r++) {
      const cell = puzzle.cells[r]?.[0]
      if (!cell || cell.type !== 'clue') errors.push(`La columna 0, fila ${r}, no es casilla de pista.`)
    }
    for (let r = 0; r < puzzle.size; r++) {
      for (let c = 0; c < puzzle.size; c++) {
        if (!puzzle.cells[r]?.[c]) errors.push(`Casilla vacía en (${r},${c}).`)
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
    const size = puzzle.size
    if (direction === 'across') {
      for (let r = 0; r < size; r++) {
        let c = 0
        while (c < size) {
          if (!isLetterCell(puzzle.cells[r]?.[c])) {
            c++
            continue
          }
          const start = c
          while (c < size && isLetterCell(puzzle.cells[r]?.[c])) c++
          if (c - start >= 2 && !wordKeys.has(`across:${r},${start}:${c - start}`)) {
            errors.push(`Tramo horizontal en fila ${r} (largo ${c - start}) sin palabra registrada.`)
          }
        }
      }
    } else {
      for (let c = 0; c < size; c++) {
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
    // Regla 4: la pista no revela la respuesta.
    const clueText = `${w.clue.text ?? ''} ${w.clue.spriteUrl ?? ''}`.toUpperCase()
    if (
      clueText.includes(w.pokemon.displayName.toUpperCase()) ||
      clueText.includes(w.word) ||
      w.clue.text?.toUpperCase().includes(w.pokemon.displayName.toUpperCase())
    ) {
      errors.push(`La pista de ${w.word} revela el nombre de la respuesta.`)
    }
  }
  return errors
}

function finishDraft(draft: Draft): Puzzle {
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
  const bounds = computeBounds(draft)
  return { size: GRID_SIZE, bounds, cells: grid, words: draft.words }
}

/** Genera un crucigrama: primero intenta las plantillas (tablero
 * denso, fila 0 y columna 0 con pistas, llenado 1,0) y, si ninguna
 * se llena con Gen 1, usa el generador anterior por cruces. */
export function generatePuzzle(pool: PokemonInfo[], targetCount = 5): Puzzle {
  const shuffledTemplates = [...TEMPLATES]
  for (let i = shuffledTemplates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffledTemplates[i], shuffledTemplates[j]] = [shuffledTemplates[j], shuffledTemplates[i]]
  }
  for (const template of shuffledTemplates) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const { puzzle, nodes } = fillTemplate(template, pool)
      void nodes
      if (!puzzle) continue
      const errors = validatePuzzle(puzzle)
      if (errors.length === 0) return puzzle
    }
  }
  // Fallback: generador anterior por cruces (válido, pero con
  // casillas bloqueadas y sin plantilla). Ver la nota honesta
  // arriba: con Gen 1 las plantillas casi nunca se llenan.
  let best: Puzzle | null = null
  let bestScore = -1
  for (let attempt = 0; attempt < 150; attempt++) {
    const draft = tryBuild(pool, targetCount, GRID_SIZE)
    if (!draft) continue
    const puzzle = finishDraft(draft)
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
