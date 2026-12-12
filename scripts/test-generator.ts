/** Test del generador: valida las 5 reglas en muchas partidas. */
import { getPokemonByGeneration } from '../src/lib/pokemon-data'
import { generatePuzzle, validatePuzzle, fillRatio } from '../src/lib/crossword'

const pool = getPokemonByGeneration(1).filter((p) => p.name.length >= 4)
const TRIALS = 50
let perfect = 0
let totalErrors = 0
const fills: number[] = []
const wordCounts: number[] = []
const errorKinds = new Map<string, number>()
for (let i = 0; i < TRIALS; i++) {
  const puzzle = generatePuzzle(pool, 6)
  const errors = validatePuzzle(puzzle)
  totalErrors += errors.length
  fills.push(fillRatio(puzzle))
  wordCounts.push(puzzle.words.length)
  if (errors.length === 0) perfect++
  for (const e of errors) {
    const kind = e.replace(/\(.*\)/, '(…)').slice(0, 60)
    errorKinds.set(kind, (errorKinds.get(kind) ?? 0) + 1)
  }
}
fills.sort((a, b) => a - b)
wordCounts.sort((a, b) => a - b)
console.log(`partidas: ${TRIALS}`)
console.log(`válidas (0 errores): ${perfect} (${((perfect / TRIALS) * 100).toFixed(1)}%)`)
console.log(`errores totales: ${totalErrors}`)
console.log(`fill ratio: mediana ${fills[Math.floor(fills.length / 2)].toFixed(2)}, p90 ${fills[Math.floor(fills.length * 0.9)].toFixed(2)}, máx ${fills[fills.length - 1].toFixed(2)}`)
console.log(`palabras por partida: mediana ${wordCounts[Math.floor(wordCounts.length / 2)]}, máx ${wordCounts[wordCounts.length - 1]}`)
console.log('errores por tipo:')
for (const [k, v] of [...errorKinds.entries()].sort((a, b) => b[1] - a[1])) console.log(`  ${v}x ${k}`)
// Regresión Starmie: la pista nunca contiene el nombre.
const sample = generatePuzzle(pool, 6)
for (const w of sample.words) {
  const hayNombre =
    (w.clue.text ?? '').toUpperCase().includes(w.pokemon.displayName.toUpperCase()) ||
    (w.clue.text ?? '').toUpperCase().includes(w.word)
  if (hayNombre) throw new Error(`La pista de ${w.word} revela el nombre`)
}
console.log('regresión Starmie OK: ninguna pista revela el nombre en la muestra')
