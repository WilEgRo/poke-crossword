/** Test de Validar/Pasar + pistas por dificultad + Autodefinido.
 *
 * Reescrito 2026-12-12 para el refactor de Wilson (commit 37b24693):
 * sin plantillas, sin recortes/comodines/cortadas — todas las
 * palabras son completas ('full') y el tablero es un Autodefinido
 * 11x11/12x12/13x13 con bloques grandes de artwork (PhotoBlocks).
 * Simula: colocar provisorias (una correcta y una incorrecta),
 * validar, y comprobar puntos, fijado y devolución al mazo. */
import {
  DIFFICULTY_MAX_GEN,
  DIFFICULTY_REVEAL,
  getPokemonShortExtras,
  getWordPoolForDifficulty,
  makeClueFor,
} from '../src/lib/words'
import {
  cluePattern,
  fillRatio,
  generatePuzzle,
  validatePuzzle,
  wordCells,
  wordFixedLength,
  cellKey,
  type BoardCell,
  type Difficulty,
  type PlacedWord,
  type Puzzle,
} from '../src/lib/crossword'
import {
  createGame,
  loadGame,
  passTurn,
  placePending,
  removePending,
  saveGame,
  SAVE_KEY,
  validatePending,
  type GameState,
} from '../src/lib/game'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`FALLO: ${msg}`)
  console.log(`  OK: ${msg}`)
}

// --- El pool por dificultad: generaciones y tamaños ---
assert(DIFFICULTY_MAX_GEN.facil === 1, 'Fácil: solo Gen 1')
assert(DIFFICULTY_MAX_GEN.medio === 3, 'Medio: Gen 1-3')
assert(DIFFICULTY_MAX_GEN.dificil === 9, 'Difícil: Gen 1-9')
for (const diff of ['facil', 'medio', 'dificil'] as const) {
  const pool = getWordPoolForDifficulty(diff)
  const maxGen = Math.max(...pool.filter((e) => e.category === 'pokemon').map((e) => e.generation ?? 1))
  assert(maxGen === DIFFICULTY_MAX_GEN[diff], `${diff}: el pool llega hasta Gen ${DIFFICULTY_MAX_GEN[diff]} (fue ${maxGen})`)
  assert(pool.every((e) => !e.isAbbrev), `${diff}: el pool no tiene abreviaturas`)
  console.log(`  pool ${diff}: ${pool.length} entradas`)
}
const micro = getPokemonShortExtras()
assert(micro.length > 0, `hay palabras micro para cruces cortos (${micro.length})`)
assert(micro.every((e) => e.category === 'micro' && e.word.length >= 2), 'las micro tienen 2 o más letras')

const poolMedio = getWordPoolForDifficulty('medio')
const puzzle = generatePuzzle(poolMedio, 'medio')
assert(validatePuzzle(puzzle).length === 0, `el tablero Autodefinido es válido (${validatePuzzle(puzzle).join(' | ')})`)
// Una palabra larga para poder completarla en el test.
const word = [...puzzle.words].filter((w) => w.word.length >= 5).sort((a, b) => a.word.length - b.word.length)[0]
assert(!!word, 'el tablero tiene al menos una palabra de 5 o más letras')
const cells = wordCells(word)
console.log(`Palabra de prueba: ${word.entry.displayName} (${word.word}), ${cells.length} letras`)

// --- Escenario 1: 1 correcta + 1 incorrecta, con puntaje 5 ---
let game = createGame(puzzle, 3, 'medio')
game = { ...game, score: 5 }
const [c0, c1] = cells
const correctLetter = c0.letter
// Una letra incorrecta para c1: distinta de su letra correcta.
const wrongLetter = 'Z' === c1.letter ? 'Q' : 'Z'
// Mazo armado a mano para el test: correcta, incorrecta y resto.
game = { ...game, deck: [correctLetter, wrongLetter, 'A', 'B', 'C'] }
let r = placePending(game, c0.row, c0.col, 0)
assert(r.ok, 'colocar provisoria correcta')
game = r.state
assert(game.score === 5, 'la provisoria todavía no suma puntos')
assert(game.deck.length === 4, 'la carta sale del mazo al colocarla')
assert(game.pending[cellKey(c0.row, c0.col)] === correctLetter, 'la provisoria queda guardada')
r = placePending(game, c1.row, c1.col, 0)
assert(r.ok, 'colocar provisoria incorrecta')
game = r.state
const v = validatePending(game)
assert(v.correct === 1 && v.wrong === 1, `validar cuenta 1 correcta y 1 incorrecta (fue ${v.correct}/${v.wrong})`)
game = v.state
// La letra correcta puede completar o no una palabra: una sola
// letra no completa nada por sí sola; el puntaje es +1 por la
// letra, −1 por la incorrecta, más el bonus que corresponda.
assert(game.score === 5 + v.correct - v.wrong + v.bonus, `puntaje 5 +1 letra −1 + bonus ${v.bonus} = ${5 + v.correct - v.wrong + v.bonus} (fue ${game.score})`)
assert(game.filled[cellKey(c0.row, c0.col)] === correctLetter, 'la correcta queda fija en el tablero')
assert(!game.filled[cellKey(c1.row, c1.col)], 'la incorrecta no queda en el tablero')
assert(game.deck.includes(wrongLetter), 'la incorrecta vuelve al mazo')
assert(Object.keys(game.pending).length === 0, 'no quedan provisorias después de validar')
assert(game.deck.length === 5, `el mazo se rellena a 5 (fue ${game.deck.length})`)

