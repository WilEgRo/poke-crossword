/** Test del generador Autodefinido (refactor de Wilson, commit 37b24693).
 *
 * Genera muchas partidas por dificultad (Fácil/Medio/Difícil) con
 * getWordPoolForDifficulty y reporta por dificultad: partidas
 * válidas (validatePuzzle sin errores), fill ratio, palabras por
 * partida, Pokémon por partida, cruces, tamaño final del tablero y
 * bloques de foto. No hay plantillas: el tablero se construye por
 * intento y se queda con el mejor válido por llenado, Pokémon y
 * cruces. Todas las palabras son completas ('full'). */
import { DIFFICULTY_MAX_GEN, DIFFICULTY_REVEAL, getWordPoolForDifficulty } from '../src/lib/words'
import { fillRatio, generatePuzzle, validatePuzzle, type Puzzle } from '../src/lib/crossword'

const TRIALS = 30

function median(nums: number[]): number {
  const sorted = [...nums].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]
}

function dist<T extends string | number>(vals: T[]): string {
  const counts = new Map<T, number>()
  for (const v of vals) counts.set(v, (counts.get(v) ?? 0) + 1)
  return [...counts.entries()]
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .map(([v, n]) => `${v}:${n}`)
    .join(' ')
}

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`FALLO: ${msg}`)
  console.log(`  OK: ${msg}`)
}

// Regresión Starmie (2026-12-11): la pista no puede revelar el nombre
// ni en el texto ni en el patrón.
function checkNoNameLeak(p: Puzzle): string[] {
  const leaks: string[] = []
  for (const w of p.words) {
    const clueText = w.clue.kind === 'text' ? w.clue.text : ''
    const bare = (w.pattern ?? '').replace(/[^A-Z]/g, '')
    const display = w.entry.displayName.toUpperCase()
    if (clueText && (clueText.includes(w.word) || clueText.includes(display))) {
      leaks.push(`la pista de ${w.word} revela el nombre (${clueText})`)
    }
    if (bare && (bare === w.word || bare === display)) {
      leaks.push(`el patrón de ${w.word} revela el nombre completo`)
    }
  }
  return leaks
}

let totalErrors = 0
const summary: string[] = []

