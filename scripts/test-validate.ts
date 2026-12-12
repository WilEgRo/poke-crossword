/** Test de Validar/Pasar con letras provisorias.
    Simula: colocar provisorias (una correcta y una incorrecta),
    validar, y comprobar puntos, fijado y devolución al mazo. */
import { getWordPool, DIFFICULTY_REVEAL } from '../src/lib/words'
import { generatePuzzle, wordCells, wordFixedLength, cellKey, cluePattern, cortadaPattern, validatePuzzle, TEMPLATES, fillTemplate, countSeparators, slotsFromTemplate, type BoardCell, type PlacedWord, type Puzzle } from '../src/lib/crossword'
import { makeClueFor } from '../src/lib/words'
import {
  createGame,
  passTurn,
  placePending,
  removePending,
  validatePending,
  type GameState,
} from '../src/lib/game'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`FALLO: ${msg}`)
  console.log(`  OK: ${msg}`)
}

const pool = getWordPool()
const puzzle = generatePuzzle(pool, 'medio', 6)
// Una palabra larga para poder completarla en el test (las de
// 1 letra son abreviaturas y no sirven para este test).
const word = [...puzzle.words].filter((w) => w.word.length >= 5).sort((a, b) => a.word.length - b.word.length)[0]
const cells = wordCells(word)
console.log(`Palabra de prueba: ${word.entry.displayName} (${word.word}), ${cells.length} letras`)

// --- Escenario 1: 1 correcta + 1 incorrecta, con puntaje 5 ---
let game = createGame(puzzle, 1)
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
// La letra correcta puede completar o no una palabra: en los
// tableros por cruces (respaldo) una sola letra no completa
// nada; en un tablero de plantilla podría completar su palabra
// vertical de 1 letra (sin bonus). El puntaje es +1 por la
// letra, −1 por la incorrecta, más el bonus que corresponda.
assert(game.score === 5 + v.correct - v.wrong + v.bonus, `puntaje 5 +1 letra −1 + bonus ${v.bonus} = ${5 + v.correct - v.wrong + v.bonus} (fue ${game.score})`)
assert(game.filled[cellKey(c0.row, c0.col)] === correctLetter, 'la correcta queda fija en el tablero')
assert(!game.filled[cellKey(c1.row, c1.col)], 'la incorrecta no queda en el tablero')
assert(game.deck.includes(wrongLetter), 'la incorrecta vuelve al mazo')
assert(Object.keys(game.pending).length === 0, 'no quedan provisorias después de validar')
assert(game.deck.length === 5, `el mazo se rellena a 5 (fue ${game.deck.length})`)

// --- Escenario 2: el puntaje no baja de 0 ---
let game2 = createGame(puzzle, 1)
game2 = { ...game2, score: 0, deck: [wrongLetter, 'A', 'B', 'C', 'D'] }
const r2 = placePending(game2, c1.row, c1.col, 0)
assert(r2.ok, 'colocar solo la incorrecta')
const v2 = validatePending(r2.state)
assert(v2.wrong === 1 && v2.correct === 0, 'validar cuenta 1 incorrecta y 0 correctas')
assert(v2.state.score === 0, `el puntaje no baja de 0 (fue ${v2.state.score})`)
assert(v2.state.deck.includes(wrongLetter), 'la incorrecta vuelve al mazo también con puntaje 0')

// --- Escenario 3: completar una palabra entera da bonus ---
let game3 = createGame(puzzle, 1)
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
// Se completa la palabra larga. En un tablero de plantilla, al
// completarla también se pueden completar palabras de 1 letra que
// la cruzan (su única casilla es el cruce, y no dan bonus). El
// puntaje es las letras + el bonus de cada palabra completada con
// 2 o más letras fijas.
assert(v3.completedWords.some((w) => w.id === word.id), 'la palabra larga se completa')
const expectedBonus3 = v3.completedWords.reduce((acc, w) => {
  const fixed = wordFixedLength(w)
  return acc + (fixed >= 2 ? fixed : 0)
}, 0)
assert(v3.bonus === expectedBonus3, `el bonus es la suma de las letras fijas de las completadas (${v3.bonus} vs ${expectedBonus3})`)
assert(v3.state.score === cells.length + expectedBonus3, `puntaje = ${cells.length} letras + ${expectedBonus3} de bonus = ${cells.length + expectedBonus3} (fue ${v3.state.score})`)
assert(v3.state.completedWordIds.includes(word.id), 'la palabra queda marcada como completada')