// --- Escenario 2: el puntaje no baja de 0 ---
let game2 = createGame(puzzle, 3, 'medio')
game2 = { ...game2, score: 0, deck: [wrongLetter, 'A', 'B', 'C', 'D'] }
const r2 = placePending(game2, c1.row, c1.col, 0)
assert(r2.ok, 'colocar solo la incorrecta')
const v2 = validatePending(r2.state)
assert(v2.wrong === 1 && v2.correct === 0, 'validar cuenta 1 incorrecta y 0 correctas')
assert(v2.state.score === 0, `el puntaje no baja de 0 (fue ${v2.state.score})`)
assert(v2.state.deck.includes(wrongLetter), 'la incorrecta vuelve al mazo también con puntaje 0')

// --- Escenario 3: completar una palabra entera da bonus ---
let game3 = createGame(puzzle, 3, 'medio')
const letters = cells.map((c) => c.letter)
game3 = { ...game3, score: 0, deck: [...letters, 'A', 'B'].slice(0, 5) }
let state3: GameState = game3
for (let i = 0; i < cells.length; i++) {
  // El mazo es de 5 cartas y la palabra puede tener 9: si la
  // letra no está, se agrega al mazo (en el juego real saldría
  // al rellenar el mazo después de validar).
  if (!state3.deck.includes(cells[i].letter)) {
    state3 = { ...state3, deck: [...state3.deck, cells[i].letter] }
  }
  const idx = state3.deck.indexOf(cells[i].letter)
  assert(idx >= 0, `la letra ${cells[i].letter} está en el mazo`)
  const rr = placePending(state3, cells[i].row, cells[i].col, idx)
  assert(rr.ok, `colocar provisoria ${i + 1}/${cells.length} de la palabra`)
  state3 = rr.state
}
const v3 = validatePending(state3)
assert(v3.correct === cells.length, `todas las letras correctas (${v3.correct}/${cells.length})`)
// Se completa la palabra larga. Al completarla también se pueden
// completar palabras que la cruzan (su única casilla pendiente era
// el cruce). El puntaje es las letras + el bonus de cada palabra
// completada con 2 o más letras fijas.
assert(v3.completedWords.some((w) => w.id === word.id), 'la palabra larga se completa')
const expectedBonus3 = v3.completedWords.reduce((acc, w) => {
  const fixed = wordFixedLength(w)
  return acc + (fixed >= 2 ? fixed : 0)
}, 0)
assert(v3.bonus === expectedBonus3, `el bonus es la suma de las letras fijas de las completadas (${v3.bonus} vs ${expectedBonus3})`)
assert(v3.state.score === cells.length + expectedBonus3, `puntaje = ${cells.length} letras + ${expectedBonus3} de bonus = ${cells.length + expectedBonus3} (fue ${v3.state.score})`)
assert(v3.state.completedWordIds.includes(word.id), 'la palabra queda marcada como completada')

// --- Escenario 4: Pasar devuelve las provisorias sin castigo ---
let game4 = createGame(puzzle, 3, 'medio')
game4 = { ...game4, score: 7, deck: [correctLetter, 'A', 'B', 'C', 'D'] }
const r4 = placePending(game4, c0.row, c0.col, 0)
assert(r4.ok, 'colocar provisoria antes de pasar')
const p4 = passTurn(r4.state)
assert(p4.score === 7, 'Pasar no cambia el puntaje del jugador')
assert(p4.opponentScore === 2, 'Pasar suma 2 al oponente')
assert(Object.keys(p4.pending).length === 0, 'Pasar limpia las provisorias')
assert(p4.deck.includes(correctLetter), 'Pasar devuelve la provisoria al mazo')
assert(!p4.filled[cellKey(c0.row, c0.col)], 'Pasar no fija la letra en el tablero')

