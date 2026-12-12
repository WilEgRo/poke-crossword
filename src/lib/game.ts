/**
 * game.ts — Estado del juego, puntos, mazo, pistas e historial.
 *
 * Reglas (inspiradas en la dinámica observada en Crossword Master,
 * reimplementadas con código propio):
 * - 1 punto por cada letra correcta colocada por primera vez.
 * - Al completar una palabra, puntos extra iguales a su longitud.
 * - El mazo tiene 5 letras, sacadas de las letras que todavía faltan.
 * - Una pista (Hint) revela una letra: esa letra no suma punto, pero
 *   la palabra completada sí da su bonus.
 * - Sin límite de tiempo. Autoguardado en localStorage e historial
 *   local de partidas. Sin publicidad, sin login, sin tracking.
 */
import { cellKey, wordCells, type PlacedWord, type Puzzle } from './crossword'

export interface HistoryEntry {
  id: string
  date: string
  score: number
  wordsCompleted: number
  totalWords: number
  generation: number
  hintsUsed: number
}

export interface GameState {
  puzzle: Puzzle
  /** Letras colocadas por el jugador: "fila,columna" -> letra. */
  filled: Record<string, string>
  /** Celdas reveladas con pista: no suman punto por letra. */
  hinted: Record<string, boolean>
  deck: string[]
  score: number
  /** Puntaje del oponente virtual (sube cuando se pasa el turno). */
  opponentScore: number
  completedWordIds: number[]
  hintsUsed: number
  /** Usos restantes (1 por partida, como las insignias de la interfaz). */
  hintUses: number
  wordHintUses: number
  swapUses: number
  plusUses: number
  selectedWordId: number | null
  selectedCell: { row: number; col: number } | null
  message: string
  finished: boolean
  startedAt: string
  generation: number
}

export const SAVE_KEY = 'poke-crossword:save:v3'
export const HISTORY_KEY = 'poke-crossword:history:v1'
export const DECK_SIZE = 5

function shuffle<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/** Todas las letras correctas que todavía faltan por colocar. */
export function remainingLetters(puzzle: Puzzle, filled: Record<string, string>): string[] {
  const letters: string[] = []
  for (const word of puzzle.words) {
    for (const cell of wordCells(word)) {
      const key = cellKey(cell.row, cell.col)
      if (!filled[key]) letters.push(cell.letter)
    }
  }
  return letters
}

/** Saca hasta 5 letras del mazo de las que faltan. */
export function drawDeck(puzzle: Puzzle, filled: Record<string, string>): string[] {
  return shuffle(remainingLetters(puzzle, filled)).slice(0, DECK_SIZE)
}

export function createGame(puzzle: Puzzle, generation: number): GameState {
  const filled: Record<string, string> = {}
  return {
    puzzle,
    filled,
    hinted: {},
    deck: drawDeck(puzzle, filled),
    score: 0,
    opponentScore: 0,
    completedWordIds: [],
    hintsUsed: 0,
    hintUses: 1,
    wordHintUses: 1,
    swapUses: 1,
    plusUses: 1,
    selectedWordId: puzzle.words[0]?.id ?? null,
    selectedCell: null,
    message: 'Tocá una casilla y después una letra del mazo.',
    finished: false,
    startedAt: new Date().toISOString(),
    generation,
  }
}

/** Palabras que contienen la celda (fila, columna). */
export function wordsAt(puzzle: Puzzle, row: number, col: number): PlacedWord[] {
  return puzzle.words.filter((w) =>
    wordCells(w).some((c) => c.row === row && c.col === col),
  )
}

/** ¿Está completa esta palabra con las letras colocadas? */
export function isWordComplete(word: PlacedWord, filled: Record<string, string>): boolean {
  return wordCells(word).every((c) => filled[cellKey(c.row, c.col)] === c.letter)
}

export interface PlaceResult {
  state: GameState
  ok: boolean
  message: string
}

