/**
 * game.ts — Estado del juego, puntos, mazo, pistas e historial.
 *
 * Reglas (inspiradas en la dinámica observada en Crossword Master,
 * reimplementadas con código propio):
 * - El mazo tiene exactamente 5 cartas. Se arrastran (o se tocan)
 *   a una casilla y quedan PROVISORIAS: no suman puntos todavía,
 *   se ven en gris con borde punteado y se pueden devolver al mazo
 *   antes de validar.
 * - Validar revisa las provisorias: cada letra correcta suma 1
 *   punto (+ bonus igual a la longitud si con eso se completa una
 *   palabra); cada letra incorrecta RESTA 1 punto (el puntaje no
 *   baja de 0) y esa letra vuelve al mazo. Las correctas quedan
 *   fijas (azules) y ya no se pueden mover.
 * - Pasar cede el turno: el oponente suma 2 y las provisorias
 *   vuelven al mazo sin puntos ni castigo.
 * - Una pista (Hint) revela una letra: esa letra no suma punto, pero
 *   la palabra completada sí da su bonus.
 * - Sin límite de tiempo. Autoguardado en localStorage e historial
 *   local de partidas. Sin publicidad, sin login, sin tracking.
 */
import {
  cellKey,
  cluePattern,
  cortadaPattern,
  fixedWordCells,
  wordCells,
  wordFixedLength,
  type Difficulty,
  type PlacedWord,
  type Puzzle,
} from './crossword'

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
  /** Letras PROVISORIAS (colocadas pero sin validar): "fila,columna" -> letra.
      No suman puntos, se ven en gris y se pueden devolver al mazo. */
  pending: Record<string, string>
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
  /** Dificultad con la que se generó el tablero (tamaño). Las
      partidas viejas no la tienen: se normalizan a 'medio'. */
  difficulty: Difficulty
}

export const SAVE_KEY = 'poke-crossword:save:v8'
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

export function createGame(puzzle: Puzzle, generation: number, difficulty: Difficulty = 'medio'): GameState {
  const filled: Record<string, string> = {}
  return {
    puzzle,
    filled,
    pending: {},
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
    message: 'Arrastrá una carta a una casilla, o tocá una carta y después una casilla. Después apretá Validar.',
    finished: false,
    startedAt: new Date().toISOString(),
    generation,
    difficulty,
  }
}

/** Palabras que contienen la celda (fila, columna). */
export function wordsAt(puzzle: Puzzle, row: number, col: number): PlacedWord[] {
  return puzzle.words.filter((w) =>
    wordCells(w).some((c) => c.row === row && c.col === col),
  )
}

/** ¿Está completa esta palabra con las letras colocadas? Una
    palabra recortada se completa con sus LETRAS FIJAS: la
    casilla comodín no hace falta (se valida como parte de la
    palabra que la cruza). */
export function isWordComplete(word: PlacedWord, filled: Record<string, string>): boolean {
  return fixedWordCells(word).every((c) => filled[cellKey(c.row, c.col)] === c.letter)
}

export interface PlaceResult {
  state: GameState
  ok: boolean
  message: string
}

/** Coloca una letra del mazo en una celda. Solo acepta la letra correcta.
    LEGADO: la UI ya no lo usa (ahora se coloca provisorio con
    placePending y se puntúa con validatePending). Queda exportado
    por compatibilidad y para tests viejos. */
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
      // Sin bonus para palabras de 1 letra (ver validatePending).
      // El bonus es la cantidad de LETRAS FIJAS: la casilla
      // comodín no da puntos por sí misma como letra del recorte.
      const fixed = wordFixedLength(word)
      if (fixed >= 2) score += fixed
    }
  }
  const finished = completedWordIds.length === state.puzzle.words.length
  const message = finished
    ? `¡Partida completa! Puntaje final: ${score}.`
    : completedNow.length > 0
      ? `¡Palabra completa: ${completedNow[0].entry.displayName}! +${wordFixedLength(completedNow[0])} puntos extra.`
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

/** Rellena el mazo hasta DECK_SIZE con letras que faltan, sin
    duplicar las que ya están en el mazo. */
