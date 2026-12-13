/**
 * crossword.ts — Generador de Autodefinido Pokémon (estilo crucigrama de
 * periódico con bloques grandes de artwork oficial, 100% palabras completas).
 *
 * Reglas que este generador GARANTIZA (ver `validatePuzzle`):
 * 1. 100% PALABRAS COMPLETAS: cero palabras cortadas, cero recortes, cero
 *    comodines y cero rellenos de 1 letra. Si la pista es Persian, en el
 *    tablero hay exactamente 7 casillas (P-E-R-S-I-A-N).
 * 2. MAYORÍA POKÉMON (~85% Pokémon / ~15% ataques, ciudades, líderes, objetos
 *    y tipos): los Pokémon son los protagonistas, con 2–3 bloques grandes de
 *    artwork oficial HD en las esquinas cuyas palabras salen resaltadas en
 *    amarillo suave (estilo autodefinido de revista).
 * 3. Cada tramo máximo de letras (horizontal o vertical, largo >= 2) es una
 *    palabra registrada. Cero letras huérfanas o pegadas sin registrar.
 * 4. Cada palabra tiene exactamente UNA pista justo antes de su primera letra:
 *    - Si es una palabra protagonista (`featured`), su pista es su bloque
 *      grande de artwork oficial (3x3) con flecha apuntando a la palabra.
 *    - Si es una palabra normal, su pista está en una casilla de pista (con
 *      sprite o texto corto y flecha ▶ / ▼; una casilla de pista puede alojar
 *      una pista vertical y una horizontal partidas).
 * 5. La pista NUNCA contiene el nombre completo de la respuesta.
 * 6. Dificultad por generaciones mezcladas:
 *    - Fácil: solo Gen 1 (Kanto, 151 Pokémon) + pistas claras.
 *    - Medio: Gen 1–3 (Kanto, Johto y Hoenn, 385 Pokémon) + pistas medias.
 *    - Difícil: Gen 1–9 (todas las generaciones, 1.024 Pokémon) + casi solo imagen.
 */
import {
  DIFFICULTY_MAX_GEN,
  DIFFICULTY_REVEAL,
  getOfficialArtworkUrl,
  getPokemonShortExtras,
  makeClueFor,
  type Clue,
  type Difficulty,
  type WordEntry,
} from './words'

export type { Clue, Difficulty }
export { DIFFICULTY_MAX_GEN, DIFFICULTY_REVEAL }

export type Direction = 'across' | 'down'

/** En el motor de Autodefinido todas las palabras son completas ('full'). */
export type WordKind = 'full'

export interface PlacedWord {
  id: number
  entry: WordEntry
  /** Palabra completa en mayúsculas tal como va en el tablero. */
  word: string
  row: number
  col: number
  direction: Direction
  number: number
  clue: Clue
  clueRow: number
  clueCol: number
  kind: WordKind
  pattern: string
  /** true si sale de un bloque grande de artwork oficial (resaltada en amarillo). */
  featured?: boolean
  /** Id del bloque de artwork que da la pista, si `featured` es true. */
  photoId?: number
}

/** Bloque grande de artwork oficial (3x3) en las esquinas del tablero. */
export interface PhotoBlock {
  id: number
  /** Id de la palabra protagonista asociada (-1 si es bloque decorativo). */
  wordId: number
  row: number
  col: number
  rowSpan: number
  colSpan: number
  direction: Direction
  /** Celda del bloque desde cuyo borde sale la flecha hacia la palabra. */
  arrowRow: number
  arrowCol: number
  artworkUrl: string
  spriteUrl: string
  pattern?: string
  /** true para la 4ª esquina decorativa (emblema Poké Cruci). */
  decorative?: boolean
}

export type BoardCell =
  | { type: 'letter'; letter: string; wordIds: number[]; number?: number; featured?: boolean }
  | {
      type: 'clue'
      clues: Array<{ wordId: number; clue: Clue; direction: Direction }>
      logo?: boolean
    }
  | { type: 'photo'; photoId: number }

