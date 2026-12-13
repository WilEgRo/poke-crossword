/**
 * world.ts — Regiones (Kanto, Johto, Hoenn) con 9 zonas progresivas cada una
 * (8 Gimnasios con Medallas oficiales de PokéAPI + Liga Pokémon), hábitats
 * reales de Pokémon por zona, desbloqueo al ver >50% de la zona anterior,
 * eventos diarios y racha.
 */
import type { PokedexMap } from './pokedex'

export type RegionId = 'kanto' | 'johto' | 'hoenn'
export type ZoneId = 'z1' | 'z2' | 'z3' | 'z4' | 'z5' | 'z6' | 'z7' | 'z8' | 'z9'
export type BiomeId = ZoneId

export interface RegionZone {
  id: ZoneId
  code: string
  name: string
  shortTypes: string
  types: string[]
  bgImage: string
  requiresZone: ZoneId | null
  /** Lista exacta de Nº de Pokédex que habitan esta zona y se pueden encontrar aquí. */
  encounterDexNumbers: number[]
  leaderName: string
  badgeName: string
  badgeId: number | null
  badgeUrl: string | null
  aceDexNumber: number
  aceName: string
  isLeague?: boolean
}

export interface Region {
  id: RegionId
  name: string
  subtitle: string
  /** Generación principal de esta región (para el contador de Pokédex regional). */
  dexGeneration: number
  zones: ReadonlyArray<RegionZone>
}

