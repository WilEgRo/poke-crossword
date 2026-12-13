/**
 * world.ts — Ruta progresiva de 5 ubicaciones (biomas), eventos diarios de
 * Pokémon raros (100% locales) y racha del entrenador.
 */
import type { PokedexMap } from './pokedex'

export type BiomeId = 'bosque' | 'cueva' | 'costa' | 'volcan' | 'ruinas'

export interface Biome {
  id: BiomeId
  code: string
  name: string
  shortTypes: string
  /** Tipos de PokéAPI (en inglés) que habitan esta ubicación. */
  types: string[]
  bgImage: string
  /** Bioma previo necesario para desbloquear éste (null = desbloqueado desde el inicio). */
  requiresBiome: BiomeId | null
  /** Cantidad de Pokémon distintos a atrapar en `requiresBiome` para desbloquear. */
  requiresCatches: number
}

export const BIOMES: ReadonlyArray<Biome> = [
  {
    id: 'bosque',
    code: '01',
    name: 'Bosque Verde',
    shortTypes: 'Planta · Bicho · Normal',
    types: ['grass', 'bug', 'normal'],
    bgImage: '/biomes/bosque.jpg',
    requiresBiome: null,
    requiresCatches: 0,
  },
  {
    id: 'cueva',
    code: '02',
    name: 'Monte y Cueva',
    shortTypes: 'Roca · Tierra · Lucha',
    types: ['rock', 'ground', 'fighting', 'steel', 'poison'],
    bgImage: '/biomes/cueva.jpg',
    requiresBiome: 'bosque',
    requiresCatches: 2,
  },
  {
    id: 'costa',
    code: '03',
    name: 'Costa Marina',
    shortTypes: 'Agua · Hielo · Volador',
    types: ['water', 'ice', 'flying'],
    bgImage: '/biomes/costa.jpg',
    requiresBiome: 'cueva',
    requiresCatches: 2,
  },
  {
    id: 'volcan',
    code: '04',
    name: 'Central y Volcán',
    shortTypes: 'Eléctrico · Fuego · Dragón',
    types: ['electric', 'fire', 'dragon'],
    bgImage: '/biomes/volcan.jpg',
    requiresBiome: 'costa',
    requiresCatches: 2,
  },
  {
    id: 'ruinas',
    code: '05',
    name: 'Ruinas y Torre',
    shortTypes: 'Fantasma · Psíquico · Siniestro',
    types: ['ghost', 'psychic', 'dark', 'fairy'],
    bgImage: '/biomes/ruinas.jpg',
    requiresBiome: 'volcan',
    requiresCatches: 2,
  },
]

export function getBiomeById(id: BiomeId): Biome {
  return BIOMES.find((b) => b.id === id) ?? BIOMES[0]
}

/** Cuántos Pokémon distintos fueron atrapados en un bioma específico. */
export function countCatchesInBiome(pokedex: PokedexMap, biomeId: BiomeId): number {
  let count = 0
  for (const rec of Object.values(pokedex)) {
    if (!rec.caught) continue
    // Si tiene biomeId guardado, contamos por bioma; si es una captura previa
    // sin biomeId, cuenta hacia el primer bioma para no perder progreso.
    if (rec.biomeId === biomeId || (!rec.biomeId && biomeId === 'bosque')) {
      count++
    }
  }
  return count
}

export interface BiomeStatus {
  biome: Biome
  unlocked: boolean
  catchesInPrev: number
  prevName: string | null
}

export function getBiomeStatuses(pokedex: PokedexMap): BiomeStatus[] {
  return BIOMES.map((biome) => {
    if (!biome.requiresBiome) {
      return { biome, unlocked: true, catchesInPrev: 0, prevName: null }
    }
    const prev = getBiomeById(biome.requiresBiome)
    const catchesInPrev = countCatchesInBiome(pokedex, prev.id)
    return {
      biome,
      unlocked: catchesInPrev >= biome.requiresCatches,
      catchesInPrev,
      prevName: prev.name,
    }
  })
}

export interface DailyEvent {
  id: string
  title: string
  highlight: string
  subtitle: string
  type: string
  biomeId: BiomeId
  featuredDexNumber: number
  featuredArtworkUrl: string
  daysLeft: number
}

const EVENT_ROTATION: ReadonlyArray<Omit<DailyEvent, 'daysLeft' | 'featuredArtworkUrl'>> = [
  {
    id: 'tormenta-electrica',
    title: 'Tormenta',
    highlight: 'Eléctrica',
    subtitle: 'Mayor probabilidad de Pokémon Eléctricos raros y Zapdos',
    type: 'electric',
    biomeId: 'volcan',
    featuredDexNumber: 145,
  },
  {
    id: 'luna-llena',
    title: 'Luna',
    highlight: 'Mística',
    subtitle: 'Aparición especial de Fantasmas, Psíquicos y Mewtwo',
    type: 'psychic',
    biomeId: 'ruinas',
    featuredDexNumber: 150,
  },
  {
    id: 'marea-helada',
    title: 'Marea',
    highlight: 'Helada',
    subtitle: 'Encuentros especiales de tipo Agua, Hielo y Articuno',
    type: 'ice',
    biomeId: 'costa',
    featuredDexNumber: 144,
  },
  {
    id: 'llamarada-solar',
    title: 'Llamarada',
    highlight: 'Solar',
    subtitle: 'Mayor probabilidad de Pokémon Fuego, Dragón y Moltres',
    type: 'fire',
    biomeId: 'volcan',
    featuredDexNumber: 146,
  },
  {
    id: 'brisa-del-bosque',
    title: 'Brisa del',
    highlight: 'Bosque',
    subtitle: 'Aparición especial de Planta, Bicho y Pokémon singulares',
    type: 'grass',
    biomeId: 'bosque',
    featuredDexNumber: 151,
  },
]

/** Evento activo determinístico por fecha local (rota cada 2 días, 100% offline). */
export function getActiveDailyEvent(now = new Date()): DailyEvent {
  const epochDay = Math.floor(now.getTime() / (1000 * 60 * 60 * 24))
  const slot = Math.floor(epochDay / 2)
  const spec = EVENT_ROTATION[slot % EVENT_ROTATION.length]
  const daysLeft = 2 - (epochDay % 2)
  return {
    ...spec,
    daysLeft,
    featuredArtworkUrl: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${spec.featuredDexNumber}.png`,
  }
}

const STREAK_KEY = 'poke-crossword:streak:v1'

export function loadStreak(): number {
  try {
    const raw = localStorage.getItem(STREAK_KEY)
    const n = Number(raw)
    return Number.isFinite(n) && n >= 0 ? n : 0
  } catch {
    return 0
  }
}

export function incrementStreak(): number {
  const next = loadStreak() + 1
  try {
    localStorage.setItem(STREAK_KEY, String(next))
  } catch {
    // Sin almacenamiento.
  }
  return next
}
