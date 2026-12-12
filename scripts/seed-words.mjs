/**
 * seed-words.mjs — Genera el vocabulario unificado de Gen 1-9 (`src/data/words.json`).
 *
 * Uso:
 *   node scripts/seed-words.mjs                 # usa los JSON locales ya descargados
 *   node scripts/fetch-gen2-9.mjs               # regenera las fuentes de Gen 2-9 y de ataques
 *
 * Fuentes (todo en español):
 * - Pokémon Gen 1: `src/data/gen1.json` (151, generado con seed-pokeapi.mjs).
 * - Pokémon Gen 2-9: `scripts/gen2-9-pokemon.json` (874, ids 152-1025,
 *   generado con fetch-gen2-9.mjs desde los CSV oficiales de PokéAPI).
 * - Ataques: `scripts/all-moves-es.json` (920 movimientos con nombre en
 *   español, tipo y potencia; los 165 de Gen 1 se reutilizan de
 *   scripts/gen1-moves-es.json). Los ids 921-938 no existen en el CSV
 *   de PokéAPI usado (son movimientos agregados después).
 * - Ciudades, líderes de gimnasio, objetos y tipos: listas manuales
 *   escritas en este archivo, con su pista en español. Siguen siendo
 *   Gen 1 (Kanto): no se agregaron ciudades/líderes de otras generaciones.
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
 * - Si dos entradas distintas dan la misma palabra colocada (p. ej.
 *   Porygon y Porygon2 -> PORYGON), solo se queda la primera y la otra
 *   se descarta, para no tener la misma respuesta dos veces en el tablero.
 *
 * El juego en runtime usa SOLO este JSON local, cero llamadas a PokéAPI.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const GEN1_PATH = join(ROOT, 'src', 'data', 'gen1.json')
const GEN29_PATH = join(ROOT, 'scripts', 'gen2-9-pokemon.json')
const MOVES_PATH = join(ROOT, 'scripts', 'all-moves-es.json')
const OUT_PATH = join(ROOT, 'src', 'data', 'words.json')

function clean(word) {
  return String(word ?? '')
    .replace(/♀/g, 'F')
    .replace(/♂/g, 'M')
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
  dark: 'SINIESTRO',
  steel: 'ACERO',
  fairy: 'HADA',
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

async function main() {
  if (process.argv.includes('--fetch-moves')) {
    console.log('  --fetch-moves ya no se usa: corré node scripts/fetch-gen2-9.mjs para regenerar las fuentes.')
  }
  const moves = JSON.parse(await readFile(MOVES_PATH, 'utf-8'))
  const gen1 = JSON.parse(await readFile(GEN1_PATH, 'utf-8'))
  const gen29 = JSON.parse(await readFile(GEN29_PATH, 'utf-8'))

  const words = []
  const seenWords = new Set()
  let duplicates = 0
  const add = (entry) => {
    if (seenWords.has(entry.word)) {
      duplicates++
      return null
    }
    seenWords.add(entry.word)
    words.push(entry)
    return entry
  }

  // Pokémon Gen 1 (con sprite y descripción en español de gen1.json)
  // y Gen 2-9 (con sprite y tipos de fetch-gen2-9.mjs).
  // La pista que se muestra es el sprite o el texto de tipo (ver
  // makeClueFor); la descripción de Pokédex se guarda como dato pero
  // no se muestra como pista, porque a veces contiene el nombre.
  const allPokemon = [
    ...gen1.pokemon.map((p) => ({ ...p, generation: 1 })),
    ...gen29.map((p) => ({ ...p, generation: p.generation })),
  ]
  for (const p of allPokemon) {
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
      generation: p.generation ?? 1,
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
  // Se agregan con push, NO con add(): varias fuentes distintas
  // pueden dar la misma abreviatura (p. ej. "P" de Pikachu y "P"
  // de Pidgey, con sprites distintos), y el tablero puede necesitar
  // la misma letra en dos huecos de 1 con pistas distintas. El
  // solver distingue por sourceId, no por palabra. La deduplicación
  // por palabra solo vale para las entradas completas (arriba).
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
      generation: entry.generation,
      isAbbrev: true,
      sourceId: entry.id,
    })
  }

  const out = {
    generation: 9,
    count: words.length,
    source: 'PokéAPI (Pokémon Gen 1-9 y ataques 1-920) + listas manuales Gen 1 (ciudades, líderes, objetos, tipos)',
    generatedAt: new Date().toISOString(),
    note: 'Vocabulario unificado Gen 1-9 en español, con abreviaturas por iniciales. Uso local, sin llamadas en runtime.',
    words,
  }
  await writeFile(OUT_PATH, JSON.stringify(out, null, 1) + '\n', 'utf-8')
  const byCat = {}
  for (const w of words) byCat[w.category] = (byCat[w.category] ?? 0) + 1
  console.log(`  palabras: ${words.length} (${JSON.stringify(byCat)})`)
  console.log(`  duplicadas descartadas: ${duplicates}`)
  console.log(`  abreviaturas: ${words.filter((w) => w.isAbbrev).length} (1 letra: ${words.filter((w) => w.isAbbrev && w.word.length === 1).length}, 2 letras: ${words.filter((w) => w.isAbbrev && w.word.length === 2).length})`)
  console.log(`  -> ${OUT_PATH}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