export interface Puzzle {
  /** Filas del tablero. */
  size: number
  /** Columnas del tablero. */
  cols: number
  bounds: { minRow: number; maxRow: number; minCol: number; maxCol: number }
  cells: (BoardCell | null)[][]
  words: PlacedWord[]
  /** Bloques grandes de artwork oficial (estilo autodefinido de revista). */
  photoBlocks: PhotoBlock[]
  templateName?: string
}

export const GRID_ROWS = 11
export const GRID_COLS = 11

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  facil: 'Fácil',
  medio: 'Medio',
  dificil: 'Difícil',
}

export const DIFFICULTY_DESC: Record<Difficulty, string> = {
  facil: 'Tableros accesibles (15 min) y combates tranquilos.',
  medio: 'Tableros más exigentes (10 min), uso obligatorio del mazo y ataques por tiempo.',
  dificil: 'Tablero 13×13 (8 min), ataques frecuentes y máxima aparición de épicos y legendarios.',
}

/** Patrón para palabras completas: nunca revela el nombre entero y siempre
 * tiene exactamente el mismo largo que las casillas en el tablero. */
export function cluePattern(placed: string, _kind: WordKind = 'full', maxReveal = 2): string {
  if (placed.length <= 1) return '_'
  if (maxReveal <= 0) return '_'.repeat(placed.length)
  if (maxReveal === 1) return placed[0] + '_'.repeat(placed.length - 1)
  if (placed.length === 2) return placed[0] + '_'
  if (placed.length <= 6) return placed[0] + '_'.repeat(placed.length - 2) + placed[placed.length - 1]
  return placed[0] + '_'.repeat(placed.length - 1)
}

export function fixedWordCells(word: PlacedWord): Array<{ row: number; col: number; letter: string }> {
  return wordCells(word)
}

export function wordFixedLength(word: PlacedWord): number {
  return word.word.length
}

export function cellKey(row: number, col: number): string {
  return `${row},${col}`
}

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

