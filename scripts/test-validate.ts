/** Test de Validar/Pasar con letras provisorias.
    Simula: colocar provisorias (una correcta y una incorrecta),
    validar, y comprobar puntos, fijado y devolución al mazo. */
import { getWordPool } from '../src/lib/words'
import { generatePuzzle, wordCells, cellKey } from '../src/lib/crossword'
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
// Se completa la palabra larga. Las palabras que la cruzan no
// se completan: tienen otras casillas sin llenar (y en los
// tableros por cruces no hay palabras de 1 letra).
assert(v3.completedWords.length === 1, `se completa 1 palabra (fueron ${v3.completedWords.length})`)
assert(v3.completedWords[0].id === word.id, 'la palabra completada es la de prueba')
assert(
  v3.state.score === cells.length * 2,
  `puntaje = ${cells.length} letras + ${cells.length} de bonus (palabra larga) = ${cells.length * 2} (fue ${v3.state.score})`,
)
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

// --- Escenario 6: Validar sin provisorias no hace nada ---
const v6 = validatePending(createGame(puzzle, 1))
assert(v6.correct === 0 && v6.wrong === 0, 'validar vacío no cuenta nada')
assert(v6.state.score === 0, 'validar vacío no cambia el puntaje')

console.log('test-validate: TODO OK')
