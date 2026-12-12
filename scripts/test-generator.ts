/** Test del generador: plantillas + reglas escandinavas en muchas partidas. */
import { getWordPool, DIFFICULTY_REVEAL } from '../src/lib/words'
import {
  TEMPLATES,
  countSeparators,
  fillTemplate,
  generatePuzzle,
  slotsFromTemplate,
  validatePuzzle,
  fillRatio,
  type Difficulty,
} from '../src/lib/crossword'

const pool = getWordPool()

// --- Parte 1: ¿se llena cada plantilla? (backtracking, 20 intentos) ---
console.log('== Plantillas ==')
for (const template of TEMPLATES) {
  const slots = slotsFromTemplate(template)
  const lens = new Map<number, number>()
  for (const s of slots) lens.set(s.length, (lens.get(s.length) ?? 0) + 1)
  const lensStr = [...lens.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([l, n]) => `${n}x${l}`)
    .join(' ')
  let ok = 0
  let nodesTotal = 0
  let words = 0
  let seps = 0
  let fill = 0
  let dups = 0
  let truncTotal = 0
  let wildTotal = 0
  let cortTotal = 0
  const deadSlots = new Map<string, number>()
  for (let i = 0; i < 20; i++) {
    const { puzzle, nodes, duplicateClues, truncated, wildcard, cortada, deadSlot } = fillTemplate(template, pool)
    nodesTotal += nodes
    if (deadSlot) {
      const key = `${deadSlot.direction} ${deadSlot.length} en (${deadSlot.row},${deadSlot.col})`
      deadSlots.set(key, (deadSlots.get(key) ?? 0) + 1)
    }
    if (!puzzle) continue
    const errors = validatePuzzle(puzzle)
    if (errors.length > 0) {
      console.log(`  ${template.name}: puzzle generado con errores: ${errors.slice(0, 3).join(' | ')}`)
      continue
    }
    ok++
    words = puzzle.words.length
    seps = countSeparators(puzzle)
    fill = fillRatio(puzzle)
    dups = duplicateClues
    truncTotal += truncated
    wildTotal += wildcard
    cortTotal += cortada
  }
  const deadStr = [...deadSlots.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, n]) => `${k} (${n}x)`).join(', ')
  console.log(
    `  ${template.name} (${template.difficulty} ${template.rows.length}x${template.rows[0]?.length ?? template.rows.length}): huecos=${slots.length} [${lensStr}] éxito=${ok}/20 (${((ok / 20) * 100).toFixed(0)}%)` +
      ` nodos/intento=${Math.round(nodesTotal / 20)}` +
      (ok > 0 ? ` palabras=${words} recortes=${(truncTotal / ok).toFixed(1)}/partida comodines=${(wildTotal / ok).toFixed(1)}/partida cortadas=${(cortTotal / ok).toFixed(1)}/partida separadoras=${seps} fill=${fill.toFixed(2)} pistas-duplicadas=${dups}` : '') +
      (deadStr ? ` hueco-que-mata: ${deadStr}` : ''),
  )
}

// --- Parte 2: generatePuzzle por dificultad (tablero adaptable) ---
// El tamaño ya NO es fijo por dificultad (2026-12-12): el
// generador prueba plantillas desde 7x7 hasta 12x12 y usa la
// primera que se llene; si ninguna se llena, cae al respaldo por
// cruces a 10x10. Acá se reporta en qué tamaño termina cada
// partida, cuántas salen con plantilla y cuántas caen al respaldo.
function median(nums: number[]): number {
  const s = [...nums].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)]
}

/** Letras reveladas por un patrón: solo cuentan las de palabras
 * completas y cortadas (los patrones de recorte/comodín muestran
 * letras que ya están en el tablero, así que no regalan nada). */
function revealedLetters(pattern: string, kind: string): number {
  if (kind === 'truncated' || kind === 'wildcard') return 0
  return [...pattern].filter((ch) => ch >= 'A' && ch <= 'Z').length
}