// --- Escenario 5: tocar una provisoria la devuelve al mazo ---
let game5 = createGame(puzzle, 3, 'medio')
game5 = { ...game5, deck: [correctLetter, 'A', 'B', 'C', 'D'] }
const r5 = placePending(game5, c0.row, c0.col, 0)
assert(r5.ok, 'colocar provisoria para devolverla')
const back = removePending(r5.state, c0.row, c0.col)
assert(Object.keys(back.pending).length === 0, 'la provisoria se quita del tablero')
assert(back.deck.includes(correctLetter), 'la letra vuelve al mazo al tocarla')
assert(back.score === 0, 'devolver no cambia el puntaje')

// --- Escenario 6: Validar sin provisorias no hace nada ---
const v6 = validatePending(createGame(puzzle, 3, 'medio'))
assert(v6.correct === 0 && v6.wrong === 0, 'validar vacío no cuenta nada')
assert(v6.state.score === 0, 'validar vacío no cambia el puntaje')

// --- Escenario 7: el Autodefinido por dificultad es válido y completo ---
// (tablero, palabras 100% completas, bloques de foto, revelado por dificultad).
for (const diff of ['facil', 'medio', 'dificil'] as const) {
  const p = generatePuzzle(getWordPoolForDifficulty(diff), diff)
  const errors = validatePuzzle(p)
  assert(errors.length === 0, `${diff}: tablero válido sin errores (${errors.slice(0, 2).join(' | ')})`)
  assert(p.words.every((w) => w.word === w.entry.word && w.kind === 'full'), `${diff}: todas las palabras son completas`)
  assert(p.words.length >= 10, `${diff}: al menos 10 palabras (fueron ${p.words.length})`)
  const pokeCount = p.words.filter((w) => w.entry.category === 'pokemon').length
  assert(pokeCount >= 5, `${diff}: al menos 5 Pokémon en el tablero (fueron ${pokeCount})`)
  const expectedSize = diff === 'dificil' ? 13 : null
  if (expectedSize) {
    assert(p.size === expectedSize && p.cols === expectedSize, `${diff}: tablero ${expectedSize}x${expectedSize} (fue ${p.size}x${p.cols})`)
  } else {
    assert(p.size === 11 || p.size === 12, `${diff}: tablero 11x11 o 12x12 (fue ${p.size}x${p.cols})`)
  }
  const fill = fillRatio(p)
  assert(fill > 0.5 && fill <= 1, `${diff}: fill ratio entre 0,5 y 1 (fue ${fill.toFixed(2)})`)
  // Bloques de foto: 4 (3 protagonistas + 1 decorativo con el emblema).
  assert(p.photoBlocks.length === 4, `${diff}: 4 bloques de foto (fueron ${p.photoBlocks.length})`)
  const featured = p.words.filter((w) => w.featured)
  assert(featured.length === 3, `${diff}: 3 palabras protagonistas (fueron ${featured.length})`)
  for (const w of featured) {
    assert(w.photoId !== undefined, `${diff}: la protagonista ${w.word} tiene photoId`)
    const block = p.photoBlocks.find((b) => b.id === w.photoId)
    assert(!!block && block.wordId === w.id, `${diff}: el bloque de ${w.word} apunta a su palabra`)
    assert(!!block?.artworkUrl, `${diff}: el bloque de ${w.word} tiene artwork oficial`)
  }
  const decorative = p.photoBlocks.filter((b) => b.decorative)
  assert(decorative.length === 1 && decorative[0].wordId === -1, `${diff}: 1 bloque decorativo sin palabra`)
  // El patrón nunca revela más de lo que permite la dificultad.
  for (const w of p.words) {
    const allowed = DIFFICULTY_REVEAL[diff][w.clue.kind === 'sprite' ? 'sprite' : 'text']
    const revealed = [...(w.pattern ?? '')].filter((ch) => ch >= 'A' && ch <= 'Z').length
    assert(revealed <= allowed, `${diff}: el patrón de ${w.word} (${w.pattern}) revela ${revealed}, máximo ${allowed}`)
    assert((w.pattern ?? '').length === 0 || (w.pattern ?? '').length === w.word.length, `${diff}: el patrón de ${w.word} tiene el mismo largo que la palabra`)
  }
  console.log(`  ${diff}: ${p.size}x${p.cols} ${p.templateName}, ${p.words.length} palabras, ${pokeCount} Pokémon, fill ${fill.toFixed(2)}`)
}