// --- Escenario 4: Pasar devuelve las provisorias sin castigo ---
let game4 = createGame(puzzle, 1)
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
let game5 = createGame(puzzle, 1)
game5 = { ...game5, deck: [correctLetter, 'A', 'B', 'C', 'D'] }
const r5 = placePending(game5, c0.row, c0.col, 0)
assert(r5.ok, 'colocar provisoria para devolverla')
const back = removePending(r5.state, c0.row, c0.col)
assert(Object.keys(back.pending).length === 0, 'la provisoria se quita del tablero')
assert(back.deck.includes(correctLetter), 'la letra vuelve al mazo al tocarla')
assert(back.score === 0, 'devolver no cambia el puntaje')

// --- Escenario 7: completar una palabra RECORTADA da bonus por sus letras fijas ---
// Tablero sintético: A = PIKACHU recortado a PIKACH (6 letras,
// horizontal, fila 1), cruzado por B = PARAS (vertical, columna 1).
// El recorte se completa con sus 6 letras fijas y da bonus 6.
function findEntry(word: string) {
  const e = pool.find((x) => x.word === word && !x.isAbbrev)
  assert(!!e, `la entrada ${word} existe en el vocabulario`)
  return e!
}

function buildPuzzle(words: PlacedWord[]): Puzzle {
  const size = 12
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
    bounds: { minRow: 0, maxRow: 5, minCol: 0, maxCol: 9 },
    cells: grid,
    words,
  }
}

function placedWord(
  id: number,
  entryWord: string,
  word: string,
  row: number,
  col: number,
  direction: 'across' | 'down',
  kind: 'full' | 'truncated' | 'wildcard' | 'cortada',
  wildcardIndex?: number,
  cutStart?: number,
): PlacedWord {
  const entry = findEntry(entryWord)
  const clue = makeClueFor(entry, id)
  clue.pattern =
    kind === 'cortada'
      ? cortadaPattern(entry.word, cutStart ?? 0, word.length)
      : cluePattern(word, kind)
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
    kind,
    pattern: clue.pattern,
    ...(wildcardIndex !== undefined ? { wildcardIndex } : {}),
    ...(cutStart !== undefined ? { cutStart } : {}),
  }
}

const wordA = placedWord(0, 'PIKACHU', 'PIKACH', 1, 1, 'across', 'truncated')
const wordB = placedWord(1, 'PARAS', 'PARAS', 1, 1, 'down', 'full')
const puzzleRecorte = buildPuzzle([wordA, wordB])
assert(validatePuzzle(puzzleRecorte).length === 0, `el tablero sintético con recorte es válido (${validatePuzzle(puzzleRecorte).join(' | ')})`)
assert(wordA.pattern === 'PIKACH…', `el patrón del recorte es PIKACH… (fue ${wordA.pattern})`)
assert(wordB.pattern === 'P___S', `el patrón de PARAS es P___S (fue ${wordB.pattern})`)
let game7 = createGame(puzzleRecorte, 1)
const cellsA = wordCells(wordA)
let state7: GameState = { ...game7, score: 0, deck: cellsA.map((c) => c.letter) }
for (let i = 0; i < cellsA.length; i++) {
  const idx = state7.deck.indexOf(cellsA[i].letter)
  const rr = placePending(state7, cellsA[i].row, cellsA[i].col, idx)
  assert(rr.ok, `colocar provisoria ${i + 1}/${cellsA.length} del recorte`)
  state7 = rr.state
}
const v7 = validatePending(state7)
assert(v7.correct === 6, `las 6 letras fijas del recorte son correctas (${v7.correct})`)
assert(v7.completedWords.length === 1 && v7.completedWords[0].id === wordA.id, 'se completa el recorte PIKACH')
assert(v7.bonus === 6, `el bonus del recorte es 6 (letras fijas) (fue ${v7.bonus})`)
assert(v7.state.score === 12, `puntaje = 6 letras + 6 de bonus = 12 (fue ${v7.state.score})`)

