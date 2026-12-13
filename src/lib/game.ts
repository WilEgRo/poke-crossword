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
  fixedWordCells,
  wordCells,
  wordFixedLength,
  type Difficulty,
  type PlacedWord,
  type Puzzle,
} from './crossword'
import type { TargetPokemon } from './pokedex'
import { GYM_TIME_LIMIT_SEC } from './battle'
import type { RegionId, ZoneId } from './world'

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
  /** Pokémon salvaje objetivo ubicado en la 4ª esquina del tablero. */
  targetPokemon?: TargetPokemon
  /** true cuando ya se jugó (o cerró) la escena de captura de esta partida. */
  captureDone?: boolean
  /** Región en la que se juega esta partida. */
  regionId?: RegionId
  /** Zona (01..09) donde se juega esta partida. */
  biomeId?: ZoneId
  /** true si el objetivo salvaje corresponde al evento diario activo. */
  isEventEncounter?: boolean
  /** true si es una Batalla de Gimnasio (siempre Difícil 13×13, contrarreloj, sin captura). */
  isGymBattle?: boolean
  gymLeaderName?: string
  gymBadgeName?: string
  gymBadgeUrl?: string | null
  /** Segundos restantes en Batalla de Gimnasio (si llega a 0, perdés el Gimnasio). */
  gymTimeLeft?: number
  /** true si se acabó el tiempo en una Batalla de Gimnasio. */
  gymFailed?: boolean
  /** Cantidad total de errores acumulados en la partida (incluye mazo incompleto en Medio/Difícil). */
  wrongCount: number
  /** Segundos transcurridos de batalla en la partida. */
  elapsedSeconds: number
}

export const SAVE_KEY = 'poke-crossword:save:v17'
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

export function createGame(
  puzzle: Puzzle,
  generation: number,
  difficulty: Difficulty = 'medio',
  targetPokemon?: TargetPokemon,
  biomeId: ZoneId = 'z1',
  isEventEncounter = false,
  regionId: RegionId = 'kanto',
  gym?: { leaderName: string; badgeName: string; badgeUrl: string | null },
): GameState {
  const filled: Record<string, string> = {}
  const isGymBattle = !!gym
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
    hintUses: isGymBattle ? 0 : 1,
    wordHintUses: 0,
    swapUses: 1,
    plusUses: 1,
    selectedWordId: puzzle.words[0]?.id ?? null,
    selectedCell: null,
    message: isGymBattle
      ? `¡Batalla de Gimnasio contrarreloj contra ${gym.leaderName}! Completá palabras para quemar/paralizar al rival y ganar segundos.`
      : 'Arrastrá una carta a una casilla, tocá para colocarla o escribí con el teclado. Después apretá Validar.',
    finished: false,
    startedAt: new Date().toISOString(),
    generation,
    difficulty,
    regionId,
    biomeId,
    isEventEncounter,
    isGymBattle,
    ...(gym
      ? {
          gymLeaderName: gym.leaderName,
          gymBadgeName: gym.badgeName,
          gymBadgeUrl: gym.badgeUrl,
          gymTimeLeft: GYM_TIME_LIMIT_SEC,
          gymFailed: false,
        }
      : {}),
    wrongCount: 0,
    elapsedSeconds: 0,
    ...(targetPokemon ? { targetPokemon, captureDone: false } : {}),
  }
}

/** Cantidad de casillas de letra todavía sin validar en todo el tablero. */
export function countEmptyLetterCells(puzzle: Puzzle, filled: Record<string, string>): number {
  let count = 0
  for (let r = 0; r < puzzle.size; r++) {
    for (let c = 0; c < (puzzle.cols ?? puzzle.size); c++) {
      const cell = puzzle.cells[r]?.[c]
      if (cell?.type === 'letter' && !filled[cellKey(r, c)]) count++
    }
  }
  return count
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
  /** true si el jugador colocó las 5 cartas del mazo y todas fueron correctas. */
  fullDeckCombo: boolean
  /** true si dejó cartas sin usar en Medio/Difícil (cuenta como error). */
  unusedCardsPenalty: boolean
  /** true si dejó cartas sin usar en Fácil (aviso educativo sin castigo). */
  unusedCardsTip: boolean
}