// --- Escenario 8: las pistas por dificultad (makeClueFor) ---
// Pokémon: siempre el sprite, en las tres dificultades.
const pokemonEntry = poolMedio.find((e) => e.category === 'pokemon' && !e.isAbbrev)
assert(!!pokemonEntry, 'hay un Pokémon para probar la dificultad de pistas')
for (const diff of ['facil', 'medio', 'dificil'] as const) {
  assert(makeClueFor(pokemonEntry!, 0, diff).kind === 'sprite', `${diff}: la pista del Pokémon es su sprite`)
}
// Ataque: Fácil muestra tipo + potencia, Medio tipo sin potencia,
// Difícil solo el tipo abreviado.
const attackEntry = poolMedio.find(
  (e) => e.category === 'ataque' && !e.isAbbrev && e.clueText.includes('\nPOT ') && !e.clueText.includes('POT —'),
)
assert(!!attackEntry, 'hay un ataque con potencia para probar la dificultad de pistas')
const easyAttackClue = makeClueFor(attackEntry!, 0, 'facil').text ?? ''
const mediumAttackClue = makeClueFor(attackEntry!, 0, 'medio').text ?? ''
const hardAttackClue = makeClueFor(attackEntry!, 0, 'dificil').text ?? ''
assert(easyAttackClue.includes('ATAQUE') && easyAttackClue.includes('·'), `Fácil muestra tipo + potencia del ataque (${JSON.stringify(easyAttackClue)})`)
assert(mediumAttackClue.includes('ATAQUE') && !mediumAttackClue.includes('·'), `Medio muestra el tipo sin la potencia (${JSON.stringify(mediumAttackClue)})`)
assert(hardAttackClue.startsWith('ATQ.') && !hardAttackClue.includes('ATAQUE'), `Difícil muestra solo el tipo abreviado (${JSON.stringify(hardAttackClue)})`)

// --- Escenario 9: el patrón revela como mucho lo que permite la dificultad ---
// (2026-12-12, corrección de Wilson: revelar lo mínimo, la cosa es
// no regalar la pregunta; lo ideal es solo la imagen).
assert(cluePattern('EEVEE', 'full', 2) === 'E___E', `Fácil: EEVEE -> E___E (fue ${cluePattern('EEVEE', 'full', 2)})`)
assert(cluePattern('EEVEE', 'full', 1) === 'E____', `Medio: EEVEE -> E____ (fue ${cluePattern('EEVEE', 'full', 1)})`)
assert(cluePattern('EEVEE', 'full', 0) === '_____', `Difícil con sprite: EEVEE -> _____ (fue ${cluePattern('EEVEE', 'full', 0)})`)
assert(cluePattern('CHARIZARD', 'full', 2) === 'C________', `Fácil: CHARIZARD -> C________ (fue ${cluePattern('CHARIZARD', 'full', 2)})`)
assert(cluePattern('CHARIZARD', 'full', 0) === '_________', `Difícil: CHARIZARD -> _________ (fue ${cluePattern('CHARIZARD', 'full', 0)})`)
assert(cluePattern('PIKACHU', 'full', 2) === 'P______', `Fácil: PIKACHU -> P______ (fue ${cluePattern('PIKACHU', 'full', 2)})`)
assert(DIFFICULTY_REVEAL.facil.sprite === 2 && DIFFICULTY_REVEAL.facil.text === 2, 'Fácil revela hasta 2 letras')
assert(DIFFICULTY_REVEAL.medio.sprite === 1 && DIFFICULTY_REVEAL.medio.text === 1, 'Medio revela 1 letra como mucho')
assert(DIFFICULTY_REVEAL.dificil.sprite === 0 && DIFFICULTY_REVEAL.dificil.text === 1, 'Difícil revela 0 con sprite y 1 con texto')

// --- Escenario 10: validatePuzzle detecta tableros inválidos ---
// Tablero sintético válido: PIKACHU horizontal (fila 1) cruzado por
// PARAS vertical (columna 1). Todas las palabras completas, cada una
// con su casilla de pista justo antes de su primera letra.
function findEntry(word: string) {
  const e = getWordPoolForDifficulty('facil').find((x) => x.word === word && !x.isAbbrev)
  assert(!!e, `la entrada ${word} existe en el vocabulario`)
  return e!
}