export function makeClue(entry: WordEntry, index: number, difficulty: Difficulty = 'facil'): Clue {
  return makeClueFor(entry, index, difficulty)
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function isLetterCell(cell: BoardCell | null | undefined): cell is Extract<BoardCell, { type: 'letter' }> {
  return !!cell && cell.type === 'letter'
}

interface PhotoSlotSpec {
  id: number
  row: number
  col: number
  rowSpan: number
  colSpan: number
  wordRow: number
  wordCol: number
  direction: Direction
  arrowRow: number
  arrowCol: number
  decorative?: boolean
}

interface DraftWord {
  entry: WordEntry
  row: number
  col: number
  direction: Direction
  featured: boolean
  photoId?: number
}

interface DraftResult {
  puzzle: Puzzle
  mainWordsCount: number
  wordsCount: number
  crossingsTotal: number
  pokemonRatio: number
  fill: number
  photosCount: number
}

interface BoardPreset {
  name: string
  rows: number
  cols: number
  pSize: number
  featuredLen: number
}

/** Tres variantes de tablero para que los 3 Pokémon protagonistas de las
 * esquinas roten entre 5, 6 y 7 letras (81 Pokémon distintos solo en Gen 1
 * y 479 en Gen 1–9, en vez de repetirse siempre los mismos 10 de 5 letras). */
const BOARD_PRESETS: ReadonlyArray<BoardPreset> = [
  { name: 'Autodefinido 11×11 (3×3)', rows: 11, cols: 11, pSize: 3, featuredLen: 5 },
  { name: 'Autodefinido 12×12 (3×3)', rows: 12, cols: 12, pSize: 3, featuredLen: 6 },
  { name: 'Autodefinido 11×11 (2×2)', rows: 11, cols: 11, pSize: 2, featuredLen: 7 },
]

/** En Difícil siempre se usa el tablero más grande (13×13 con esquinas 2×2):
 * así caben hasta los 24 Pokémon más largos de 11–12 letras (Crabominable,
 * Corviknight, Meowscarada, Electrofuria...) y los 1.024 Pokémon pueden salir. */
const DIFICIL_PRESET: BoardPreset = {
  name: 'Autodefinido 13×13 (2×2)',
  rows: 13,
  cols: 13,
  pSize: 2,
  featuredLen: 8,
}

function buildAutodefinidoAttempt(
  pokesFull: WordEntry[],
  extrasFull: WordEntry[],
  pokeShortsFull: WordEntry[],
  difficulty: Difficulty,
  preset: BoardPreset,
  fourCorners: boolean,
): DraftResult | null {
  const { rows, cols, pSize, featuredLen } = preset
  const maxWordLen = Math.max(rows, cols) - 1

  const pokes = shuffle(pokesFull.filter((w) => w.word.length >= 3 && w.word.length <= maxWordLen)).slice(0, 220)
  const extras = shuffle(extrasFull.filter((w) => w.word.length >= 3 && w.word.length <= maxWordLen)).slice(0, 45)
  const pokeShorts = shuffle(pokeShortsFull)

  const cellKind: Array<Array<'photo' | 'clue' | 'letter' | null>> = Array.from({ length: rows }, () =>
    Array<'photo' | 'clue' | 'letter' | null>(cols).fill(null),
  )
  const letters: Array<Array<string | null>> = Array.from({ length: rows }, () => Array<string | null>(cols).fill(null))
  const clueDirs: Array<Array<Set<Direction>>> = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => new Set<Direction>()),
  )
  const used = new Set<string>()
  const draftWords: DraftWord[] = []

  // Columna/fila desde donde dispara cada foto de esquina:
  // en 3x3 sale desde el centro (offset 1); en 2x2 sale desde el borde interior (offset 1).
  const leftCol = 1
  const rightCol = cols - 2
  const bottomRow = rows - 2

  const photoSpecs: PhotoSlotSpec[] = [
    {
      id: 0,
      row: 0,
      col: 0,
      rowSpan: pSize,
      colSpan: pSize,
      wordRow: pSize,
      wordCol: leftCol,
      direction: 'down',
      arrowRow: pSize - 1,
      arrowCol: leftCol,
    },
    {
      id: 1,
      row: 0,
      col: cols - pSize,
      rowSpan: pSize,
      colSpan: pSize,
      wordRow: pSize,
      wordCol: rightCol,
      direction: 'down',
      arrowRow: pSize - 1,
      arrowCol: rightCol,
    },
    {
      id: 2,
      row: rows - pSize,
      col: 0,
      rowSpan: pSize,
      colSpan: pSize,
      wordRow: bottomRow,
      wordCol: pSize,
      direction: 'across',
      arrowRow: bottomRow,
      arrowCol: pSize - 1,
    },
  ]
  if (fourCorners) {
    photoSpecs.push({
      id: 3,
      row: rows - pSize,
      col: cols - pSize,
      rowSpan: pSize,
      colSpan: pSize,
      wordRow: -1,
      wordCol: -1,
      direction: 'across',
      arrowRow: -1,
      arrowCol: -1,
      decorative: true,
    })
  }

  for (const p of photoSpecs) {
    for (let r = p.row; r < p.row + p.rowSpan; r++) {
      for (let c = p.col; c < p.col + p.colSpan; c++) {
        cellKind[r][c] = 'photo'
      }
    }
  }

  const canPlace = (
    word: string,
    row: number,
    col: number,
    dir: Direction,
    isPhotoWord = false,
  ): { crossings: number; newCells: number } | null => {
    const dr = dir === 'down' ? 1 : 0
    const dc = dir === 'across' ? 1 : 0
    const endR = row + dr * (word.length - 1)
    const endC = col + dc * (word.length - 1)
    if (row < 0 || col < 0 || endR >= rows || endC >= cols) return null

    const clueR = row - dr
    const clueC = col - dc
    if (clueR < 0 || clueC < 0) return null
    if (!isPhotoWord) {
      if (cellKind[clueR][clueC] === 'letter' || cellKind[clueR][clueC] === 'photo') return null
      if (clueDirs[clueR][clueC].has(dir)) return null
    }

    const afterR = endR + dr
    const afterC = endC + dc
    if (afterR < rows && afterC < cols && cellKind[afterR][afterC] === 'letter') return null

    let crossings = 0
    let newCells = 0
    for (let i = 0; i < word.length; i++) {
      const r = row + dr * i
      const c = col + dc * i
      const g = cellKind[r][c]
      if (g === 'photo' || g === 'clue') return null
      if (g === 'letter') {
        if (letters[r][c] !== word[i]) return null
        crossings++
      } else {
        newCells++
        const s1r = r + (dir === 'across' ? -1 : 0)
        const s1c = c + (dir === 'across' ? 0 : -1)
        const s2r = r + (dir === 'across' ? 1 : 0)
        const s2c = c + (dir === 'across' ? 0 : 1)
        if (s1r >= 0 && s1c >= 0 && s1r < rows && s1c < cols && cellKind[s1r][s1c] === 'letter') return null
        if (s2r >= 0 && s2c >= 0 && s2r < rows && s2c < cols && cellKind[s2r][s2c] === 'letter') return null
      }
    }
    if (newCells === 0 && cellKind[clueR][clueC] === 'clue') return null
    return { crossings, newCells }
  }

  let crossingsTotal = 0
  const place = (
    entry: WordEntry,
    row: number,
    col: number,
    dir: Direction,
    featured = false,
    photoId?: number,
    crossings = 0,
  ): void => {
    const dr = dir === 'down' ? 1 : 0
    const dc = dir === 'across' ? 1 : 0
    const clueR = row - dr
    const clueC = col - dc
    if (photoId === undefined) {
      cellKind[clueR][clueC] = 'clue'
      clueDirs[clueR][clueC].add(dir)
    }
    for (let i = 0; i < entry.word.length; i++) {
      const r = row + dr * i
      const c = col + dc * i
      cellKind[r][c] = 'letter'
      letters[r][c] = entry.word[i]
    }
    used.add(entry.word)
    crossingsTotal += crossings
    draftWords.push({ entry, row, col, direction: dir, featured, photoId })
  }

  // Sembrado: 3 Pokémon protagonistas (de largo featuredLen o featuredLen-1)
  // saliendo de las 3 fotos principales + puente horizontal conectando los dos verticales.
  const bridgeLen = cols - 2
  const featuredPool = pokes.filter(
    (p) => p.word.length === featuredLen || (featuredLen >= 6 && p.word.length === featuredLen - 1),
  )
  // Para el puente buscamos primero en TODO el pool de Pokémon (así en 13x13,
  // donde el puente es de 11 letras y hay 17 Pokémon de ese largo, siempre encuentra).
  const bridgePool = shuffle(pokesFull.filter((p) => p.word.length === bridgeLen))

  let seeded = false
  for (const br of bridgePool) {
    for (const w1 of featuredPool.slice(0, 40)) {
      const rIdx = Math.floor(Math.random() * Math.min(w1.word.length, featuredLen - 1))
      if (w1.word[rIdx] !== br.word[0]) continue
      const w2 = featuredPool.find(
        (p) =>
          p.word !== w1.word &&
          p.word !== br.word &&
          p.word.length > rIdx &&
          p.word[rIdx] === br.word[br.word.length - 1],
      )
      if (!w2) continue
      const w3 = featuredPool.find(
        (p) =>
          p.word !== w1.word &&
          p.word !== w2.word &&
          p.word !== br.word &&
          p.word.length <= cols - 2 * pSize,
      )
      if (!w3) continue
      place(w1, pSize, leftCol, 'down', true, 0, 0)
      place(w2, pSize, rightCol, 'down', true, 1, 0)
      place(br, pSize + rIdx, leftCol, 'across', false, undefined, 2)
      place(w3, bottomRow, pSize, 'across', true, 2, 0)
      seeded = true
      break
    }
    if (seeded) break
  }
  if (!seeded) return null

  // Fase 1: Pokémon completos primero (máximo protagonismo Pokémon).
  for (let pass = 0; pass < 4; pass++) {
    for (const entry of pokes) {
      if (used.has(entry.word)) continue
      let best: { r: number; c: number; dir: Direction; score: number; crossings: number } | null = null
      for (const placed of draftWords) {
        const dir: Direction = placed.direction === 'across' ? 'down' : 'across'
        for (let i = 0; i < placed.entry.word.length; i++) {
          for (let j = 0; j < entry.word.length; j++) {
            if (placed.entry.word[i] !== entry.word[j]) continue
            const r = dir === 'down' ? placed.row - j : placed.row + i
            const c = dir === 'down' ? placed.col + i : placed.col - j
            const ok = canPlace(entry.word, r, c, dir, false)
            if (!ok || ok.crossings < (pass === 0 ? 2 : 1) || ok.newCells === 0) continue
            const score = ok.crossings * 25 + ok.newCells * 4
            if (!best || score > best.score) {
              best = { r, c, dir, score, crossings: ok.crossings }
            }
          }
        }
      }
      if (best) {
        place(entry, best.r, best.c, best.dir, false, undefined, best.crossings)
      }
    }
  }

  // Fase 2: Términos 100% del universo Pokémon (siglas MT/MO/PS/PP, personajes,
  // bayas, objetos, ciudades, regiones y ataques) para rellenar los huecos restantes.
  const pokeUniverseExtras = [...pokeShorts, ...extras]
  for (let pass = 0; pass < 3; pass++) {
    for (const entry of pokeUniverseExtras) {
      if (used.has(entry.word)) continue
      let best: { r: number; c: number; dir: Direction; score: number; crossings: number } | null = null
      for (const placed of draftWords) {
        const dir: Direction = placed.direction === 'across' ? 'down' : 'across'
        for (let i = 0; i < placed.entry.word.length; i++) {
          for (let j = 0; j < entry.word.length; j++) {
            if (placed.entry.word[i] !== entry.word[j]) continue
            const r = dir === 'down' ? placed.row - j : placed.row + i
            const c = dir === 'down' ? placed.col + i : placed.col - j
            const ok = canPlace(entry.word, r, c, dir, false)
            if (!ok || ok.newCells === 0) continue
            const score = ok.crossings * 20 + ok.newCells * 6
            if (!best || score > best.score) {
              best = { r, c, dir, score, crossings: ok.crossings }
            }
          }
        }
      }
      if (!best && pass === 2) {
        for (let r = 0; r < rows && !best; r++) {
          for (let c = 0; c < cols && !best; c++) {
            for (const dir of ['across', 'down'] as const) {
              const ok = canPlace(entry.word, r, c, dir, false)
              if (ok && ok.newCells >= 2) {
                best = { r, c, dir, score: ok.newCells, crossings: ok.crossings }
                break
              }
            }
          }
        }
      }
      if (best) {
        place(entry, best.r, best.c, best.dir, false, undefined, best.crossings)
      }
    }
  }

  // Materializar celdas, palabras y bloques de artwork en el Puzzle final.
  const grid: (BoardCell | null)[][] = Array.from({ length: rows }, () => Array<BoardCell | null>(cols).fill(null))
  for (const p of photoSpecs) {
    for (let r = p.row; r < p.row + p.rowSpan; r++) {
      for (let c = p.col; c < p.col + p.colSpan; c++) {
        grid[r][c] = { type: 'photo', photoId: p.id }
      }
    }
  }

  const words: PlacedWord[] = draftWords.map((dw, id) => {
    const dr = dw.direction === 'down' ? 1 : 0
    const dc = dw.direction === 'across' ? 1 : 0
    const clue = makeClueFor(dw.entry, id, difficulty)
    // En Pokémon y en micro-pistas (1–3 letras) NO se muestran letras de ayuda.
    const hidePattern = dw.entry.category === 'pokemon' || dw.entry.category === 'micro'
    const maxReveal = DIFFICULTY_REVEAL[difficulty][clue.kind === 'sprite' ? 'sprite' : 'text']
    const pattern = hidePattern ? '' : cluePattern(dw.entry.word, 'full', maxReveal)
    if (pattern) clue.pattern = pattern
    return {
      id,
      entry: dw.entry,
      word: dw.entry.word,
      row: dw.row,
      col: dw.col,
      direction: dw.direction,
      number: 0,
      clue,
      clueRow: dw.row - dr,
      clueCol: dw.col - dc,
      kind: 'full',
      pattern,
      featured: dw.featured,
      ...(dw.photoId !== undefined ? { photoId: dw.photoId } : {}),
    }
  })

  const ordered = [...words].sort((a, b) => a.row - b.row || a.col - b.col)
  ordered.forEach((w, idx) => {
    w.number = idx + 1
  })

  for (const w of words) {
    for (const [idx, cell] of wordCells(w).entries()) {
      const existing = grid[cell.row]?.[cell.col]
      if (isLetterCell(existing)) {
        if (!existing.wordIds.includes(w.id)) existing.wordIds.push(w.id)
        if (w.featured) existing.featured = true
        if (idx === 0 && existing.number === undefined) existing.number = w.number
      } else {
        grid[cell.row][cell.col] = {
          type: 'letter',
          letter: cell.letter,
          wordIds: [w.id],
          ...(idx === 0 ? { number: w.number } : {}),
          ...(w.featured ? { featured: true } : {}),
        }
      }
    }
  }

  for (const w of words) {
    if (w.photoId !== undefined) continue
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

  const photoBlocks: PhotoBlock[] = photoSpecs.map((spec) => {
    if (spec.decorative) {
      return {
        id: spec.id,
        wordId: -1,
        row: spec.row,
        col: spec.col,
        rowSpan: spec.rowSpan,
        colSpan: spec.colSpan,
        direction: spec.direction,
        arrowRow: -1,
        arrowCol: -1,
        artworkUrl: '',
        spriteUrl: '',
        decorative: true,
      }
    }
    const w = words.find((x) => x.photoId === spec.id)!
    return {
      id: spec.id,
      wordId: w.id,
      row: spec.row,
      col: spec.col,
      rowSpan: spec.rowSpan,
      colSpan: spec.colSpan,
      direction: spec.direction,
      arrowRow: spec.arrowRow,
      arrowCol: spec.arrowCol,
      artworkUrl: getOfficialArtworkUrl(w.entry),
      spriteUrl: w.entry.spriteUrl,
    }
  })

  const puzzle: Puzzle = {
    size: rows,
    cols,
    bounds: { minRow: 0, maxRow: rows - 1, minCol: 0, maxCol: cols - 1 },
    cells: grid,
    words,
    photoBlocks,
    templateName: preset.name,
  }

  const mainWords = words.filter((w) => w.entry.category !== 'micro')
  const pokeCount = mainWords.filter((w) => w.entry.category === 'pokemon').length
  return {
    puzzle,
    mainWordsCount: mainWords.length,
    wordsCount: words.length,
    crossingsTotal,
    pokemonRatio: mainWords.length > 0 ? pokeCount / mainWords.length : 0,
    fill: fillRatio(puzzle),
    photosCount: photoBlocks.length,
  }
}