const DIFFICULTIES: Difficulty[] = ['facil', 'medio', 'dificil']
const TRIALS = 50
let totalErrors = 0
const errorKinds = new Map<string, number>()
for (const difficulty of DIFFICULTIES) {
  let perfect = 0
  const fills: number[] = []
  const wordCounts: number[] = []
  const sepsCounts: number[] = []
  const onesCounts: number[] = []
  const twosCounts: number[] = []
  const truncCounts: number[] = []
  const wildCounts: number[] = []
  const cortCounts: number[] = []
  const lengthDist = new Map<number, number>()
  const sizeDist = new Map<string, number>()
  const revealDist = new Map<number, number>()
  let templateGames = 0
  let maxRevealSeen = 0
  for (const i of Array.from({ length: TRIALS }, (_, k) => k)) {
    const puzzle = generatePuzzle(pool, difficulty, 6)
    sizeDist.set(`${puzzle.size}x${puzzle.cols ?? puzzle.size}`, (sizeDist.get(`${puzzle.size}x${puzzle.cols ?? puzzle.size}`) ?? 0) + 1)
    if (puzzle.templateName) templateGames++
    const errors = validatePuzzle(puzzle)
    totalErrors += errors.length
    fills.push(fillRatio(puzzle))
    wordCounts.push(puzzle.words.length)
    sepsCounts.push(countSeparators(puzzle))
    onesCounts.push(puzzle.words.filter((w) => w.word.length === 1).length)
    twosCounts.push(puzzle.words.filter((w) => w.word.length === 2).length)
    truncCounts.push(puzzle.words.filter((w) => w.kind === 'truncated').length)
    wildCounts.push(puzzle.words.filter((w) => w.kind === 'wildcard').length)
    cortCounts.push(puzzle.words.filter((w) => w.kind === 'cortada').length)
    for (const w of puzzle.words) {
      lengthDist.set(w.word.length, (lengthDist.get(w.word.length) ?? 0) + 1)
      // El patrón no puede revelar más letras de las que permite
      // la dificultad para esa pista (sprite o texto).
      const allowed = DIFFICULTY_REVEAL[difficulty][w.clue.kind === 'sprite' ? 'sprite' : 'text']
      const revealed = revealedLetters(w.pattern ?? '', w.kind)
      revealDist.set(revealed, (revealDist.get(revealed) ?? 0) + 1)
      maxRevealSeen = Math.max(maxRevealSeen, revealed)
      if (revealed > allowed) {
        throw new Error(
          `${difficulty}: el patrón de ${w.word} (${w.pattern}) revela ${revealed} letras, máximo ${allowed} para pista ${w.clue.kind}`,
        )
      }
    }
    if (errors.length === 0) perfect++
    for (const e of errors) {
      const kind = e.replace(/\(.*\)/, '(…)').slice(0, 60)
      errorKinds.set(kind, (errorKinds.get(kind) ?? 0) + 1)
    }
  }
  fills.sort((a, b) => a - b)
  const distStr = [...lengthDist.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([l, n]) => `${l}:${n}`)
    .join(' ')
  const sizeStr = [...sizeDist.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([s, n]) => `${s}:${n}`)
    .join(' ')
  const revealStr = [...revealDist.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([r, n]) => `${r}:${n}`)
    .join(' ')
  console.log(`== generatePuzzle ${difficulty}: partidas: ${TRIALS}`)
  console.log(`válidas (0 errores): ${perfect} (${((perfect / TRIALS) * 100).toFixed(1)}%)`)
  console.log(`con plantilla: ${templateGames}/${TRIALS} (${((templateGames / TRIALS) * 100).toFixed(0)}%), resto fallback por cruces`)
  console.log(`tamaño final (adaptable): ${sizeStr}`)
  console.log(`fill ratio: mediana ${median(fills).toFixed(2)}, p90 ${fills[Math.floor(fills.length * 0.9)].toFixed(2)}, máx ${fills[fills.length - 1].toFixed(2)}`)
  console.log(`palabras por partida: mediana ${median(wordCounts)}, máx ${Math.max(...wordCounts)}`)
  console.log(`palabras de 1 letra por partida: promedio ${(onesCounts.reduce((a, b) => a + b, 0) / TRIALS).toFixed(2)}, máx ${Math.max(...onesCounts)}`)
  console.log(`palabras de 2 letras por partida: promedio ${(twosCounts.reduce((a, b) => a + b, 0) / TRIALS).toFixed(2)}, máx ${Math.max(...twosCounts)}`)
  console.log(`recortes por partida: promedio ${(truncCounts.reduce((a, b) => a + b, 0) / TRIALS).toFixed(2)}, máx ${Math.max(...truncCounts)}`)
  console.log(`comodines por partida: promedio ${(wildCounts.reduce((a, b) => a + b, 0) / TRIALS).toFixed(2)}, máx ${Math.max(...wildCounts)}`)
  console.log(`cortadas por partida: promedio ${(cortCounts.reduce((a, b) => a + b, 0) / TRIALS).toFixed(2)}, máx ${Math.max(...cortCounts)}`)
  console.log(`separadoras por partida: mediana ${median(sepsCounts)} (deben ser 0 en tableros de plantilla)`)
  console.log(`letras reveladas por patrón: ${revealStr} (máximo ${maxRevealSeen})`)
  console.log(`distribución de longitudes (total ${TRIALS} partidas): ${distStr}`)
}
console.log(`errores totales: ${totalErrors}`)
console.log('errores por tipo:')
for (const [k, v] of [...errorKinds.entries()].sort((a, b) => b[1] - a[1])) console.log(`  ${v}x ${k}`)
if (totalErrors > 0) throw new Error(`El generador produjo ${totalErrors} errores de validación en ${TRIALS * DIFFICULTIES.length} partidas`)
// Regresión Starmie: la pista nunca contiene el nombre completo.
// Tampoco el patrón: con los blancos quitados nunca puede ser el
// nombre (corrección de Wilson, 2026-12-12).
const sample = generatePuzzle(pool, 'medio', 6)
for (const w of sample.words) {
  const clue = (w.clue.text ?? '').toUpperCase()
  const hayNombre =
    clue.includes(w.entry.displayName.toUpperCase()) ||
    (w.word.length >= 4 && clue.replace(/\s+/g, '').includes(w.word))
  if (hayNombre) throw new Error(`La pista de ${w.word} revela el nombre`)
  const patternBare = (w.pattern ?? '').replace(/[_\u2026]/g, '')
  if (patternBare === w.entry.word || patternBare === w.entry.displayName.toUpperCase()) {
    throw new Error(`El patrón de ${w.word} revela el nombre`)
  }
}
console.log('regresión Starmie OK: ninguna pista ni patrón revela el nombre en la muestra')