for (const diff of ['facil', 'medio', 'dificil'] as const) {
  const pool = getWordPoolForDifficulty(diff)
  const pokeInPool = pool.filter((e) => e.category === 'pokemon')
  const maxGen = Math.max(...pokeInPool.map((e) => e.generation ?? 1))
  console.log(`\n=== ${diff.toUpperCase()} (pool ${pool.length}, Pokémon ${pokeInPool.length}, hasta Gen ${maxGen}) ===`)
  assert(maxGen === DIFFICULTY_MAX_GEN[diff], `${diff}: el pool llega hasta Gen ${DIFFICULTY_MAX_GEN[diff]}`)

  const fills: number[] = []
  const wordCounts: number[] = []
  const pokeCounts: number[] = []
  const microCounts: number[] = []
  const extraCounts: number[] = []
  const crossingCells: number[] = []
  const sizes: string[] = []
  const templates: string[] = []
  const photos: number[] = []
  const lengths = new Map<number, number>()
  const categories = new Map<string, number>()
  let errors = 0
  let leaks = 0
  let nonFull = 0
  let badLength = 0
  let badReveal = 0
  let badPhoto = 0

  for (let i = 0; i < TRIALS; i++) {
    const p = generatePuzzle(pool, diff)
    const errs = validatePuzzle(p)
    if (errs.length > 0) {
      errors++
      console.log(`  juego ${i + 1}: ERRORES: ${errs.join(' | ')}`)
    }
    fills.push(fillRatio(p))
    wordCounts.push(p.words.length)
    pokeCounts.push(p.words.filter((w) => w.entry.category === 'pokemon').length)
    microCounts.push(p.words.filter((w) => w.entry.category === 'micro').length)
    extraCounts.push(p.words.filter((w) => w.entry.category !== 'pokemon' && w.entry.category !== 'micro').length)
    let crossings = 0
    for (const row of p.cells) {
      for (const cell of row) {
        if (cell && cell.type === 'letter' && cell.wordIds.length > 1) crossings++
      }
    }
    crossingCells.push(crossings)
    sizes.push(`${p.size}x${p.cols}`)
    templates.push(p.templateName)
    photos.push(p.photoBlocks.length)
    for (const w of p.words) {
      lengths.set(w.word.length, (lengths.get(w.word.length) ?? 0) + 1)
      categories.set(w.entry.category, (categories.get(w.entry.category) ?? 0) + 1)
      if (w.word !== w.entry.word || w.kind !== 'full') nonFull++
      if (w.word.length < 2 || (w.entry.category !== 'micro' && w.word.length < 3)) badLength++
      const allowed = DIFFICULTY_REVEAL[diff][w.clue.kind === 'sprite' ? 'sprite' : 'text']
      const revealed = [...(w.pattern ?? '')].filter((ch) => ch >= 'A' && ch <= 'Z').length
      if (revealed > allowed) badReveal++
    }
    if (p.photoBlocks.length !== 4 || p.words.filter((w) => w.featured).length !== 3) badPhoto++
    leaks += checkNoNameLeak(p).length
  }

  const valid = TRIALS - errors
  console.log(`  válidas: ${valid}/${TRIALS}`)
  console.log(`  tamaño: ${dist(sizes)}`)
  console.log(`  preset: ${dist(templates)}`)
  console.log(`  fill ratio: mediana ${median(fills).toFixed(2)} (min ${Math.min(...fills).toFixed(2)}, max ${Math.max(...fills).toFixed(2)})`)
  console.log(`  palabras/partida: mediana ${median(wordCounts)} (min ${Math.min(...wordCounts)}, max ${Math.max(...wordCounts)})`)
  console.log(`  Pokémon/partida: mediana ${median(pokeCounts)} (min ${Math.min(...pokeCounts)}, max ${Math.max(...pokeCounts)})`)
  console.log(`  micro/partida: mediana ${median(microCounts)}`)
  console.log(`  otras categorías (ataques/ciudades/líderes/objetos/tipos)/partida: mediana ${median(extraCounts)}`)
  console.log(`  casillas de cruce/partida: mediana ${median(crossingCells)}`)
  console.log(`  bloques de foto/partida: mediana ${median(photos)}`)
  console.log(`  largo de palabras: ${[...lengths.entries()].sort((a, b) => a[0] - b[0]).map(([l, n]) => `${l}:${n}`).join(' ')}`)
  console.log(`  categorías en el tablero: ${[...categories.entries()].sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c}:${n}`).join(' ')}`)

  assert(errors === 0, `${diff}: 0 partidas con errores de validación`)
  assert(leaks === 0, `${diff}: 0 fugas de nombre en pistas o patrones`)
  assert(nonFull === 0, `${diff}: todas las palabras son completas`)
  assert(badLength === 0, `${diff}: ninguna palabra de 1 letra, y ninguna no-micro de 2`)
  assert(badReveal === 0, `${diff}: ningún patrón revela más de lo permitido`)
  assert(badPhoto === 0, `${diff}: todas las partidas tienen 4 bloques de foto y 3 protagonistas`)
  totalErrors += errors
  summary.push(
    `${diff}: ${valid}/${TRIALS} válidas, fill mediana ${median(fills).toFixed(2)}, ${median(wordCounts)} palabras, ${median(pokeCounts)} Pokémon, ${median(microCounts)} micro, ${median(extraCounts)} otras, ${median(crossingCells)} cruces, tamaño ${dist(sizes)}`,
  )
}

console.log('\n=== RESUMEN ===')
for (const line of summary) console.log(`  ${line}`)
assert(totalErrors === 0, `total de partidas con errores: ${totalErrors}`)
console.log('test-generator: TODO OK')