// --- Escenario 8: la casilla COMODÍN no da puntos por el recorte ---
// Tablero sintético: W = CHARIZARD con su última letra como comodín
// (horizontal, fila 1, casillas 1-9; la casilla (1,9) es "_"), cruzado
// por X = XATU (vertical, columna 9), que pone la X en (1,9). La
// palabra en el tablero queda CHARIZARX y su patrón es CHARIZAR_.
// Validar las 8 letras fijas completa W con bonus 8, sin puntos por
// la casilla comodín; la X suma recién al validar XATU.
const wordW = placedWord(0, 'CHARIZARD', 'CHARIZARX', 1, 1, 'across', 'wildcard', 8)
const wordX = placedWord(1, 'XATU', 'XATU', 1, 9, 'down', 'full')
const puzzleComodin = buildPuzzle([wordW, wordX])
assert(validatePuzzle(puzzleComodin).length === 0, `el tablero sintético con comodín es válido (${validatePuzzle(puzzleComodin).join(' | ')})`)
assert(wordW.pattern === 'CHARIZAR_', `el patrón del comodín es CHARIZAR_ (fue ${wordW.pattern})`)
let state8: GameState = { ...createGame(puzzleComodin, 1), score: 0, deck: ['C', 'H', 'A', 'R', 'I', 'Z', 'A', 'R'] }
const fixedW = wordCells(wordW).slice(0, 8)
for (let i = 0; i < fixedW.length; i++) {
  const idx = state8.deck.indexOf(fixedW[i].letter)
  const rr = placePending(state8, fixedW[i].row, fixedW[i].col, idx)
  assert(rr.ok, `colocar provisoria ${i + 1}/8 de CHARIZAR_`)
  state8 = rr.state
}
const v8 = validatePending(state8)
assert(v8.correct === 8, `las 8 letras fijas del comodín son correctas (${v8.correct})`)
assert(v8.completedWords.length === 1 && v8.completedWords[0].id === wordW.id, 'se completa el comodín con solo sus letras fijas')
assert(v8.bonus === 8, `el bonus del comodín es 8 (letras fijas, sin la casilla comodín) (fue ${v8.bonus})`)
assert(v8.state.score === 16, `puntaje = 8 letras + 8 de bonus = 16, sin puntos por la casilla comodín (fue ${v8.state.score})`)
assert(!v8.state.filled[cellKey(1, 9)], 'la casilla comodín sigue vacía después de validar el recorte')
let state8b: GameState = { ...v8.state, deck: ['X', 'A', 'T', 'U'] }
const cellsX = wordCells(wordX)
for (let i = 0; i < cellsX.length; i++) {
  const idx = state8b.deck.indexOf(cellsX[i].letter)
  const rr = placePending(state8b, cellsX[i].row, cellsX[i].col, idx)
  assert(rr.ok, `colocar provisoria ${i + 1}/4 de XATU`)
  state8b = rr.state
}
const v8b = validatePending(state8b)
assert(v8b.correct === 4, `las 4 letras de XATU son correctas (${v8b.correct})`)
assert(v8b.completedWords.length === 1 && v8b.completedWords[0].id === wordX.id, 'se completa XATU')
assert(v8b.state.filled[cellKey(1, 9)] === 'X', 'la casilla comodín queda con la X del cruce')
assert(v8b.state.score === 24, `puntaje = 16 + 4 letras + 4 de bonus de XATU = 24 (fue ${v8b.state.score})`)

