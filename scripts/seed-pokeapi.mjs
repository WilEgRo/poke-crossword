/**
 * seed-pokeapi.mjs — Genera la base de datos local de Pokémon (Gen 1).
 *
 * Uso (UNA sola vez, o cuando se quiera regenerar la base):
 *   node scripts/seed-pokeapi.mjs
 *
 * Descarga los datos desde PokéAPI (https://pokeapi.co), una API REST
 * pública y gratuita, y escribe `src/data/gen1.json`.
 *
 * Límite de PokéAPI: 100 peticiones por minuto por IP. Este script
 * respeta ese límite con holgura: espera 700 ms entre peticiones
 * (~85 peticiones/minuto) y reintenta 2 veces con espera si falla.
 * Son 2 peticiones por Pokémon (especie + Pokémon) x 151 = 302
 * peticiones, unos 4 minutos en total.
 *
 * IMPORTANTE: este script NO se corre al jugar. El juego en runtime
 * usa SOLO el JSON local generado acá, cero llamadas a pokeapi.co.
 * Así nunca nos bloquean por cantidad de solicitudes.
 */
import { writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const API_BASE = 'https://pokeapi.co/api/v2'
const DELAY_MS = 700
const MAX_RETRIES = 2
const OUT_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'gen1.json')

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function fetchJson(url, attempt = 0) {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15000)
    try {
      const res = await fetch(url, { signal: controller.signal })
      if (res.status === 429) throw new Error('429 rate limited')
      if (!res.ok) throw new Error(`HTTP ${res.status} en ${url}`)
      return await res.json()
    } finally {
      clearTimeout(timer)
    }
  } catch (err) {
    if (attempt < MAX_RETRIES) {
      const wait = 5000 * (attempt + 1)
      console.warn(`  reintento ${attempt + 1}/${MAX_RETRIES} para ${url} en ${wait}ms (${err.message})`)
      await delay(wait)
      return fetchJson(url, attempt + 1)
    }
    throw err
  }
}

function cleanText(raw) {
  return String(raw ?? '')
    .replace(/[\n\f\r]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function pickText(entries, field = 'flavor_text') {
  const es = entries.find((e) => e.language?.name === 'es')
  const en = entries.find((e) => e.language?.name === 'en')
  return cleanText(es?.[field] ?? en?.[field] ?? '')
}

function answerFrom(nameEn) {
  return nameEn
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
}

async function main() {
  const pokemon = []
  for (let id = 1; id <= 151; id++) {
    const species = await fetchJson(`${API_BASE}/pokemon-species/${id}/`)
    await delay(DELAY_MS)
    const mon = await fetchJson(`${API_BASE}/pokemon/${id}/`)
    await delay(DELAY_MS)

    const nameEs = species.names?.find((n) => n.language?.name === 'es')?.name ?? mon.name
    const entry = {
      id,
      name: answerFrom(mon.name),
      nameEn: mon.name,
      displayName: nameEs,
      types: mon.types.map((t) => t.type.name),
      height: mon.height,
      weight: mon.weight,
      description: pickText(species.flavor_text_entries) || `Pokémon de tipo ${mon.types.map((t) => t.type.name).join(' / ')}.`,
      spriteUrl: mon.sprites?.front_default ?? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
      generation: 1,
      evolvesFrom: species.evolves_from_species?.name ?? null,
      evolvesTo: [],
    }
    pokemon.push(entry)
    if (id % 10 === 0 || id === 151) console.log(`  ${id}/151 — ${entry.displayName}`)
  }

  // Evoluciones "hacia" derivadas de evolves_from, sin peticiones extra.
  const byNameEn = new Map(pokemon.map((p) => [p.nameEn, p]))
  for (const p of pokemon) {
    if (p.evolvesFrom && byNameEn.has(p.evolvesFrom)) {
      byNameEn.get(p.evolvesFrom).evolvesTo.push(p.nameEn)
    }
  }

  const out = {
    generation: 1,
    count: pokemon.length,
    source: 'https://pokeapi.co',
    generatedAt: new Date().toISOString(),
    note: 'Base local generada una sola vez con scripts/seed-pokeapi.mjs. El juego no llama a PokéAPI en runtime.',
    pokemon,
  }
  await mkdir(dirname(OUT_PATH), { recursive: true })
  await writeFile(OUT_PATH, JSON.stringify(out, null, 2) + '\n', 'utf-8')
  console.log(`\nListo: ${pokemon.length} Pokémon escritos en ${OUT_PATH}`)
}

main().catch((err) => {
  console.error('Error en el seed:', err)
  process.exit(1)
})