/** Proporción de casillas del tablero ocupadas por letra, pista o bloque de foto. */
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

/** Valida todas las reglas del Autodefinido Pokémon. Lista vacía = válido. */
export function validatePuzzle(puzzle: Puzzle): string[] {
  const errors: string[] = []
  const rows = puzzle.size
  const cols = puzzle.cols ?? puzzle.size

  // 1. Cada tramo máximo de letras (largo >= 2) debe ser una palabra registrada.
  const wordKeys = new Set(puzzle.words.map((w) => `${w.direction}:${w.row},${w.col}:${w.word.length}`))
  for (let r = 0; r < rows; r++) {
    let c = 0
    while (c < cols) {
      if (!isLetterCell(puzzle.cells[r]?.[c])) {
        c++
        continue
      }
      const start = c
      while (c < cols && isLetterCell(puzzle.cells[r]?.[c])) c++
      if (c - start >= 2 && !wordKeys.has(`across:${r},${start}:${c - start}`)) {
        errors.push(`Tramo horizontal en fila ${r} (largo ${c - start}) sin palabra registrada.`)
      }
    }
  }
  for (let c = 0; c < cols; c++) {
    let r = 0
    while (r < rows) {
      if (!isLetterCell(puzzle.cells[r]?.[c])) {
        r++
        continue
      }
      const start = r
      while (r < rows && isLetterCell(puzzle.cells[r]?.[c])) r++
      if (r - start >= 2 && !wordKeys.has(`down:${start},${c}:${r - start}`)) {
        errors.push(`Tramo vertical en columna ${c} (largo ${r - start}) sin palabra registrada.`)
      }
    }
  }

  // 2. Cada palabra debe ser completa, tener pista (o foto) válida y coincidir con la grilla.
  const clueOwner = new Map<string, Direction[]>()
  for (const w of puzzle.words) {
    if (w.word !== w.entry.word) {
      errors.push(`La palabra ${w.word} no coincide con el nombre completo ${w.entry.word}.`)
    }
    if (w.entry.category !== 'micro' && w.word.length < 3) {
      errors.push(`La palabra ${w.word} tiene menos de 3 letras.`)
    }
    if (w.word.length < 1) {
      errors.push(`Palabra vacía.`)
    }
    for (const cell of wordCells(w)) {
      const g = puzzle.cells[cell.row]?.[cell.col]
      if (!isLetterCell(g) || g.letter !== cell.letter) {
        errors.push(`Letra inconsistente de ${w.word} en (${cell.row},${cell.col}).`)
      }
    }

    if (w.photoId !== undefined) {
      const photo = puzzle.photoBlocks?.find((p) => p.id === w.photoId)
      if (!photo || photo.wordId !== w.id) {
        errors.push(`La palabra protagonista ${w.word} no tiene su bloque de foto asociado.`)
      }
    } else {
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
    }

    const clueText = `${w.clue.text ?? ''}`.toUpperCase()
    const display = w.entry.displayName.toUpperCase()
    if (
      w.word.length >= 3 &&
      (clueText.includes(display) || (w.word.length >= 4 && clueText.replace(/\s+/g, '').includes(w.word)))
    ) {
      errors.push(`La pista de ${w.word} revela el nombre de la respuesta.`)
    }

    const pattern = w.pattern ?? w.clue.pattern ?? ''
    if (pattern) {
      if (pattern.length !== w.word.length) {
        errors.push(`El patrón de ${w.word} no tiene el mismo largo que la palabra (${pattern.length} vs ${w.word.length}).`)
      }
      const bare = pattern.replace(/_/g, '')
      if (bare === w.entry.word || bare === display) {
        errors.push(`El patrón de ${w.word} revela el nombre completo.`)
      }
    }
  }

  return errors
}