function placedWord(id: number, entryWord: string, row: number, col: number, direction: 'across' | 'down'): PlacedWord {
  const entry = findEntry(entryWord)
  const word = entry.word
  const clue = makeClueFor(entry, id, 'facil')
  const pattern = cluePattern(word, 'full', 2)
  return {
    id,
    entry,
    word,
    row,
    col,
    direction,
    number: id + 1,
    clue,
    clueRow: direction === 'across' ? row : row - 1,
    clueCol: direction === 'across' ? col - 1 : col,
    kind: 'full',
    pattern,
  }
}

function buildPuzzle(words: PlacedWord[]): Puzzle {
  // 8x8: PIKACHU (7 letras) en fila 1, columnas 1-7, cruzado por
  // PARAS (5 letras) en columna 1, filas 1-5.
  const size = 8
  const grid: (BoardCell | null)[][] = Array.from({ length: size }, () => Array<BoardCell | null>(size).fill(null))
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
      grid[w.clueRow][w.clueCol] = { type: 'clue', clues: [{ wordId: w.id, clue: w.clue, direction: w.direction }] }
    }
  }
  return {
    size,
    cols: size,
    bounds: { minRow: 0, maxRow: size - 1, minCol: 0, maxCol: size - 1 },
    cells: grid,
    words,
    photoBlocks: [],
  }
}

const wordA = placedWord(0, 'PIKACHU', 1, 1, 'across')
const wordB = placedWord(1, 'PARAS', 1, 1, 'down')
const puzzleValido = buildPuzzle([wordA, wordB])
assert(validatePuzzle(puzzleValido).length === 0, `el tablero sintético válido no tiene errores (${validatePuzzle(puzzleValido).join(' | ')})`)
// (a) Una letra cambiada en la grilla es inconsistente.
const puzzleLetraMal = buildPuzzle([wordA, wordB])
const celdaMal = puzzleLetraMal.cells[1]?.[2]
if (celdaMal && celdaMal.type === 'letter') celdaMal.letter = 'X'
const erroresLetra = validatePuzzle(puzzleLetraMal)
assert(erroresLetra.length > 0 && erroresLetra.some((e) => e.includes('inconsistente')), `una letra cambiada se detecta (${erroresLetra.join(' | ')})`)
// (b) Sin casilla de pista, la palabra no vale.
const puzzleSinPista = buildPuzzle([wordA, wordB])
puzzleSinPista.cells[0]![1] = null
const erroresPista = validatePuzzle(puzzleSinPista)
assert(erroresPista.length > 0 && erroresPista.some((e) => e.includes('pista')), `una palabra sin pista se detecta (${erroresPista.join(' | ')})`)
// (c) Un patrón que es el nombre completo se detecta.
const puzzlePatron = buildPuzzle([wordA, wordB])
puzzlePatron.words[0].pattern = 'PIKACHU'
const erroresPatron = validatePuzzle(puzzlePatron)
assert(erroresPatron.length > 0 && erroresPatron.some((e) => e.includes('patrón')), `un patrón que revela el nombre se detecta (${erroresPatron.join(' | ')})`)

// --- Escenario 11: guardado v12 (round-trip con photoBlocks) ---
// Node no tiene localStorage: se usa un mock en memoria.
const store = new Map<string, string>()
;(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => void store.clear(),
  key: (i: number) => [...store.keys()][i] ?? null,
  length: 0,
} as Storage
assert(SAVE_KEY === 'poke-crossword:save:v12', `la clave de guardado es v12 (fue ${SAVE_KEY})`)
const gameSave = createGame(puzzle, 3, 'medio')
saveGame(gameSave)
const loaded = loadGame()
assert(!!loaded, 'la partida guardada carga')
assert(loaded!.puzzle.words.length === puzzle.words.length, 'la partida cargada tiene las mismas palabras')
assert(loaded!.puzzle.photoBlocks.length === puzzle.photoBlocks.length, 'la partida cargada conserva los bloques de foto')
assert(loaded!.difficulty === 'medio', `la partida cargada recuerda su dificultad (fue ${loaded!.difficulty})`)
assert(loaded!.puzzle.cols === puzzle.cols, 'la partida cargada conserva las columnas del tablero')

console.log('test-validate: TODO OK')