// --- Escenario 9: completar una palabra CORTADA da bonus por sus letras del tablero ---
// Tablero sintético (ejemplo de Wilson): C = CHARMELEON cortado a
// RME (trozo en la posición 3, horizontal, fila 1, casillas 1-3),
// cruzado por M = MUK (vertical, columna 2), que pone la M en (1,2).
// La pista es CHA___LEON con el dibujo de Charmeleon. Validar las 3
// letras del trozo completa C con bonus 3.
assert(cortadaPattern('CHARMELEON', 3, 3) === 'CHA___LEON', `el patrón de la cortada es CHA___LEON (fue ${cortadaPattern('CHARMELEON', 3, 3)})`)
assert(cortadaPattern('PIKACHU', 0, 3) === '___ACHU', `el patrón de un trozo al principio es ___ACHU (fue ${cortadaPattern('PIKACHU', 0, 3)})`)
assert(cortadaPattern('PIKACHU', 4, 3) === 'PIKA___', `el patrón de un trozo al final es PIKA___ (fue ${cortadaPattern('PIKACHU', 4, 3)})`)
const wordC = placedWord(0, 'CHARMELEON', 'RME', 1, 1, 'across', 'cortada', undefined, 3)
const wordM = placedWord(1, 'MUK', 'MUK', 1, 2, 'down', 'full')
const puzzleCortada = buildPuzzle([wordC, wordM])
assert(validatePuzzle(puzzleCortada).length === 0, `el tablero sintético con cortada es válido (${validatePuzzle(puzzleCortada).join(' | ')})`)
assert(wordC.pattern === 'CHA___LEON', `el patrón de la cortada es CHA___LEON (fue ${wordC.pattern})`)
let state9: GameState = { ...createGame(puzzleCortada, 1), score: 0, deck: ['R', 'M', 'E'] }
const cellsC = wordCells(wordC)
for (let i = 0; i < cellsC.length; i++) {
  const idx = state9.deck.indexOf(cellsC[i].letter)
  const rr = placePending(state9, cellsC[i].row, cellsC[i].col, idx)
  assert(rr.ok, `colocar provisoria ${i + 1}/3 de la cortada RME`)
  state9 = rr.state
}
const v9 = validatePending(state9)
assert(v9.correct === 3, `las 3 letras del trozo son correctas (${v9.correct})`)
assert(v9.completedWords.length === 1 && v9.completedWords[0].id === wordC.id, 'se completa la cortada CHARMELEON con el trozo RME')
assert(v9.bonus === 3, `el bonus de la cortada es 3 (letras del tablero) (fue ${v9.bonus})`)
assert(v9.state.score === 6, `puntaje = 3 letras + 3 de bonus = 6 (fue ${v9.state.score})`)
assert(!v9.state.completedWordIds.includes(wordM.id), 'MUK no se completa con solo la M')

// --- Escenario 10: tablero de plantilla SIN separadoras ---
// (2026-12-12, corrección de Wilson: sin puntitos). Se llena la
// primera plantilla 7x7 y se verifica que TODAS las celdas de la
// fila 0 y de la columna 0 son pistas reales (con al menos una
// pista, salvo el logo (0,0)) y que no hay ninguna separadora
// azul con un punto en todo el tablero.
const templatePuzzle = fillTemplate(TEMPLATES[0], pool, 20000, { difficulty: 'facil' }).puzzle
assert(!!templatePuzzle, 'la plantilla Fácil A se llena')
assert(templatePuzzle!.templateName === 'Fácil A', `la plantilla es Fácil A (fue ${templatePuzzle!.templateName})`)
assert(countSeparators(templatePuzzle!) === 0, `cero separadoras en el tablero de plantilla (fueron ${countSeparators(templatePuzzle!)})`)
for (let c = 1; c < templatePuzzle!.size; c++) {
  const cell = templatePuzzle!.cells[0]?.[c]
  assert(!!cell && cell.type === 'clue' && cell.clues.length > 0, `la fila 0, columna ${c}, es una pista real`)
}
for (let r = 1; r < templatePuzzle!.size; r++) {
  const cell = templatePuzzle!.cells[r]?.[0]
  assert(!!cell && cell.type === 'clue' && cell.clues.length > 0, `la columna 0, fila ${r}, es una pista real`)
}
assert(validatePuzzle(templatePuzzle!).length === 0, `el tablero de plantilla sin separadoras es válido (${validatePuzzle(templatePuzzle!).join(' | ')})`)

