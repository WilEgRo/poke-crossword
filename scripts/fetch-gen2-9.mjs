/**
 * fetch-gen2-9.mjs — Descarga UNA sola vez los datos de Gen 2-9 para el
 * vocabulario del juego (src/data/words.json).
 *
 * Uso:
 *   node scripts/fetch-gen2-9.mjs
 *
 * Fuente: los CSV oficiales de PokéAPI (los mismos datos que sirve la
 * API REST, en https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv).
 * Se usan en vez de ~1.600 peticiones individuales a la API (límite
 * 100/min): son 7 archivos en total y se guardan en scripts/pokeapi-csv/
 * para no volver a descargarlos. Los ataques de Gen 1 ya estaban en
 * scripts/gen1-moves-es.json y se reutilizan tal cual.
 *
 * Salida:
 * - scripts/gen2-9-pokemon.json: Pokémon 152-1025 (id, nombre en español,
 *   tipos en inglés, sprite, generación). El nombre en español viene de
 *   pokemon_species_names.csv (idioma 7 = es); en español casi todos los
 *   nombres son iguales al inglés, salvo formas como Nidoran♀ o Ho-Oh.
 * - scripts/all-moves-es.json: los 938 ataques (id, en, es, type, power).
 *   Los 165 de Gen 1 se toman de scripts/gen1-moves-es.json si ya existe.
 *
 * El juego en runtime usa SOLO src/data/words.json, cero llamadas a PokéAPI.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CSV_DIR = join(ROOT, 'scripts', 'pokeapi-csv')
const OUT_POKEMON = join(ROOT, 'scripts', 'gen2-9-pokemon.json')
const OUT_MOVES = join(ROOT, 'scripts', 'all-moves-es.json')
const GEN1_MOVES = join(ROOT, 'scripts', 'gen1-moves-es.json')
const BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv'

const FILES = ['moves', 'move_names', 'pokemon', 'pokemon_species_names', 'pokemon_types', 'types', 'languages']

function parseCsv(text) {
  const lines = text.split('\n').filter((l) => l.trim() !== '')
  const headers = splitRow(lines[0])
  return lines.slice(1).map((line) => {
    const values = splitRow(line)
    const row = {}
    headers.forEach((h, i) => { row[h] = values[i] ?? '' })
    return row
  })
}

// CSV simple con comillas dobles (los nombres con coma vienen entrecomillados).
function splitRow(line) {
  const out = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i++ } else { quoted = !quoted }
    } else if (ch === ',' && !quoted) {
      out.push(cur); cur = ''
    } else {
      cur += ch
    }
  }
  out.push(cur)
  return out
}

function genOf(id) {
  if (id <= 151) return 1
  if (id <= 251) return 2
  if (id <= 386) return 3
  if (id <= 493) return 4
  if (id <= 649) return 5
  if (id <= 721) return 6
  if (id <= 809) return 7
  if (id <= 905) return 8
  return 9
}

function displayNameFromIdentifier(identifier) {
  return identifier
    .split('-')
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : p))
    .join(' ')
}

async function main() {
  await mkdir(CSV_DIR, { recursive: true })
  const csv = {}
  for (const name of FILES) {
    const path = join(CSV_DIR, `${name}.csv`)
    if (existsSync(path)) {
      console.log(`  reutilizo ${name}.csv (ya descargado)`)
    } else {
      console.log(`  descargo ${name}.csv ...`)
      const res = await fetch(`${BASE}/${name}.csv`)
      if (!res.ok) throw new Error(`HTTP ${res.status} en ${name}.csv`)
      await writeFile(path, await res.text(), 'utf-8')
    }
    csv[name] = parseCsv(await readFile(path, 'utf-8'))
  }
  // Idioma español: verificar que el id 7 es "es".
  const langEs = csv.languages.find((l) => l.iso639 === 'es')
  console.log(`  idioma es en languages.csv: id=${langEs?.id} (iso639=${langEs?.iso639})`)
  if (!langEs || langEs.id !== '7') throw new Error('No se pudo confirmar que el idioma español es el id 7')

  // Tipos: id -> identificador en inglés (types.csv).
  const typeById = new Map(csv.types.map((r) => [r.id, r.identifier.toLowerCase()]))
  const typeIds = new Map()
  for (const row of csv.pokemon_types) {
    if (!typeIds.has(row.pokemon_id)) typeIds.set(row.pokemon_id, [])
    typeIds.get(row.pokemon_id).push({ slot: Number(row.slot), type: typeById.get(row.type_id) ?? '' })
  }

  // Nombres de especie en español.
  const speciesEs = new Map()
  for (const row of csv.pokemon_species_names) {
    if (row.local_language_id === '7') speciesEs.set(row.pokemon_species_id, row.name)
  }

  // Pokémon 152-1025.
  const pokemon = []
  for (const row of csv.pokemon) {
    const id = Number(row.id)
    if (id < 152 || id > 1025) continue
    const speciesId = Number(row.species_id)
    const types = (typeIds.get(row.id) ?? [])
      .sort((a, b) => a.slot - b.slot)
      .map((t) => t.type)
      .filter(Boolean)
    const displayName = speciesEs.get(String(speciesId)) ?? displayNameFromIdentifier(row.identifier)
    pokemon.push({
      id,
      name: row.identifier.toUpperCase().replace(/[^A-Z]/g, ''),
      nameEn: row.identifier,
      displayName,
      types,
      spriteUrl: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
      generation: genOf(id),
    })
  }
  pokemon.sort((a, b) => a.id - b.id)
  console.log(`  pokémon Gen 2-9: ${pokemon.length} (ids ${pokemon[0]?.id}-${pokemon[pokemon.length - 1]?.id})`)
  const noTypes = pokemon.filter((p) => p.types.length === 0)
  if (noTypes.length > 0) console.log(`  AVISO: ${noTypes.length} pokémon sin tipos: ${noTypes.slice(0, 10).map((p) => p.id).join(', ')}`)
  await writeFile(OUT_POKEMON, JSON.stringify(pokemon, null, 1) + '\n', 'utf-8')

  // Ataques 1-938: nombre en español + tipo + potencia.
  const typeNameById = new Map(csv.types.map((r) => [r.id, r.identifier.toLowerCase()]))
  const moveEs = new Map()
  for (const row of csv.move_names) {
    if (row.local_language_id === '7') moveEs.set(row.move_id, row.name)
  }
  let gen1Moves = []
  if (existsSync(GEN1_MOVES)) {
    gen1Moves = JSON.parse(await readFile(GEN1_MOVES, 'utf-8'))
    console.log(`  reutilizo ${gen1Moves.length} ataques Gen 1 de scripts/gen1-moves-es.json`)
  }
  const gen1ById = new Map(gen1Moves.map((m) => [m.id, m]))
  const moves = []
  for (const row of csv.moves) {
    const id = Number(row.id)
    if (id < 1 || id > 938) continue
    const prev = gen1ById.get(id)
    const es = prev?.es ?? moveEs.get(String(id)) ?? null
    moves.push({
      id,
      en: row.identifier,
      es,
      type: typeNameById.get(row.type_id) ?? '',
      power: row.power === '' ? null : Number(row.power),
    })
  }
  moves.sort((a, b) => a.id - b.id)
  const noEs = moves.filter((m) => !m.es)
  console.log(`  ataques 1-938: ${moves.length}, sin nombre en español: ${noEs.length}${noEs.length ? ` (${noEs.slice(0, 5).map((m) => m.en).join(', ')})` : ''}`)
  // Verificación: el ataque 1 en español debe ser Destructor.
  const m1 = moves.find((m) => m.id === 1)
  console.log(`  verificación: ataque 1 = ${m1?.en} / ${m1?.es} (esperado: pound / Destructor)`)
  if (m1?.es !== 'Destructor') throw new Error(`El ataque 1 no es Destructor en español (fue ${m1?.es})`)
  await writeFile(OUT_MOVES, JSON.stringify(moves, null, 1) + '\n', 'utf-8')
  console.log(`  -> ${OUT_POKEMON}`)
  console.log(`  -> ${OUT_MOVES}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
