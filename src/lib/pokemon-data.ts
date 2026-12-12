/**
 * pokemon-data.ts — Capa de acceso a datos de Pokémon.
 *
 * TODA la lectura de datos de Pokémon pasa por acá: el juego y la UI
 * nunca importan `src/data/*.json` directamente ni llaman a ninguna
 * API. Eso permite cambiar la fuente después sin tocar el juego:
 *
 *   - Hoy (MVP): JSON local (`src/data/gen1.json`, 151 Pokémon,
 *     unos cientos de KB), generado una sola vez con
 *     `scripts/seed-pokeapi.mjs`. Si falta el JSON, se usa el
 *     catálogo embebido de `pokemon.ts`.
 *   - Después (cuando estén las 9 generaciones): SQLite, Postgres
 *     o IndexedDB. Solo cambia este archivo (y, si la fuente pasa
 *     a ser asíncrona, el punto de carga en `App.newGame`); el
 *     generador de crucigramas, las reglas y la UI no se tocan.
 *
 * Contrato de esta capa (no cambiar la firma sin actualizar el juego):
 *   - getPokemonById(id)
 *   - getPokemonByGeneration(gen)
 *   - searchPokemon(query)
 *   - getAllPokemon()
 *   - getAvailableGenerations()
 *   - getRandomPokemon(count, generation?)
 */
import gen1Data from '../data/gen1.json'
import { FALLBACK_POKEMON, type PokemonInfo } from './pokemon'

export type { PokemonInfo }

interface DataFile {
  generation: number
  count: number
  pokemon: PokemonInfo[]
}

/** Fuente actual: JSON local en memoria, con fallback embebido. */
function loadSource(): PokemonInfo[] {
  try {
    const data = gen1Data as unknown as DataFile
    if (Array.isArray(data?.pokemon) && data.pokemon.length >= 20) return data.pokemon
  } catch {
    // Sin JSON local: se usa el fallback embebido.
  }
  return FALLBACK_POKEMON
}

const ALL: PokemonInfo[] = loadSource()

const BY_ID = new Map<number, PokemonInfo>(ALL.map((p) => [p.id, p]))

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

export function getPokemonById(id: number): PokemonInfo | undefined {
  return BY_ID.get(id)
}

export function getPokemonByGeneration(generation: number): PokemonInfo[] {
  return ALL.filter((p) => p.generation === generation)
}

export function getAllPokemon(): PokemonInfo[] {
  return [...ALL]
}

export function getAvailableGenerations(): number[] {
  return [...new Set(ALL.map((p) => p.generation))].sort((a, b) => a - b)
}

/** Búsqueda por nombre en español o inglés, sin distinguir acentos. */
export function searchPokemon(query: string): PokemonInfo[] {
  const q = normalize(query)
  if (!q) return []
  return ALL.filter(
    (p) => normalize(p.displayName).includes(q) || normalize(p.nameEn).includes(q),
  )
}

/** Pokémon aleatorios de una generación (o de todas si no se indica). */
export function getRandomPokemon(count: number, generation?: number): PokemonInfo[] {
  const pool = generation === undefined ? ALL : getPokemonByGeneration(generation)
  const shuffled = [...pool]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled.slice(0, count)
}
