/** Test del generador: plantillas + reglas escandinavas en muchas partidas. */
import { getWordPool } from '../src/lib/words'
import {
  TEMPLATES,
  countSeparators,
  fillTemplate,
  generatePuzzle,
  slotsFromTemplate,
  validatePuzzle,
  fillRatio,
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
  for (let i = 0; i < 20; i++) {
    const { puzzle, nodes, duplicateClues } = fillTemplate(template, pool)
    nodesTotal += nodes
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
  }
  console.log(
    `  ${template.name}: huecos=${slots.length} [${lensStr}] éxito=${ok}/20 (${((ok / 20) * 100).toFixed(0)}%)` +
      ` nodos/intento=${Math.round(nodesTotal / 20)}` +
      (ok > 0 ? ` palabras=${words} separadoras=${seps} fill=${fill.toFixed(2)} pistas-duplicadas=${dups}` : ''),
  )
}

// --- Parte 2: generatePuzzle (plantilla o fallback) en 50 partidas ---
const TRIALS = 50
let perfect = 0
let totalErrors = 0
const fills: number[] = []
const wordCounts: number[] = []
const sepsCounts: number[] = []
const onesCounts: number[] = []
const twosCounts: number[] = []
let templateGames = 0
const errorKinds = new Map<string, number>()
for (let i = 0; i < TRIALS; i++) {
  const puzzle = generatePuzzle(pool, 6)
  if (puzzle.templateName) templateGames++
  const errors = validatePuzzle(puzzle)
  totalErrors += errors.length
  fills.push(fillRatio(puzzle))
  wordCounts.push(puzzle.words.length)
  sepsCounts.push(countSeparators(puzzle))
  onesCounts.push(puzzle.words.filter((w) => w.word.length === 1).length)
  twosCounts.push(puzzle.words.filter((w) => w.word.length === 2).length)
  if (errors.length === 0) perfect++
  for (const e of errors) {
    const kind = e.replace(/\(.*\)/, '(…)').slice(0, 60)
    errorKinds.set(kind, (errorKinds.get(kind) ?? 0) + 1)
  }
}
fills.sort((a, b) => a - b)
wordCounts.sort((a, b) => a - b)
sepsCounts.sort((a, b) => a - b)
console.log(`== generatePuzzle: partidas: ${TRIALS}`)
console.log(`válidas (0 errores): ${perfect} (${((perfect / TRIALS) * 100).toFixed(1)}%)`)
console.log(`con plantilla: ${templateGames}/${TRIALS} (${((templateGames / TRIALS) * 100).toFixed(0)}%), resto fallback por cruces`)
console.log(`errores totales: ${totalErrors}`)
console.log(`fill ratio: mediana ${fills[Math.floor(fills.length / 2)].toFixed(2)}, p90 ${fills[Math.floor(fills.length * 0.9)].toFixed(2)}, máx ${fills[fills.length - 1].toFixed(2)}`)
console.log(`palabras por partida: mediana ${wordCounts[Math.floor(wordCounts.length / 2)]}, máx ${wordCounts[wordCounts.length - 1]}`)
console.log(`palabras de 1 letra por partida: promedio ${(onesCounts.reduce((a, b) => a + b, 0) / TRIALS).toFixed(2)}, máx ${Math.max(...onesCounts)}`)
console.log(`palabras de 2 letras por partida: promedio ${(twosCounts.reduce((a, b) => a + b, 0) / TRIALS).toFixed(2)}, máx ${Math.max(...twosCounts)}`)
console.log(`separadoras por partida: mediana ${sepsCounts[Math.floor(sepsCounts.length / 2)]}`)
console.log('errores por tipo:')
for (const [k, v] of [...errorKinds.entries()].sort((a, b) => b[1] - a[1])) console.log(`  ${v}x ${k}`)
if (totalErrors > 0) throw new Error(`El generador produjo ${totalErrors} errores de validación en ${TRIALS} partidas`)
// Regresión Starmie: la pista nunca contiene el nombre completo.
const sample = generatePuzzle(pool, 6)
for (const w of sample.words) {
  const clue = (w.clue.text ?? '').toUpperCase()
  const hayNombre =
    clue.includes(w.entry.displayName.toUpperCase()) ||
    (w.word.length >= 4 && clue.replace(/\s+/g, '').includes(w.word))
  if (hayNombre) throw new Error(`La pista de ${w.word} revela el nombre`)
}
console.log('regresión Starmie OK: ninguna pista revela el nombre en la muestra')
