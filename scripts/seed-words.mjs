/**
 * seed-words.mjs — Genera el vocabulario unificado de Gen 1 (`src/data/words.json`).
 *
 * Uso:
 *   node scripts/seed-words.mjs                 # usa los JSON locales ya descargados
 *   node scripts/seed-words.mjs --fetch-moves   # vuelve a descargar los 165 ataques de PokéAPI
 *
 * Fuentes (todo en español, todo de la primera generación):
 * - Pokémon Gen 1: `src/data/gen1.json` (151, generado con seed-pokeapi.mjs).
 * - Ataques Gen 1: `scripts/gen1-moves-es.json` (165 movimientos con nombre
 *   en español, tipo y potencia, descargados una sola vez de PokéAPI).
 *   Con --fetch-moves se regenera ese archivo (165 peticiones, 350 ms
 *   entre peticiones, ~100/min, por debajo del límite de PokéAPI).
 * - Ciudades, líderes de gimnasio, objetos y tipos: listas manuales
 *   escritas en este archivo, con su pista en español.
 *
 * Salida: `src/data/words.json` con una entrada por palabra y una entrada
 * de ABREVIATURA por cada entrada original:
 * - La abreviatura son las INICIALES del nombre completo, como pidió
 *   Wilson: "Pueblo Paleta" -> PP, "Bici de Carrera" -> BC,
 *   "Máquina Técnica" -> MT, "Pikachu" -> P, "Mewtwo" -> M.
 * - La pista de una abreviatura es la pista de su entrada original
 *   (el sprite, o su descripción), sin revelar el nombre.
 * - Las abreviaturas de 1 letra solo se usan en huecos de 1 casilla,
 *   las de 2 en huecos de 2.
 *
 * El juego en runtime usa SOLO este JSON local, cero llamadas a PokéAPI.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const GEN1_PATH = join(ROOT, 'src', 'data', 'gen1.json')
const MOVES_PATH = join(ROOT, 'scripts', 'gen1-moves-es.json')
const OUT_PATH = join(ROOT, 'src', 'data', 'words.json')
const DELAY_MS = 350

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function clean(word) {
  return String(word ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
}

const STOP = new Set(['DE', 'LA', 'EL'])
function initials(sourceName) {
  const parts = String(sourceName)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .split(/[\s\-.,']+/)
    .map((p) => p.replace(/[^A-Z]/g, ''))
    .filter((p) => p && !STOP.has(p))
  return parts.map((p) => p[0]).join('')
}

function slug(text) {
  return clean(text).toLowerCase() || 'x'
}

const TYPE_ES = {
  normal: 'NORMAL',
  fire: 'FUEGO',
  water: 'AGUA',
  electric: 'ELÉCTRICO',
  grass: 'PLANTA',
  ice: 'HIELO',
  fighting: 'LUCHA',
  poison: 'VENENO',
  ground: 'TIERRA',
  flying: 'VOLADOR',
  psychic: 'PSÍQUICO',
  bug: 'BICHO',
  rock: 'ROCA',
  ghost: 'FANTASMA',
  dragon: 'DRAGÓN',
}

// --- Listas manuales (Gen 1, en español) ---
// Cada pista es texto propio y corto, y nunca contiene el nombre de la respuesta.

const CITIES = [
  { name: 'Pueblo Paleta', clue: 'Pueblo donde vive Ash, en Kanto' },
  { name: 'Ciudad Verde', clue: 'Primera ciudad de Kanto' },
  { name: 'Ciudad Plateada', clue: 'Ciudad con gimnasio de roca' },
  { name: 'Ciudad Celeste', clue: 'Ciudad con gimnasio de agua' },
  { name: 'Ciudad Carmín', clue: 'Ciudad portuaria con gimnasio eléctrico' },
  { name: 'Pueblo Lavanda', clue: 'Pueblo con la Torre Pokémon' },
  { name: 'Ciudad Azulona', clue: 'Ciudad con gimnasio de planta' },
  { name: 'Ciudad Fucsia', clue: 'Ciudad con gimnasio de veneno' },
  { name: 'Ciudad Azafrán', clue: 'Ciudad con gimnasio psíquico' },
  { name: 'Isla Canela', clue: 'Isla con gimnasio de fuego' },
  { name: 'Meseta Añil', clue: 'Meseta de la Liga Pokémon' },
]

const LEADERS = [
  { name: 'Brock', clue: 'Líder de gimnasio de tipo roca' },
  { name: 'Misty', clue: 'Líder de gimnasio de tipo agua' },
  { name: 'Lt. Surge', clue: 'Líder de gimnasio de tipo eléctrico' },
  { name: 'Erika', clue: 'Líder de gimnasio de tipo planta' },
  { name: 'Koga', clue: 'Líder de gimnasio de tipo veneno' },
  { name: 'Sabrina', clue: 'Líder de gimnasio de tipo psíquico' },
  { name: 'Blaine', clue: 'Líder de gimnasio de tipo fuego' },
  { name: 'Giovanni', clue: 'Líder del Team Rocket y de gimnasio de tipo tierra' },
]

const OBJECTS = [
  { name: 'Poké Ball', clue: 'Bola para atrapar Pokémon' },
  { name: 'Poción', clue: 'Restaura 20 PS' },
  { name: 'Antídoto', clue: 'Cura el envenenamiento' },
  { name: 'Superpoción', clue: 'Restaura 50 PS' },
  { name: 'Hiperpoción', clue: 'Restaura 200 PS' },
  { name: 'Revivir', clue: 'Despierta a un Pokémon debilitado' },
  { name: 'Repelente', clue: 'Aleja Pokémon salvajes' },
  { name: 'Bicicleta', clue: 'Vehículo de dos ruedas para ir más rápido' },
  { name: 'Bici de Carrera', clue: 'Bici rápida que se consigue en Ciudad Azafrán' },
  { name: 'Máquina Técnica', clue: 'Máquina que enseña un ataque' },
  { name: 'Máquina Oculta', clue: 'Máquina que enseña un ataque fuera de combate' },
  { name: 'Cuerda Huida', clue: 'Para salir de una cueva' },
  { name: 'Piedra Lunar', clue: 'Piedra que evoluciona a algunos Pokémon' },
  { name: 'Caramelo Raro', clue: 'Sube un nivel a un Pokémon' },
  { name: 'Flauta', clue: 'Despierta a Snorlax' },
]

const TYPES = [
  { name: 'Normal', clue: 'Tipo de Rattata' },
  { name: 'Fuego', clue: 'Tipo de Charmander' },
  { name: 'Agua', clue: 'Tipo de Squirtle' },
  { name: 'Eléctrico', clue: 'Tipo de Pikachu' },
  { name: 'Planta', clue: 'Tipo de Bulbasaur' },
  { name: 'Hielo', clue: 'Tipo de Articuno' },
  { name: 'Lucha', clue: 'Tipo de Machamp' },
  { name: 'Veneno', clue: 'Tipo de Gengar' },
  { name: 'Tierra', clue: 'Tipo de Cubone' },
  { name: 'Volador', clue: 'Tipo de Pidgey' },
  { name: 'Psíquico', clue: 'Tipo de Mewtwo' },
  { name: 'Bicho', clue: 'Tipo de Caterpie' },
  { name: 'Roca', clue: 'Tipo de Brock' },
  { name: 'Fantasma', clue: 'Tipo de Gastly' },
  { name: 'Dragón', clue: 'Tipo de Dratini' },
]

async function fetchMoves() {
  const listRes = await fetch('https://pokeapi.co/api/v2/move?limit=1000')
  if (!listRes.ok) throw new Error(`HTTP ${listRes.status} al listar movimientos`)
  const list = await listRes.json()
  const gen1 = list.results.filter((m) => Number(m.url.split('/').filter(Boolean).pop()) <= 165)
  const out = []
  for (const m of gen1) {
    const res = await fetch(m.url)
    if (!res.ok) throw new Error(`HTTP ${res.status} en ${m.url}`)
    const d = await res.json()
    const es = d.names.find((n) => n.language.name === 'es')
    out.push({ id: d.id, en: d.name, es: es?.name ?? null, type: d.type.name, power: d.power })
    await delay(DELAY_MS)
  }
  await writeFile(MOVES_PATH, JSON.stringify(out, null, 1) + '\n', 'utf-8')
  console.log(`  movimientos descargados: ${out.length} -> scripts/gen1-moves-es.json`)
  return out
}

async function main() {
  const fetchFlag = process.argv.includes('--fetch-moves')
  let moves
  if (fetchFlag) {
    moves = await fetchMoves()
  } else {
    moves = JSON.parse(await readFile(MOVES_PATH, 'utf-8'))
  }
  const gen1 = JSON.parse(await readFile(GEN1_PATH, 'utf-8'))

  const words = []
  const add = (entry) => {
    words.push(entry)
    return entry
  }

  // Pokémon (con sprite y descripción en español de gen1.json).
  // La pista que se muestra es el sprite o el texto de tipo (ver
  // makeClueFor); la descripción de Pokédex se guarda como dato pero
  // no se muestra como pista, porque a veces contiene el nombre.
  for (const p of gen1.pokemon) {
    add({
      id: `pokemon-${p.id}`,
      word: clean(p.displayName),
      displayName: p.displayName,
      sourceName: p.displayName,
      category: 'pokemon',
      clueText: '',
      clueKind: 'sprite',
      spriteUrl: p.spriteUrl ?? '',
      types: p.types ?? [],
      isAbbrev: false,
      sourceId: null,
    })
  }
  // Ataques en español.
  for (const m of moves) {
    if (!m.es) continue
    const typeEs = TYPE_ES[m.type] ?? m.type.toUpperCase()
    // Si el nombre del ataque ES el nombre del tipo (p. ej. "Psíquico"),
    // la pista no puede llevar el tipo o revelaría la respuesta.
    const clueText =
      clean(m.es) === clean(typeEs)
        ? `ATAQUE\nPOT ${m.power ?? '—'}`
        : `ATAQUE\nTIPO ${typeEs}\nPOT ${m.power ?? '—'}`
    add({
      id: `move-${m.id}`,
      word: clean(m.es),
      displayName: m.es,
      sourceName: m.es,
      category: 'ataque',
      clueText,
      clueKind: 'text',
      spriteUrl: '',
      types: [m.type],
      isAbbrev: false,
      sourceId: null,
    })
  }
  for (const c of CITIES) {
    add({
      id: `city-${slug(c.name)}`,
      word: clean(c.name),
      displayName: c.name,
      sourceName: c.name,
      category: 'ciudad',
      clueText: c.clue,
      clueKind: 'text',
      spriteUrl: '',
      types: [],
      isAbbrev: false,
      sourceId: null,
    })
  }
  for (const l of LEADERS) {
    add({
      id: `leader-${slug(l.name)}`,
      word: clean(l.name),
      displayName: l.name,
      sourceName: l.name,
      category: 'lider',
      clueText: l.clue,
      clueKind: 'text',
      spriteUrl: '',
      types: [],
      isAbbrev: false,
      sourceId: null,
    })
  }
  for (const o of OBJECTS) {
    add({
      id: `object-${slug(o.name)}`,
      word: clean(o.name),
      displayName: o.name,
      sourceName: o.name,
      category: 'objeto',
      clueText: o.clue,
      clueKind: 'text',
      spriteUrl: '',
      types: [],
      isAbbrev: false,
      sourceId: null,
    })
  }
  for (const t of TYPES) {
    add({
      id: `type-${slug(t.name)}`,
      word: clean(t.name),
      displayName: t.name,
      sourceName: t.name,
      category: 'tipo',
      clueText: t.clue,
      clueKind: 'text',
      spriteUrl: '',
      types: [],
      isAbbrev: false,
      sourceId: null,
    })
  }

  // Abreviaturas por iniciales (regla de Wilson).
  const full = [...words]
  for (const entry of full) {
    const abbr = initials(entry.sourceName)
    if (!abbr || abbr === entry.word) continue
    words.push({
      id: `${entry.id}-abbr`,
      word: abbr,
      displayName: entry.displayName,
      sourceName: entry.sourceName,
      category: entry.category,
      clueText: entry.clueText,
      clueKind: entry.clueKind,
      spriteUrl: entry.spriteUrl,
      types: entry.types,
      isAbbrev: true,
      sourceId: entry.id,
    })
  }

  const out = {
    generation: 1,
    count: words.length,
    source: 'PokéAPI (Pokémon y ataques) + listas manuales (ciudades, líderes, objetos, tipos)',
    generatedAt: new Date().toISOString(),
    note: 'Vocabulario unificado Gen 1 en español, con abreviaturas por iniciales. Uso local, sin llamadas en runtime.',
    words,
  }
  await writeFile(OUT_PATH, JSON.stringify(out, null, 1) + '\n', 'utf-8')
  const byCat = {}
  for (const w of words) byCat[w.category] = (byCat[w.category] ?? 0) + 1
  console.log(`  palabras: ${words.length} (${JSON.stringify(byCat)})`)
  console.log(`  abreviaturas: ${words.filter((w) => w.isAbbrev).length} (1 letra: ${words.filter((w) => w.isAbbrev && w.word.length === 1).length}, 2 letras: ${words.filter((w) => w.isAbbrev && w.word.length === 2).length})`)
  console.log(`  -> ${OUT_PATH}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