export function refillDeck(puzzle: Puzzle, filled: Record<string, string>, deck: string[]): string[] {
  const pool = remainingLetters(puzzle, filled)
  for (const letter of deck) {
    const i = pool.indexOf(letter)
    if (i >= 0) pool.splice(i, 1)
  }
  return [...deck, ...shuffle(pool).slice(0, Math.max(0, DECK_SIZE - deck.length))]
}

/** Devuelve las letras provisorias al mazo, sin puntos ni castigo. */
export function returnPending(state: GameState): GameState {
  const pending = state.pending ?? {}
  const letters = Object.values(pending)
  if (letters.length === 0) return state
  return { ...state, pending: {}, deck: [...state.deck, ...letters] }
}

/** Coloca una carta del mazo en una casilla de forma PROVISORIA.
    No suma puntos todavía: la revisión se hace en validatePending.
    La carta sale del mazo hasta que se valide o se devuelva. */
export function placePending(
  state: GameState,
  row: number,
  col: number,
  deckIndex: number,
): PlaceResult {
  if (state.finished) return { state, ok: false, message: 'La partida ya terminó.' }
  const cell = state.puzzle.cells[row]?.[col]
  if (!cell || cell.type !== 'letter')
    return { state, ok: false, message: 'Esa casilla es una pista, no una letra. Arrastrá a una casilla blanca.' }
  const key = cellKey(row, col)
  const pending = state.pending ?? {}
  if (state.filled[key]) return { state, ok: false, message: 'Esa casilla ya tiene una letra validada.' }
  if (pending[key]) return { state, ok: false, message: 'Esa casilla ya tiene una letra provisoria.' }
  const letter = state.deck[deckIndex]
  if (letter === undefined) return { state, ok: false, message: 'Esa carta no está en el mazo.' }

  const deck = [...state.deck]
  deck.splice(deckIndex, 1)
  const next: GameState = {
    ...state,
    pending: { ...pending, [key]: letter },
    deck,
    selectedCell: { row, col },
    message: 'Letra provisoria. Apretá Validar para sumar puntos, o tocala para devolverla al mazo.',
  }
  return { state: next, ok: true, message: next.message }
}

/** Devuelve al mazo la letra provisoria de una casilla. */
export function removePending(state: GameState, row: number, col: number): GameState {
  const pending = state.pending ?? {}
  const key = cellKey(row, col)
  const letter = pending[key]
  if (!letter) return state
  const nextPending = { ...pending }
  delete nextPending[key]
  return {
    ...state,
    pending: nextPending,
    deck: [...state.deck, letter],
    message: 'Letra devuelta al mazo.',
  }
}

export interface ValidateResult {
  state: GameState
  correct: number
  wrong: number
  bonus: number
  completedWords: PlacedWord[]
}

/** Validar: recién acá se revisan las letras provisorias.
    - Correcta: +1 punto y queda fija en el tablero.
    - Incorrecta: −1 punto (el puntaje no baja de 0) y vuelve al mazo.
    - Si con las correctas se completa una palabra: bonus igual a su
      longitud, como ya existía. Después el mazo se rellena a 5. */