// --- Escenario 11: el patrón revela como mucho lo que permite la dificultad ---
// (2026-12-12, corrección de Wilson: revelar lo mínimo, la cosa es
// no regalar la pregunta; lo ideal es solo la imagen).
assert(cluePattern('EEVEE', 'full', 2) === 'E___E', `Fácil: EEVEE -> E___E (fue ${cluePattern('EEVEE', 'full', 2)})`)
assert(cluePattern('EEVEE', 'full', 1) === 'E____', `Medio: EEVEE -> E____ (fue ${cluePattern('EEVEE', 'full', 1)})`)
assert(cluePattern('EEVEE', 'full', 0) === '_____', `Difícil con sprite: EEVEE -> _____ (fue ${cluePattern('EEVEE', 'full', 0)})`)
assert(cluePattern('CHARIZARD', 'full', 2) === 'C________', `Fácil: CHARIZARD -> C________ (fue ${cluePattern('CHARIZARD', 'full', 2)})`)
assert(cluePattern('CHARIZARD', 'full', 0) === '_________', `Difícil: CHARIZARD -> _________ (fue ${cluePattern('CHARIZARD', 'full', 0)})`)
assert(cluePattern('PIKACH', 'truncated', 0) === 'PIKACH…', `el recorte muestra sus letras del tablero + … (fue ${cluePattern('PIKACH', 'truncated', 0)})`)
assert(cortadaPattern('CHARMELEON', 3, 3) === 'CHA___LEON', `sin límite: CHA___LEON (fue ${cortadaPattern('CHARMELEON', 3, 3)})`)
assert(cortadaPattern('CHARMELEON', 3, 3, 2) === 'C________N', `Fácil (2): C________N (fue ${cortadaPattern('CHARMELEON', 3, 3, 2)})`)
assert(cortadaPattern('CHARMELEON', 3, 3, 1) === 'C_________', `Medio (1): C_________ (fue ${cortadaPattern('CHARMELEON', 3, 3, 1)})`)
assert(cortadaPattern('CHARMELEON', 3, 3, 0) === '__________', `Difícil (0): __________ (fue ${cortadaPattern('CHARMELEON', 3, 3, 0)})`)
assert(DIFFICULTY_REVEAL.facil.sprite === 2 && DIFFICULTY_REVEAL.facil.text === 2, 'Fácil revela hasta 2 letras')
assert(DIFFICULTY_REVEAL.medio.sprite === 1 && DIFFICULTY_REVEAL.medio.text === 1, 'Medio revela 1 letra como mucho')
assert(DIFFICULTY_REVEAL.dificil.sprite === 0 && DIFFICULTY_REVEAL.dificil.text === 1, 'Difícil revela 0 con sprite y 1 con texto')
const pokemonClueEntry = pool.find((entry) => entry.category === 'pokemon' && !entry.isAbbrev && entry.types.length > 0)
assert(!!pokemonClueEntry, 'hay un Pokémon con tipos para probar la dificultad de pistas')
assert(makeClueFor(pokemonClueEntry!, 2, 'facil').kind === 'text', 'Fácil puede mostrar el tipo del Pokémon')
assert(makeClueFor(pokemonClueEntry!, 2, 'medio').kind === 'sprite', 'Medio oculta el texto de tipo del Pokémon')
const attackClueEntry = pool.find(
  (entry) => entry.category === 'ataque' && !entry.isAbbrev && entry.clueText.includes('\nPOT '),
)
assert(!!attackClueEntry, 'hay un ataque con potencia para probar la dificultad de pistas')
const easyAttackClue = makeClueFor(attackClueEntry!, 0, 'facil').text ?? ''
const mediumAttackClue = makeClueFor(attackClueEntry!, 0, 'medio').text ?? ''
const hardAttackClue = makeClueFor(attackClueEntry!, 0, 'dificil').text ?? ''
assert(easyAttackClue.includes('POT '), 'Fácil muestra la potencia del ataque')
assert(mediumAttackClue.includes('ATAQUE') && !mediumAttackClue.includes('POT '), 'Medio oculta la potencia')
assert(hardAttackClue.startsWith('TIPO ') && !hardAttackClue.includes('ATAQUE'), 'Difícil muestra solo el tipo del ataque')