/** Genera un Autodefinido Pokémon válido, rápido y con ~85% Pokémon completos. */
export function generatePuzzle(
  pool: WordEntry[],
  difficulty: Difficulty = 'facil',
  _targetCount = 10,
): Puzzle {
  const fullPool = pool.filter((w) => !w.isAbbrev && w.category !== 'micro')
  const pokes = fullPool.filter((w) => w.category === 'pokemon')
  const extras = fullPool.filter((w) => w.category !== 'pokemon')
  const pokeShorts = getPokemonShortExtras()

  let best: DraftResult | null = null
  let bestScore = -1

  const evaluate = (res: DraftResult | null): void => {
    if (!res) return
    const errors = validatePuzzle(res.puzzle)
    if (errors.length > 0) return
    const pokeCount = res.puzzle.words.filter((w) => w.entry.category === 'pokemon').length
    const score = res.fill * 200 + pokeCount * 16 + res.crossingsTotal * 5
    if (score > bestScore) {
      bestScore = score
      best = res
    }
  }

  // En Difícil siempre usamos 13×13 con esquinas 2×2 (el tablero más grande,
  // donde caben los 1.024 Pokémon). En Fácil y Medio rotamos los 3 presets.
  const chosenPreset =
    difficulty === 'dificil'
      ? DIFICIL_PRESET
      : BOARD_PRESETS[Math.floor(Math.random() * BOARD_PRESETS.length)]

  for (let attempt = 0; attempt < 90; attempt++) {
    evaluate(buildAutodefinidoAttempt(pokes, extras, pokeShorts, difficulty, chosenPreset, true))
  }

  if (!best) {
    const fallbacks = difficulty === 'dificil' ? [BOARD_PRESETS[2], ...BOARD_PRESETS] : BOARD_PRESETS
    for (const fallbackPreset of fallbacks) {
      for (let attempt = 0; attempt < 30; attempt++) {
        evaluate(buildAutodefinidoAttempt(pokes, extras, pokeShorts, difficulty, fallbackPreset, true))
      }
      if (best) break
    }
  }

  if (!best) {
    throw new Error('No se pudo generar el Autodefinido Pokémon con estas palabras.')
  }
  return (best as DraftResult).puzzle
}
