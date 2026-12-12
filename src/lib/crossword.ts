/**
 * crossword.ts — Generador de crucigramas simple (código propio).
 *
 * Estrategia: se eligen 5-7 palabras (nombres de Pokémon), se coloca
 * la primera en horizontal en el centro de una cuadrícula de 10x10 y
 * las demás se cruzan donde compartan una letra, en dirección
 * perpendicular. Se reintenta varias veces y se queda el mejor intento
 * (más palabras colocadas). No se copia ningún generador del original:
 * es un algoritmo propio, sencillo y documentado.
 */
import type { PokemonInfo } from './pokemon'

export type Direction = 'across' | 'down'

export interface PlacedWord {
  id: number
  pokemon: PokemonInfo
  word: string
  row: number
  col: number
  direction: Direction
  number: number
}

export interface Cell {
  letter: string
  wordIds: number[]
  number?: number
}

export interface Puzzle {
  size: number
  cells: (Cell | null)[][]
  words: PlacedWord[]
}

export const GRID_SIZE = 10

function shuffle<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function emptyGrid(size: number): (Cell | null)[][] {
  return Array.from({ length: size }, () => Array<Cell | null>(size).fill(null))
}

/** ¿Se puede colocar `word` en (row, col) con `direction` sin chocar? */
function canPlace(
  grid: (Cell | null)[][],
  word: string,
  row: number,
  col: number,
  direction: Direction,
): { crossings: number } | null {
  const size = grid.length
  const dr = direction === 'down' ? 1 : 0
  const dc = direction === 'across' ? 1 : 0
  const endRow = row + dr * (word.length - 1)
  const endCol = col + dc * (word.length - 1)
  if (row < 0 || col < 0 || endRow >= size || endCol >= size) return null

  // La celda anterior y la posterior al tramo deben estar vacías.
  const beforeRow = row - dr
  const beforeCol = col - dc
  if (beforeRow >= 0 && beforeCol >= 0 && grid[beforeRow][beforeCol]) return null
  const afterRow = endRow + dr
  const afterCol = endCol + dc
  if (afterRow < size && afterCol < size && grid[afterRow][afterCol]) return null

  let crossings = 0
  for (let i = 0; i < word.length; i++) {
    const r = row + dr * i
    const c = col + dc * i
    const cell = grid[r][c]
    if (cell) {
      if (cell.letter !== word[i]) return null
      crossings++
      continue
    }
    // Sin cruces laterales: no puede haber letras pegadas en paralelo.
    const side1Row = r + (direction === 'across' ? -1 : 0)
    const side1Col = c + (direction === 'across' ? 0 : -1)
    const side2Row = r + (direction === 'across' ? 1 : 0)
    const side2Col = c + (direction === 'across' ? 0 : 1)
    if (side1Row >= 0 && side1Col >= 0 && grid[side1Row][side1Col]) return null
    if (side2Row < size && side2Col < size && grid[side2Row][side2Col]) return null
  }
  return { crossings }
}

function placeWord(
  grid: (Cell | null)[][],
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
    const existing = grid[r][c]
    if (existing) {
      if (!existing.wordIds.includes(wordId)) existing.wordIds.push(wordId)
    } else {
      grid[r][c] = { letter: word[i], wordIds: [wordId] }
    }
  }
}

function tryBuild(pool: PokemonInfo[], targetCount: number, size: number): Puzzle | null {
  const grid = emptyGrid(size)
  const words: PlacedWord[] = []
  const chosen = shuffle(pool).filter((p) => p.name.length >= 4 && p.name.length <= size)
  if (chosen.length === 0) return null

  const first = chosen[0]
  const startRow = Math.floor(size / 2)
  const startCol = Math.max(0, Math.floor((size - first.name.length) / 2))
  placeWord(grid, first.name, startRow, startCol, 'across', 0)
  words.push({ id: 0, pokemon: first, word: first.name, row: startRow, col: startCol, direction: 'across', number: 0 })

  for (let idx = 1; idx < chosen.length && words.length < targetCount; idx++) {
    const pokemon = chosen[idx]
    const word = pokemon.name
    const candidates: Array<{ row: number; col: number; direction: Direction; crossings: number }> = []
    for (const placed of words) {
      for (let i = 0; i < placed.word.length; i++) {
        for (let j = 0; j < word.length; j++) {
          if (placed.word[i] !== word[j]) continue
          const direction: Direction = placed.direction === 'across' ? 'down' : 'across'
          const row = placed.direction === 'across' ? placed.row - j : placed.row + i - j
          const col = placed.direction === 'across' ? placed.col + i - j : placed.col - j
          // Para 'down': la letra j de la palabra va en (placed.row + i, placed.col)
          const r = direction === 'down' ? placed.row + i - j : placed.row + i - j
          const c = direction === 'down' ? placed.col : placed.col + i - j
          void row
          void col
          const ok = canPlace(grid, word, r, c, direction)
          if (ok && ok.crossings >= 1) candidates.push({ row: r, col: c, direction, crossings: ok.crossings })
        }
      }
    }
    if (candidates.length === 0) continue
    const best = shuffle(candidates).sort((a, b) => b.crossings - a.crossings)[0]
    const id = words.length
    placeWord(grid, word, best.row, best.col, best.direction, id)
    words.push({ id, pokemon, word, row: best.row, col: best.col, direction: best.direction, number: 0 })
  }

  if (words.length < 4) return null

  // Numeración en orden de lectura (arriba a abajo, izquierda a derecha).
  const starts = [...words].sort((a, b) => a.row - b.row || a.col - b.col)
  starts.forEach((w, i) => {
    w.number = i + 1
  })
  for (const w of words) {
    const cell = grid[w.row][w.col]
    if (cell) cell.number = w.number
  }
  return { size, cells: grid, words }
}

/** Genera un crucigrama con 5-7 Pokémon; reintenta y se queda el mejor. */
export function generatePuzzle(pool: PokemonInfo[], targetCount = 6): Puzzle {
  let best: Puzzle | null = null
  for (let attempt = 0; attempt < 200; attempt++) {
    const candidate = tryBuild(pool, targetCount, GRID_SIZE)
    if (!candidate) continue
    if (!best || candidate.words.length > best.words.length) best = candidate
    if (best.words.length >= targetCount) break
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