// --- Escenario 12: hueco de 3 letras llenado por cortada (2026-12-12, opción (a) de Wilson) ---
// La plantilla '8x8 A' tiene huecos de 3 letras (la barra en col 4 parte las filas en 3+3)
// que solo se llenan con cortadas (un trozo de 3 letras de un nombre largo). Se llena con
// el solver real y se verifica: la plantilla tiene huecos de 3 y de 7, el tablero es válido,
// tiene al menos una palabra de 3 letras, al menos una es cortada, y validar sus 3 letras
// la completa con bonus 3 (igual que una palabra completa de 3).
const template8A = TEMPLATES.find((t) => t.name === '8x8 A')
assert(!!template8A, 'existe la plantilla 8x8 A')
const slots8A = slotsFromTemplate(template8A!)
assert(slots8A.some((s) => s.length === 3), 'la plantilla 8x8 A tiene huecos de 3 letras')
assert(slots8A.some((s) => s.length === 7), 'la plantilla 8x8 A tiene huecos de 7 letras (protagonistas)')
const puzzle8A = fillTemplate(template8A!, pool, 20000, { difficulty: 'facil' }).puzzle
assert(!!puzzle8A, 'la plantilla 8x8 A se llena')
assert(validatePuzzle(puzzle8A!).length === 0, `el tablero 8x8 A es válido (${validatePuzzle(puzzle8A!).join(' | ')})`)
const three = puzzle8A!.words.filter((w) => w.word.length === 3)
assert(three.length > 0, 'el tablero 8x8 A tiene al menos una palabra de 3 letras')
const threeCortada = three.find((w) => w.kind === 'cortada')
assert(!!threeCortada, 'al menos un hueco de 3 se llenó con cortada')
let state12: GameState = { ...createGame(puzzle8A!, 1), score: 0, deck: [...threeCortada!.word] }
const cells12 = wordCells(threeCortada!)
for (let i = 0; i < cells12.length; i++) {
  const idx = state12.deck.indexOf(cells12[i].letter)
  const rr = placePending(state12, cells12[i].row, cells12[i].col, idx)
  assert(rr.ok, `colocar provisoria ${i + 1}/3 del hueco de 3`)
  state12 = rr.state
}
const v12 = validatePending(state12)
assert(v12.correct === 3, `las 3 letras del hueco son correctas (${v12.correct})`)
assert(v12.completedWords.some((w) => w.id === threeCortada!.id), 'se completa la palabra de 3 letras')
assert(v12.bonus === 3, `el bonus del hueco de 3 es 3 (fue ${v12.bonus})`)
assert(v12.state.score === 6, `puntaje = 3 letras + 3 de bonus = 6 (fue ${v12.state.score})`)

// --- Escenario 6: Validar sin provisorias no hace nada ---
const v6 = validatePending(createGame(puzzle, 1))
assert(v6.correct === 0 && v6.wrong === 0, 'validar vacío no cuenta nada')
assert(v6.state.score === 0, 'validar vacío no cambia el puntaje')

console.log('test-validate: TODO OK')