/** Coloca una letra del mazo en una celda. Solo acepta la letra correcta. */
export function placeLetter(state: GameState, row: number, col: number, letter: string): PlaceResult {
  if (state.finished) return { state, ok: false, message: 'La partida ya terminó.' }
  const cell = state.puzzle.cells[row]?.[col]
  if (!cell || cell.type !== 'letter')
    return { state, ok: false, message: 'Esa casilla es una pista, no una letra. Tocá una casilla blanca.' }
  const key = cellKey(row, col)
  if (state.filled[key]) return { state, ok: false, message: 'Esa casilla ya tiene una letra.' }
  if (cell.letter !== letter) {
    const message = `La letra ${letter} no va en esa casilla. Probá con otra.`
    return { state: { ...state, message }, ok: false, message }
  }
  const deckIndex = state.deck.indexOf(letter)
  if (deckIndex < 0) return { state, ok: false, message: 'Esa letra no está en el mazo.' }

  const filled = { ...state.filled, [key]: letter }
  const deck = [...state.deck]
  deck.splice(deckIndex, 1)
  const refill = shuffle(remainingLetters(state.puzzle, filled)).slice(0, DECK_SIZE - deck.length)
  const newDeck = [...deck, ...refill]

  let score = state.score + 1
  const completedWordIds = [...state.completedWordIds]
  const completedNow: PlacedWord[] = []
  for (const word of state.puzzle.words) {
    if (!completedWordIds.includes(word.id) && isWordComplete(word, filled)) {
      completedWordIds.push(word.id)
      completedNow.push(word)
      score += word.word.length
    }
  }
  const finished = completedWordIds.length === state.puzzle.words.length
  const message = finished
    ? `¡Partida completa! Puntaje final: ${score}.`
    : completedNow.length > 0
      ? `¡Palabra completa: ${completedNow[0].pokemon.displayName}! +${completedNow[0].word.length} puntos extra.`
      : 'Bien, +1 punto.'

  const next: GameState = {
    ...state,
    filled,
    deck: newDeck,
    score,
    completedWordIds,
    finished,
    message,
    selectedCell: { row, col },
  }
  return { state: next, ok: true, message }
}

/** Pista: revela una letra vacía de la palabra seleccionada (sin punto por esa letra). 1 uso por partida. */
export function useHint(state: GameState): GameState {
  if (state.finished) return state
  if ((state.hintUses ?? 1) <= 0) {
    return { ...state, message: 'Ya usaste la pista de esta partida.' }
  }
  const word = state.puzzle.words.find((w) => w.id === state.selectedWordId) ?? state.puzzle.words[0]
  if (!word) return state
  const empty = wordCells(word).find((c) => !state.filled[cellKey(c.row, c.col)])
  if (!empty) return { ...state, message: 'Esa palabra ya está completa.' }

  const key = cellKey(empty.row, empty.col)
  const filled = { ...state.filled, [key]: empty.letter }
  const hinted = { ...state.hinted, [key]: true }
  const completedWordIds = [...state.completedWordIds]
  let score = state.score
  if (isWordComplete(word, filled) && !completedWordIds.includes(word.id)) {
    completedWordIds.push(word.id)
    score += word.word.length
  }
  const finished = completedWordIds.length === state.puzzle.words.length
  return {
    ...state,
    filled,
    hinted,
    score,
    completedWordIds,
    hintsUsed: state.hintsUsed + 1,
    hintUses: (state.hintUses ?? 1) - 1,
    finished,
    deck: drawDeck(state.puzzle, filled),
    message: finished
      ? `¡Partida completa! Puntaje final: ${score}.`
      : `Pista: se reveló una letra de la palabra ${word.number}.`,
  }
}

/** Palabra: muestra la pista completa de la palabra seleccionada. 1 uso por partida. */
export function useWordHint(state: GameState): GameState {
  if (state.finished) return state
  if ((state.wordHintUses ?? 1) <= 0) {
    return { ...state, message: 'Ya usaste la pista de palabra de esta partida.' }
  }
  const word = state.puzzle.words.find((w) => w.id === state.selectedWordId) ?? state.puzzle.words[0]
  if (!word) return state
  // La pista de palabra muestra LA MISMA pista que la casilla del
  // tablero (nunca el nombre): el sprite o el texto corto.
  const clueText =
    word.clue?.kind === 'text'
      ? word.clue.text ?? ''
      : 'La pista es el sprite de su casilla azul.'
  return {
    ...state,
    wordHintUses: (state.wordHintUses ?? 1) - 1,
    selectedWordId: word.id,
    selectedCell: { row: word.row, col: word.col },
    message: `Palabra ${word.number}: ${clueText}`,
  }
}