export function validatePending(state: GameState): ValidateResult {
  const empty: ValidateResult = {
    state,
    correct: 0,
    wrong: 0,
    bonus: 0,
    completedWords: [],
    fullDeckCombo: false,
    unusedCardsPenalty: false,
    unusedCardsTip: false,
  }
  if (state.finished) return empty
  const pending = state.pending ?? {}
  const keys = Object.keys(pending)
  if (keys.length === 0) {
    return {
      ...empty,
      state: { ...state, message: 'No hay letras provisorias para validar. Colocá cartas en el tablero.' },
    }
  }

  const emptyCellsBefore = countEmptyLetterCells(state.puzzle, state.filled)
  const leftCardsInDeck = state.deck.length > 0 && emptyCellsBefore >= keys.length + state.deck.length
  const unusedCardsPenalty = leftCardsInDeck && state.difficulty !== 'facil'
  const unusedCardsTip = leftCardsInDeck && state.difficulty === 'facil'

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

  if (unusedCardsPenalty) {
    wrong++
  }

  const fullDeckCombo = state.deck.length === 0 && keys.length >= DECK_SIZE && wrong === 0
  let score = Math.max(0, state.score + correct - wrong + (fullDeckCombo ? 3 : 0))
  const completedWordIds = [...state.completedWordIds]
  const completedNow: PlacedWord[] = []
  let bonus = 0
  for (const word of state.puzzle.words) {
    if (!completedWordIds.includes(word.id) && isWordComplete(word, filled)) {
      completedWordIds.push(word.id)
      completedNow.push(word)
      const fixed = wordFixedLength(word)
      if (fixed >= 2) bonus += fixed
    }
  }
  score += bonus
  const finished = completedWordIds.length === state.puzzle.words.length
  const deck = refillDeck(state.puzzle, filled, [...state.deck, ...returned])
  const wrongCount = (state.wrongCount ?? 0) + wrong

  const parts: string[] = []
  if (correct > 0) parts.push(`${correct} correcta${correct > 1 ? 's' : ''} (+${correct})`)
  if (wrong > 0) parts.push(`${wrong} error${wrong > 1 ? 'es' : ''} (−${wrong})`)
  if (unusedCardsPenalty) parts.push('dejaste cartas sin usar (−1 error)')
  if (fullDeckCombo) parts.push('¡COMBO 5 CARTAS! +3 · Cura estado y aturde al salvaje')
  if (completedNow.length > 0)
    parts.push(
      bonus > 0
        ? `¡Ataque por palabra: ${completedNow.map((w) => w.entry.displayName).join(', ')}! +${bonus}`
        : `¡Palabra completa: ${completedNow.map((w) => w.entry.displayName).join(', ')}!`,
    )
  if (unusedCardsTip && !finished) {
    parts.push('Tip: en Medio/Difícil debés usar las 5 cartas o cuenta como error')
  }
  const message = finished
    ? `¡Crucigrama completo! Puntaje final: ${score}.`
    : `Validado: ${parts.join(' · ')}.`

  const next: GameState = {
    ...state,
    filled,
    pending: {},
    deck,
    score,
    wrongCount,
    completedWordIds,
    finished,
    message,
  }
  return {
    state: next,
    correct,
    wrong,
    bonus,
    completedWords: completedNow,
    fullDeckCombo,
    unusedCardsPenalty,
    unusedCardsTip,
  }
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
    elapsedSeconds: (base.elapsedSeconds ?? 0) + 30,
    finished,
    deck: drawDeck(base.puzzle, filled),
    message: finished
      ? `¡Crucigrama completo! Puntaje final: ${score}.`
      : `Pista usada (−8% captura y +30 s): se reveló una letra.`,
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
    const words = parsed.puzzle.words.map((w) => ({
      ...w,
      kind: 'full' as const,
      pattern: typeof w.pattern === 'string' ? w.pattern : cluePattern(w.word, 'full'),
    }))
    return {
      ...parsed,
      puzzle: {
        ...parsed.puzzle,
        cols: parsed.puzzle.cols ?? parsed.puzzle.size,
        photoBlocks: Array.isArray(parsed.puzzle.photoBlocks) ? parsed.puzzle.photoBlocks : [],
        words,
      },
      pending,
      opponentScore: parsed.opponentScore ?? 0,
      hintUses: parsed.hintUses ?? 1,
      wordHintUses: parsed.wordHintUses ?? 1,
      swapUses: parsed.swapUses ?? 1,
      plusUses: parsed.plusUses ?? 1,
      wrongCount: Number.isFinite(parsed.wrongCount) ? parsed.wrongCount : 0,
      elapsedSeconds: Number.isFinite(parsed.elapsedSeconds) ? parsed.elapsedSeconds : 0,
      difficulty:
        parsed.difficulty === 'facil' || parsed.difficulty === 'medio' || parsed.difficulty === 'dificil'
          ? parsed.difficulty
          : 'facil',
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