export function validatePending(state: GameState): ValidateResult {
  const empty: ValidateResult = { state, correct: 0, wrong: 0, bonus: 0, completedWords: [] }
  if (state.finished) return empty
  const pending = state.pending ?? {}
  const keys = Object.keys(pending)
  if (keys.length === 0) {
    return {
      ...empty,
      state: { ...state, message: 'No hay letras provisorias para validar. Arrastrá una carta al tablero.' },
    }
  }

  const filled = { ...state.filled }
  const returned: string[] = []
  let correct = 0
  let wrong = 0
  for (const key of keys) {
    const [row, col] = key.split(',').map(Number)
    const cell = state.puzzle.cells[row]?.[col]
    const letter = pending[key]
    if (cell?.type === 'letter' && cell.letter === letter) {
      filled[key] = letter
      correct++
    } else {
      wrong++
      returned.push(letter)
    }
  }

  let score = Math.max(0, state.score + correct - wrong)
  const completedWordIds = [...state.completedWordIds]
  const completedNow: PlacedWord[] = []
  let bonus = 0
  for (const word of state.puzzle.words) {
    if (!completedWordIds.includes(word.id) && isWordComplete(word, filled)) {
      completedWordIds.push(word.id)
      completedNow.push(word)
      // Las palabras de 1 letra (abreviatura de una inicial, p. ej. P
      // de Pikachu) se marcan completas pero NO dan bonus: si dieran,
      // cada letra correcta valdría +2 y una banda de 9 daría 27.
      // El bonus es la cantidad de LETRAS FIJAS: la casilla comodín
      // no da puntos por sí misma como letra del recorte, solo
      // cuenta cuando se valida la palabra que la cruza.
      const fixed = wordFixedLength(word)
      if (fixed >= 2) bonus += fixed
    }
  }
  score += bonus
  const finished = completedWordIds.length === state.puzzle.words.length
  const deck = refillDeck(state.puzzle, filled, [...state.deck, ...returned])

  const parts: string[] = []
  if (correct > 0) parts.push(`${correct} correcta${correct > 1 ? 's' : ''} (+${correct})`)
  if (wrong > 0) parts.push(`${wrong} incorrecta${wrong > 1 ? 's' : ''} (−${wrong})`)
  if (completedNow.length > 0)
    parts.push(
      bonus > 0
        ? `¡Palabra completa: ${completedNow.map((w) => w.entry.displayName).join(', ')}! +${bonus}`
        : `¡Palabra completa: ${completedNow.map((w) => w.entry.displayName).join(', ')}!`,
    )
  const message = finished
    ? `¡Partida completa! Puntaje final: ${score}.`
    : `Validado: ${parts.join(' · ')}.`

  const next: GameState = {
    ...state,
    filled,
    pending: {},
    deck,
    score,
    completedWordIds,
    finished,
    message,
  }
  return { state: next, correct, wrong, bonus, completedWords: completedNow }
}