function badgePng(id: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/badges/${id}.png`
}

function makeZone(
  idx: number,
  name: string,
  shortTypes: string,
  types: string[],
  bg: 'bosque' | 'cueva' | 'costa' | 'volcan' | 'ruinas',
  encounterDexNumbers: number[],
  leaderName: string,
  badgeName: string,
  badgeId: number | null,
  aceDexNumber: number,
  aceName: string,
  isLeague = false,
): RegionZone {
  const ids: ZoneId[] = ['z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'z8', 'z9']
  return {
    id: ids[idx],
    code: String(idx + 1).padStart(2, '0'),
    name,
    shortTypes,
    types,
    bgImage: `/biomes/${bg}.jpg`,
    requiresZone: idx === 0 ? null : ids[idx - 1],
    encounterDexNumbers,
    leaderName,
    badgeName,
    badgeId,
    badgeUrl: badgeId ? badgePng(badgeId) : null,
    aceDexNumber,
    aceName,
    isLeague,
  }
}

export const REGIONS: ReadonlyArray<Region> = [
  {
    id: 'kanto',
    name: 'Kanto',
    subtitle: '8 Medallas + Liga Añil',
    dexGeneration: 1,
    zones: [
      makeZone(0, 'Bosque Verde', 'Bicho · Planta · Raro: Pikachu', ['bug', 'grass', 'normal', 'electric'], 'bosque', [10, 11, 12, 13, 14, 15, 16, 25], 'Brock', 'Medalla Roca', 1, 95, 'Onix'),
      makeZone(1, 'Costa Celeste', 'Agua · Hielo · Volador', ['water', 'ice', 'flying'], 'costa', [54, 60, 72, 79, 98, 116, 118, 120, 129], 'Misty', 'Medalla Cascada', 2, 121, 'Starmie'),
      makeZone(2, 'Central Carmín', 'Eléctrico · Acero', ['electric', 'steel', 'normal'], 'volcan', [25, 26, 81, 82, 100, 101, 125, 145], 'Lt. Surge', 'Medalla Trueno', 3, 26, 'Raichu'),
      makeZone(3, 'Jardín Azulona', 'Planta · Bicho · Hada', ['grass', 'bug', 'fairy'], 'bosque', [1, 43, 44, 69, 70, 102, 114, 123, 127], 'Erika', 'Medalla Arcoíris', 4, 45, 'Vileplume'),
      makeZone(4, 'Zona Safari', 'Veneno · Bicho · Normal', ['poison', 'bug', 'normal'], 'bosque', [29, 32, 48, 49, 111, 113, 115, 128, 147], 'Koga', 'Medalla Alma', 5, 110, 'Weezing'),
      makeZone(5, 'Torre Azafrán', 'Psíquico · Fantasma', ['psychic', 'ghost', 'fairy'], 'ruinas', [63, 64, 92, 93, 94, 96, 97, 104, 122], 'Sabrina', 'Medalla Pantano', 6, 65, 'Alakazam'),
      makeZone(6, 'Volcán Canela', 'Fuego · Roca · Dragón', ['fire', 'rock', 'dragon'], 'volcan', [4, 37, 58, 77, 78, 126, 136, 146], 'Blaine', 'Medalla Volcán', 7, 59, 'Arcanine'),
      makeZone(7, 'Cueva Verde', 'Tierra · Roca · Lucha', ['ground', 'rock', 'fighting'], 'cueva', [27, 41, 42, 50, 51, 66, 74, 75, 95, 105], 'Giovanni', 'Medalla Tierra', 8, 112, 'Rhydon'),
      makeZone(8, 'Meseta Añil', 'Élite · Legendarios Kanto', ['dragon', 'fighting', 'psychic', 'ice'], 'ruinas', [131, 142, 143, 144, 148, 149, 150, 151], 'Lance', 'Copa Liga Kanto', null, 149, 'Dragonite', true),
    ],
  },
  {
    id: 'johto',
    name: 'Johto',
    subtitle: '8 Medallas + Liga Johto',
    dexGeneration: 2,
    zones: [
      makeZone(0, 'Torre Bellsprout', 'Volador · Normal · Planta', ['flying', 'normal', 'grass'], 'bosque', [152, 161, 163, 165, 167, 179, 187], 'Pegaso', 'Medalla Céfiro', 9, 17, 'Pidgeotto'),
      makeZone(1, 'Encinar', 'Bicho · Planta · Veneno', ['bug', 'grass', 'poison'], 'bosque', [166, 168, 193, 204, 212, 214, 251], 'Antón', 'Medalla Colmena', 10, 123, 'Scyther'),
      makeZone(2, 'Ciudad Trigal', 'Normal · Hada', ['normal', 'fairy'], 'bosque', [172, 173, 174, 175, 190, 206, 209, 241], 'Blanca', 'Medalla Planicie', 11, 241, 'Miltank'),
      makeZone(3, 'Torre Quemada', 'Fantasma · Siniestro · Fuego', ['ghost', 'dark', 'fire'], 'ruinas', [155, 197, 198, 200, 218, 228, 243, 244], 'Morti', 'Medalla Niebla', 12, 94, 'Gengar'),
      makeZone(4, 'Islas Orquídea', 'Lucha · Agua · Roca', ['fighting', 'water', 'rock'], 'costa', [158, 170, 183, 194, 211, 222, 226, 236, 237], 'Aníbal', 'Medalla Tormenta', 13, 62, 'Poliwrath'),
      makeZone(5, 'Faro Olivo', 'Acero · Eléctrico · Agua', ['steel', 'electric', 'water'], 'costa', [171, 180, 181, 205, 208, 227, 239], 'Yasmina', 'Medalla Mineral', 14, 208, 'Steelix'),
      makeZone(6, 'Lago Furia', 'Hielo · Agua · Tierra', ['ice', 'water', 'ground'], 'cueva', [195, 215, 220, 221, 225, 238, 245], 'Fredo', 'Medalla Glaciar', 15, 221, 'Piloswine'),
      makeZone(7, 'Guarida Dragón', 'Dragón · Fuego · Siniestro', ['dragon', 'fire', 'dark'], 'volcan', [196, 207, 229, 230, 231, 240, 249, 250], 'Débora', 'Medalla Dragón', 16, 230, 'Kingdra'),
      makeZone(8, 'Monte Plateado', 'Élite · Johto', ['dragon', 'dark', 'rock', 'normal'], 'cueva', [216, 217, 232, 242, 246, 247, 248], 'Lance', 'Copa Liga Johto', null, 248, 'Tyranitar', true),
    ],
  },
  {
    id: 'hoenn',
    name: 'Hoenn',
    subtitle: '8 Medallas + Liga Hoenn',
    dexGeneration: 3,
    zones: [
      makeZone(0, 'Túnel Fervergal', 'Roca · Tierra · Bicho', ['rock', 'ground', 'bug'], 'cueva', [261, 263, 265, 273, 285, 290, 293, 299], 'Petra', 'Medalla Piedra', 17, 299, 'Nosepass'),
      makeZone(1, 'Cueva Granito', 'Lucha · Roca · Siniestro', ['fighting', 'rock', 'dark'], 'cueva', [296, 297, 302, 303, 304, 305, 307], 'Marcial', 'Medalla Puño', 18, 297, 'Hariyama'),
      makeZone(2, 'Central Malvalona', 'Eléctrico · Acero', ['electric', 'steel'], 'volcan', [309, 310, 311, 312, 313, 314, 316], 'Erico', 'Medalla Dinamo', 19, 310, 'Manectric'),
      makeZone(3, 'Monte Cenizo', 'Fuego · Tierra · Veneno', ['fire', 'ground', 'poison'], 'volcan', [255, 322, 323, 324, 327, 328, 329], 'Candela', 'Medalla Calor', 20, 324, 'Torkoal'),
      makeZone(4, 'Bosque Petalia', 'Normal · Planta · Bicho', ['normal', 'grass', 'bug'], 'bosque', [252, 267, 269, 270, 280, 287, 288, 289], 'Norman', 'Medalla Equilibrio', 21, 289, 'Slaking'),
      makeZone(5, 'Ruta Arborada', 'Volador · Planta · Dragón', ['flying', 'grass', 'dragon'], 'bosque', [276, 277, 333, 334, 335, 336, 352, 357], 'Alana', 'Medalla Pluma', 22, 334, 'Altaria'),
      makeZone(6, 'Monte Pírico', 'Psíquico · Fantasma · Siniestro', ['psychic', 'ghost', 'dark'], 'ruinas', [337, 338, 343, 353, 354, 355, 356, 358, 359], 'Vito y Leti', 'Medalla Mente', 23, 338, 'Solrock'),
      makeZone(7, 'Arrecípolis', 'Agua · Hielo', ['water', 'ice'], 'costa', [258, 278, 318, 320, 349, 350, 363, 366, 369], 'Plubio', 'Medalla Lluvia', 24, 350, 'Milotic'),
      makeZone(8, 'Calle Victoria', 'Élite · Legendarios Hoenn', ['steel', 'dragon', 'water', 'ground'], 'ruinas', [330, 371, 373, 374, 376, 382, 383, 384], 'Máximo', 'Copa Liga Hoenn', null, 376, 'Metagross', true),
    ],
  },
]

export function getRegionById(id: RegionId): Region {
  return REGIONS.find((r) => r.id === id) ?? REGIONS[0]
}

export function getZoneById(regionId: RegionId, zoneId: ZoneId): RegionZone {
  const region = getRegionById(regionId)
  return region.zones.find((z) => z.id === zoneId) ?? region.zones[0]
}

export interface EarnedBadge {
  key: string
  regionId: RegionId
  zoneId: ZoneId
  badgeName: string
  leaderName: string
  badgeUrl: string | null
  earnedAt: string
}

export type BadgeMap = Record<string, EarnedBadge>

const BADGES_KEY = 'poke-crossword:badges:v2'

export function badgeKey(regionId: RegionId, zoneId: ZoneId): string {
  return `${regionId}:${zoneId}`
}

export function loadBadges(): BadgeMap {
  try {
    const raw = localStorage.getItem(BADGES_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as BadgeMap
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function earnBadge(map: BadgeMap, regionId: RegionId, zoneId: ZoneId): BadgeMap {
  const key = badgeKey(regionId, zoneId)
  if (map[key]) return map
  const zone = getZoneById(regionId, zoneId)
  const next: BadgeMap = {
    ...map,
    [key]: {
      key,
      regionId,
      zoneId,
      badgeName: zone.badgeName,
      leaderName: zone.leaderName,
      badgeUrl: zone.badgeUrl,
      earnedAt: new Date().toISOString(),
    },
  }
  try {
    localStorage.setItem(BADGES_KEY, JSON.stringify(next))
  } catch {
    // Sin almacenamiento.
  }
  return next
}

/** Cantidad de Pokémon vistos y atrapados de los que habitan una zona específica. */
export function getZoneDiscoveryCounts(
  pokedex: PokedexMap,
  zone: RegionZone,
): { seen: number; caught: number; total: number } {
  let seen = 0
  let caught = 0
  for (const dex of zone.encounterDexNumbers) {
    const rec = pokedex[`pokemon-${dex}`]
    if (rec?.seen) seen++
    if (rec?.caught) caught++
  }
  return { seen, caught, total: zone.encounterDexNumbers.length }
}

/** Más del 50% de los Pokémon de la zona anterior vistos en la Pokédex. */
export function requiredSeenToUnlock(prevZone: RegionZone): number {
  return Math.floor(prevZone.encounterDexNumbers.length / 2) + 1
}

export interface ZoneStatus {
  zone: RegionZone
  unlocked: boolean
  /** El Gimnasio de la zona solo se desbloquea tras completar la exploración de esa zona (>50% vistos). */
  gymUnlocked: boolean
  seenInZone: number
  caughtInZone: number
  totalInZone: number
  requiredSeenInZone: number
  prevSeen: number
  prevRequiredSeen: number
  prevName: string | null
  hasBadge: boolean
}

export function getZoneStatuses(pokedex: PokedexMap, badges: BadgeMap, regionId: RegionId): ZoneStatus[] {
  const region = getRegionById(regionId)
  return region.zones.map((zone) => {
    const hasBadge = Boolean(badges[badgeKey(regionId, zone.id)])
    const counts = getZoneDiscoveryCounts(pokedex, zone)
    const reqSelf = requiredSeenToUnlock(zone)
    if (!zone.requiresZone) {
      return {
        zone,
        unlocked: true,
        gymUnlocked: counts.seen >= reqSelf,
        seenInZone: counts.seen,
        caughtInZone: counts.caught,
        totalInZone: counts.total,
        requiredSeenInZone: reqSelf,
        prevSeen: 0,
        prevRequiredSeen: 0,
        prevName: null,
        hasBadge,
      }
    }
    const prev = getZoneById(regionId, zone.requiresZone)
    const prevCounts = getZoneDiscoveryCounts(pokedex, prev)
    const req = requiredSeenToUnlock(prev)
    const unlocked = prevCounts.seen >= req
    return {
      zone,
      unlocked,
      gymUnlocked: unlocked && counts.seen >= reqSelf,
      seenInZone: counts.seen,
      caughtInZone: counts.caught,
      totalInZone: counts.total,
      requiredSeenInZone: reqSelf,
      prevSeen: prevCounts.seen,
      prevRequiredSeen: req,
      prevName: prev.name,
      hasBadge,
    }
  })
}

export interface DailyEvent {
  id: string
  title: string
  highlight: string
  subtitle: string
  type: string
  featuredDexNumber: number
  featuredArtworkUrl: string
  daysLeft: number
}

const EVENT_ROTATION: ReadonlyArray<Omit<DailyEvent, 'daysLeft' | 'featuredArtworkUrl'>> = [
  {
    id: 'tormenta-electrica',
    title: 'Tormenta',
    highlight: 'Eléctrica',
    subtitle: 'Mayor probabilidad de encuentros Shiny y Pokémon Eléctricos',
    type: 'electric',
    featuredDexNumber: 145,
  },
  {
    id: 'luna-llena',
    title: 'Luna',
    highlight: 'Mística',
    subtitle: 'Mayor probabilidad de encuentros Shiny y Pokémon Psíquicos',
    type: 'psychic',
    featuredDexNumber: 150,
  },
  {
    id: 'marea-helada',
    title: 'Marea',
    highlight: 'Helada',
    subtitle: 'Mayor probabilidad de encuentros Shiny y Pokémon Agua/Hielo',
    type: 'ice',
    featuredDexNumber: 144,
  },
  {
    id: 'llamarada-solar',
    title: 'Llamarada',
    highlight: 'Solar',
    subtitle: 'Mayor probabilidad de encuentros Shiny y Pokémon Fuego',
    type: 'fire',
    featuredDexNumber: 146,
  },
  {
    id: 'brisa-del-bosque',
    title: 'Brisa del',
    highlight: 'Bosque',
    subtitle: 'Mayor probabilidad de encuentros Shiny y Pokémon Planta/Bicho',
    type: 'grass',
    featuredDexNumber: 151,
  },
]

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
const GYM_STREAK_KEY = 'poke-crossword:gym-streak:v1'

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

/** Racha exclusiva de victorias seguidas en Gimnasios (modo contrarreloj Difícil). */
export function loadGymStreak(): number {
  try {
    const raw = localStorage.getItem(GYM_STREAK_KEY)
    const n = Number(raw)
    return Number.isFinite(n) && n >= 0 ? n : 0
  } catch {
    return 0
  }
}

export function incrementGymStreak(): number {
  const next = loadGymStreak() + 1
  try {
    localStorage.setItem(GYM_STREAK_KEY, String(next))
  } catch {
    // Sin almacenamiento.
  }
  return next
}

export function resetGymStreak(): number {
  try {
    localStorage.setItem(GYM_STREAK_KEY, '0')
  } catch {
    // Sin almacenamiento.
  }
  return 0
}