/** Pasar: se cede el turno; el oponente virtual suma 2 puntos y se renueva el mazo. */
export function passTurn(state: GameState): GameState {
  if (state.finished) return state
  return {
    ...state,
    opponentScore: (state.opponentScore ?? 0) + 2,
    deck: drawDeck(state.puzzle, state.filled),
    message: 'Pasaste el turno. El oponente suma 2 puntos.',
  }
}

/** Cambiar: renueva las letras del mazo. 1 uso por partida. */
export function swapDeck(state: GameState): GameState {
  if (state.finished) return state
  if ((state.swapUses ?? 1) <= 0) {
    return { ...state, message: 'Ya usaste Cambiar en esta partida.' }
  }
  return {
    ...state,
    swapUses: (state.swapUses ?? 1) - 1,
    deck: drawDeck(state.puzzle, state.filled),
    message: 'Mazo cambiado.',
  }
}

/** Botón +: agrega una letra más al mazo. 1 uso por partida. */
export function addLetterToDeck(state: GameState): GameState {
  if (state.finished) return state
  if ((state.plusUses ?? 1) <= 0) {
    return { ...state, message: 'Ya usaste el + de esta partida.' }
  }
  const extra = shuffle(remainingLetters(state.puzzle, state.filled)).slice(0, 1)
  if (extra.length === 0) return { ...state, message: 'No quedan letras por agregar.' }
  return {
    ...state,
    plusUses: (state.plusUses ?? 1) - 1,
    deck: [...state.deck, ...extra],
    message: 'Se agregó una letra al mazo.',
  }
}

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state))
  } catch {
    // Sin almacenamiento: la partida sigue en memoria.
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as GameState
    if (!parsed?.puzzle?.words?.length) return null
    // Las partidas guardadas de versiones anteriores no tienen
    // `clue` en las palabras (formato anterior al tablero
    // escandinavo). Si falta, la partida es incompatible: se
    // descarta y se empieza una nueva, en vez de romper en
    // App.tsx al leer `selectedWord.clue.kind`.
    const valid = parsed.puzzle.words.every(
      (w) =>
        w &&
        typeof w.word === 'string' &&
        w.pokemon &&
        typeof w.pokemon.displayName === 'string' &&
        w.clue &&
        (w.clue.kind === 'sprite' || w.clue.kind === 'text') &&
        Number.isFinite(w.clueRow) &&
        Number.isFinite(w.clueCol) &&
        Array.isArray(parsed.puzzle.cells),
    )
    if (!valid) {
      try {
        localStorage.removeItem(SAVE_KEY)
      } catch {
        // Nada que limpiar.
      }
      return null
    }
    // Partidas guardadas del MVP anterior no tienen estos campos.
    return {
      ...parsed,
      opponentScore: parsed.opponentScore ?? 0,
      hintUses: parsed.hintUses ?? 1,
      wordHintUses: parsed.wordHintUses ?? 1,
      swapUses: parsed.swapUses ?? 1,
      plusUses: parsed.plusUses ?? 1,
    }
  } catch {
    return null
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY)
  } catch {
    // Nada que limpiar.
  }
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as HistoryEntry[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function recordHistory(state: GameState): HistoryEntry[] {
  const entry: HistoryEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date: new Date().toISOString(),
    score: state.score,
    wordsCompleted: state.completedWordIds.length,
    totalWords: state.puzzle.words.length,
    generation: state.generation,
    hintsUsed: state.hintsUsed,
  }
  const history = [entry, ...loadHistory()].slice(0, 20)
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
  } catch {
    // Sin almacenamiento: el historial queda en memoria de la sesión.
  }
  return history
}