/** Pista: revela una letra vacía de la palabra seleccionada (sin punto por esa letra). 1 uso por partida. */
export function useHint(state: GameState): GameState {
  if (state.finished) return state
  if ((state.hintUses ?? 1) <= 0) {
    return { ...state, message: 'Ya usaste la pista de esta partida.' }
  }
  // Las provisorias vuelven al mazo antes de revelar: la pista
  // trabaja sobre casillas vacías y no debe chocar con una letra
  // provisoria puesta en esa misma casilla.
  const base = returnPending(state)
  const word = base.puzzle.words.find((w) => w.id === base.selectedWordId) ?? base.puzzle.words[0]
  if (!word) return state
  // La pista revela una letra FIJA vacía: nunca la casilla
  // comodín (esa letra la deduce el jugador por el cruce).
  const empty = fixedWordCells(word).find((c) => !base.filled[cellKey(c.row, c.col)])
  if (!empty) return { ...state, message: 'Esa palabra ya está completa.' }

  const key = cellKey(empty.row, empty.col)
  const filled = { ...base.filled, [key]: empty.letter }
  const hinted = { ...base.hinted, [key]: true }
  const completedWordIds = [...base.completedWordIds]
  let score = base.score
  if (isWordComplete(word, filled) && !completedWordIds.includes(word.id)) {
    completedWordIds.push(word.id)
    // Sin bonus para palabras de 1 letra (ver validatePending).
    const fixed = wordFixedLength(word)
    if (fixed >= 2) score += fixed
  }
  const finished = completedWordIds.length === base.puzzle.words.length
  return {
    ...base,
    filled,
    hinted,
    score,
    completedWordIds,
    hintsUsed: base.hintsUsed + 1,
    hintUses: (base.hintUses ?? 1) - 1,
    finished,
    deck: drawDeck(base.puzzle, filled),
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
  // tablero (nunca el nombre): el sprite o el texto corto, más el
  // patrón con la mayoría de las letras ocultas (E___E, C________,
  // CHARIZAR_, CHARIZAR…).
  const clueText =
    word.clue?.kind === 'text'
      ? word.clue.text ?? ''
      : 'La pista es el sprite de su casilla azul.'
  const pattern = word.pattern ? ` ${word.pattern}` : ''
  return {
    ...state,
    wordHintUses: (state.wordHintUses ?? 1) - 1,
    selectedWordId: word.id,
    selectedCell: { row: word.row, col: word.col },
    message: `Palabra ${word.number}:${pattern} · ${clueText}`,
  }
}

/** Pasar: se cede el turno; el oponente virtual suma 2 puntos y las
    letras provisorias vuelven al mazo sin puntos ni castigo.
    Nota: a diferencia de antes, Pasar ya NO renueva el mazo con
    cartas nuevas: devolver las provisorias y a la vez descartar
    el mazo las haría desaparecer. El mazo queda como estaba
    antes de colocar las provisorias. Para cartas nuevas está
    Cambiar (1 uso). */
export function passTurn(state: GameState): GameState {
  if (state.finished) return state
  const base = returnPending(state)
  const hadPending = Object.keys(state.pending ?? {}).length > 0
  return {
    ...base,
    opponentScore: (base.opponentScore ?? 0) + 2,
    message: hadPending
      ? 'Pasaste el turno. Las letras provisorias volvieron al mazo. El oponente suma 2 puntos.'
      : 'Pasaste el turno. El oponente suma 2 puntos.',
  }
}

/** Cambiar: renueva las letras del mazo. 1 uso por partida. Las
    provisorias vuelven al mazo antes de renovarlo. */
export function swapDeck(state: GameState): GameState {
  if (state.finished) return state
  if ((state.swapUses ?? 1) <= 0) {
    return { ...state, message: 'Ya usaste Cambiar en esta partida.' }
  }
  const base = returnPending(state)
  return {
    ...base,
    swapUses: (base.swapUses ?? 1) - 1,
    deck: drawDeck(base.puzzle, base.filled),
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
        w.entry &&
        typeof w.entry.displayName === 'string' &&
        typeof w.entry.word === 'string' &&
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
    // Las provisorias se normalizan: solo valen las que están en
    // una casilla de letra vacía (sin letra validada). La clave
    // pasó a v4 por este campo nuevo; una partida v3 carga igual,
    // con provisorias vacías.
    const pending: Record<string, string> = {}
    for (const [key, letter] of Object.entries(parsed.pending ?? {})) {
      const [row, col] = key.split(',').map(Number)
      const cell = parsed.puzzle.cells[row]?.[col]
      if (
        cell?.type === 'letter' &&
        typeof letter === 'string' &&
        letter.length === 1 &&
        !parsed.filled?.[key]
      ) {
        pending[key] = letter
      }
    }
    // Palabras recortadas (v7) y cortadas (v8): las partidas viejas
    // no tienen `kind` ni `pattern`; se normalizan a palabra
    // completa con su patrón (nunca el nombre entero). Una cortada
    // sin `cutStart` válido es incompatible: se descarta la
    // partida, en vez de romper al validar.
    const words = parsed.puzzle.words.map((w) => {
      const kind =
        w.kind === 'truncated' || w.kind === 'wildcard' || w.kind === 'cortada' ? w.kind : ('full' as const)
      if (kind === 'cortada') {
        const cutStart = (w as PlacedWord).cutStart
        const okCut =
          Number.isInteger(cutStart) &&
          (cutStart as number) >= 0 &&
          (cutStart as number) + w.word.length <= w.entry.word.length &&
          w.entry.word.slice(cutStart as number, (cutStart as number) + w.word.length) === w.word
        if (!okCut) throw new Error('cortada sin cutStart válido')
        return {
          ...w,
          kind,
          pattern:
            typeof w.pattern === 'string'
              ? w.pattern
              : cortadaPattern(w.entry.word, cutStart as number, w.word.length),
        }
      }
      return {
        ...w,
        kind,
        pattern: typeof w.pattern === 'string' ? w.pattern : cluePattern(w.word, 'full'),
      }
    })
    return {
      ...parsed,
      // Tableros rectangulares (2026-12-12): las partidas viejas
      // (v8, cuadradas) no traen `cols`; se usa `cols = size`.
      puzzle: { ...parsed.puzzle, cols: parsed.puzzle.cols ?? parsed.puzzle.size, words },
      pending,
      opponentScore: parsed.opponentScore ?? 0,
      hintUses: parsed.hintUses ?? 1,
      wordHintUses: parsed.wordHintUses ?? 1,
      swapUses: parsed.swapUses ?? 1,
      plusUses: parsed.plusUses ?? 1,
      // La clave pasó a v8: las partidas v7 (sin cortadas) no se
      // cargan con esta clave; el fallback cubre cualquier guardado
      // sin dificultad, que se toma como 'medio'.
      difficulty:
        parsed.difficulty === 'facil' || parsed.difficulty === 'medio' || parsed.difficulty === 'dificil'
          ? parsed.difficulty
          : 'medio',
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
