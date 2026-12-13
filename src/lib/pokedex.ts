/**
 * pokedex.ts — Pokédex personal (vistos y atrapados en localStorage) y
 * lógica de captura al terminar cada crucigrama.
 */
import {
  getOfficialArtworkUrl,
  getWordPoolForDifficulty,
  type Difficulty,
  type WordEntry,
} from './words'
import type { Biome, BiomeId, DailyEvent } from './world'
import { targetSecondsForDifficulty } from './battle'

export type BallType = 'pokeball' | 'superball' | 'ultraball'

export interface PokedexRecord {
  id: string
  seen: boolean
  caught: boolean
  seenCount: number
  caughtCount: number
  firstSeenAt: string
  caughtAt?: string
  ballUsed?: BallType
  biomeId?: BiomeId
}

export type PokedexMap = Record<string, PokedexRecord>

export interface TargetPokemon {
  id: string
  dexNumber: number
  displayName: string
  word: string
  generation: number
  types: string[]
  artworkUrl: string
  spriteUrl: string
  isLegendary: boolean
}

export interface CaptureOdds {
  basePokemon: number
  bonusBall: number
  /** Bono positivo por terminar rápido o penalización negativa por tardar demasiado. */
  timeDelta: number
  /** Penalización negativa acumulada por errores cometidos durante la partida. */
  errorPenalty: number
  /** Penalización negativa por usar el botón Pista (−8% por uso). */
  hintPenalty: number
  total: number
}

export const POKEDEX_KEY = 'poke-crossword:pokedex:v1'
export const BUDDY_KEY = 'poke-crossword:buddy:v1'
export const CAPTURE_ATTEMPTS = 3

/** Pokémon épicos / evoluciones finales icónicas y pseudo-legendarios. */
const EPIC_DEX_NUMBERS = new Set<number>([
  3, 6, 9, 59, 65, 68, 94, 130, 131, 143, 149,
  154, 157, 160, 196, 197, 212, 214, 248,
  254, 257, 260, 282, 306, 330, 350, 373, 376,
  389, 392, 395, 445, 448, 466, 467, 475,
  609, 612, 635, 637, 658, 706, 778, 784, 887, 998,
])

export type PokemonRarity = 'normal' | 'epic' | 'legendary'

export function getPokemonRarity(entry: { id: string; word: string }): PokemonRarity {
  const num = pokemonDexNumber(entry.id)
  if (LEGENDARY_DEX_NUMBERS.has(num)) return 'legendary'
  if (EPIC_DEX_NUMBERS.has(num) || entry.word.length >= 10) return 'epic'
  return 'normal'
}

export function loadBuddyId(): string {
  try {
    return localStorage.getItem(BUDDY_KEY) || 'pokemon-25' // Pikachu por defecto
  } catch {
    return 'pokemon-25'
  }
}

export function saveBuddyId(id: string): void {
  try {
    localStorage.setItem(BUDDY_KEY, id)
  } catch {
    // Sin almacenamiento.
  }
}

export const BALL_INFO: Record<
  BallType,
  { name: string; bonus: number; topColor: string; accentColor: string; badgeClass: string }
> = {
  pokeball: {
    name: 'Poké Ball',
    bonus: 0,
    topColor: '#e30613',
    accentColor: '#ffffff',
    badgeClass: 'bg-red-100 text-red-800 border-red-300',
  },
  superball: {
    name: 'Super Ball',
    bonus: 0.1,
    topColor: '#2563eb',
    accentColor: '#ef4444',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-300',
  },
  ultraball: {
    name: 'Ultra Ball',
    bonus: 0.18,
    topColor: '#1f2937',
    accentColor: '#facc15',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
}

/** Números de Pokédex Nacional de Legendarios y Singulares (Gen 1–9). */
const LEGENDARY_DEX_NUMBERS = new Set<number>([
  // Gen 1
  144, 145, 146, 150, 151,
  // Gen 2
  243, 244, 245, 249, 250, 251,
  // Gen 3
  377, 378, 379, 380, 381, 382, 383, 384, 385, 386,
  // Gen 4
  480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493,
  // Gen 5
  494, 638, 639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649,
  // Gen 6
  716, 717, 718, 719, 720, 721,
  // Gen 7
  785, 786, 787, 788, 789, 790, 791, 792, 800, 801, 802, 807, 808, 809,
  // Gen 8
  888, 889, 890, 891, 892, 893, 894, 895, 896, 897, 898, 905,
  // Gen 9
  1001, 1002, 1003, 1004, 1007, 1008, 1014, 1015, 1016, 1017, 1024, 1025,
])

export function pokemonDexNumber(id: string): number {
  const m = /^pokemon-(\d+)$/.exec(id)
  return m ? Number(m[1]) : 0
}

export function isLegendaryId(id: string): boolean {
  return LEGENDARY_DEX_NUMBERS.has(pokemonDexNumber(id))
}

export function toTargetPokemon(entry: WordEntry): TargetPokemon {
  return {
    id: entry.id,
    dexNumber: pokemonDexNumber(entry.id),
    displayName: entry.displayName,
    word: entry.word,
    generation: entry.generation ?? 1,
    types: entry.types,
    artworkUrl: getOfficialArtworkUrl(entry),
    spriteUrl: entry.spriteUrl,
    isLegendary: isLegendaryId(entry.id),
  }
}

export function loadPokedex(): PokedexMap {
  try {
    const raw = localStorage.getItem(POKEDEX_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as PokedexMap
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function savePokedex(map: PokedexMap): void {
  try {
    localStorage.setItem(POKEDEX_KEY, JSON.stringify(map))
  } catch {
    // Sin almacenamiento: sigue en memoria durante la sesión.
  }
}

export function markPokemonSeen(map: PokedexMap, target: TargetPokemon): PokedexMap {
  const prev = map[target.id]
  const now = new Date().toISOString()
  const next: PokedexMap = {
    ...map,
    [target.id]: {
      id: target.id,
      seen: true,
      caught: prev?.caught ?? false,
      seenCount: (prev?.seenCount ?? 0) + 1,
      caughtCount: prev?.caughtCount ?? 0,
      firstSeenAt: prev?.firstSeenAt ?? now,
      ...(prev?.caughtAt ? { caughtAt: prev.caughtAt } : {}),
      ...(prev?.ballUsed ? { ballUsed: prev.ballUsed } : {}),
    },
  }
  savePokedex(next)
  return next
}

export function markPokemonCaught(
  map: PokedexMap,
  target: TargetPokemon,
  ball: BallType,
  biomeId?: BiomeId,
): PokedexMap {
  const prev = map[target.id]
  const now = new Date().toISOString()
  const next: PokedexMap = {
    ...map,
    [target.id]: {
      id: target.id,
      seen: true,
      caught: true,
      seenCount: Math.max(1, prev?.seenCount ?? 1),
      caughtCount: (prev?.caughtCount ?? 0) + 1,
      firstSeenAt: prev?.firstSeenAt ?? now,
      caughtAt: prev?.caughtAt ?? now,
      ballUsed: ball,
      biomeId: biomeId ?? prev?.biomeId,
    },
  }
  savePokedex(next)
  return next
}

/** Estado visual del Pokémon objetivo en la 4ª esquina:
 * - 'unseen': primera vez que aparece (silueta oscura)
 * - 'seen': ya lo vimos pero no lo atrapamos (visible sin insignia Poké Ball)
 * - 'caught': ya está atrapado en la Pokédex (visible con insignia Poké Ball) */
export type TargetVisibility = 'unseen' | 'seen' | 'caught'

export function getTargetVisibility(map: PokedexMap, pokemonId: string): TargetVisibility {
  const rec = map[pokemonId]
  if (rec?.caught) return 'caught'
  if (rec?.seen) return 'seen'
  return 'unseen'
}

/** Elige el Pokémon salvaje objetivo de la 4ª esquina según dificultad, bioma y evento.
 * Control estricto de rareza por dificultad para incentivar subir de nivel:
 * - Fácil: 0.5% Legendario, 4% Épico, 95.5% Normal
 * - Medio: 4% Legendario, 22% Épico, 74% Normal
 * - Difícil: 16% Legendario, 35% Épico, 49% Normal */
export function selectTargetPokemon(
  difficulty: Difficulty,
  pokedex: PokedexMap,
  excludeIds: Set<string>,
  biome?: Biome,
  activeEvent?: DailyEvent,
): { target: TargetPokemon; isEventEncounter: boolean } {
  const allPokes = getWordPoolForDifficulty(difficulty).filter((w) => w.category === 'pokemon')
  const fresh = allPokes.filter((w) => !excludeIds.has(w.id))
  const basePool = fresh.length > 0 ? fresh : allPokes

  const roll = Math.random()
  const desiredRarity: PokemonRarity =
    difficulty === 'facil'
      ? roll < 0.005
        ? 'legendary'
        : roll < 0.045
          ? 'epic'
          : 'normal'
      : difficulty === 'medio'
        ? roll < 0.04
          ? 'legendary'
          : roll < 0.26
            ? 'epic'
            : 'normal'
        : roll < 0.16
          ? 'legendary'
          : roll < 0.51
            ? 'epic'
            : 'normal'

  // Evento diario: solo puede forzar al legendario del evento en Medio/Difícil
  // (en Fácil solo potencia Pokémon normales del tipo del evento).
  const eventChance = activeEvent && biome && activeEvent.biomeId === biome.id ? 0.35 : 0.15
  if (activeEvent && Math.random() < eventChance) {
    if (difficulty !== 'facil' && desiredRarity === 'legendary') {
      const featured = basePool.find((w) => pokemonDexNumber(w.id) === activeEvent.featuredDexNumber)
      if (featured) return { target: toTargetPokemon(featured), isEventEncounter: true }
    }
    const eventTypePool = basePool.filter(
      (w) => w.types.includes(activeEvent.type) && getPokemonRarity(w) === desiredRarity,
    )
    if (eventTypePool.length > 0) {
      const uncaughtEvent = eventTypePool.filter((w) => !pokedex[w.id]?.caught)
      const pickPool = uncaughtEvent.length > 0 ? uncaughtEvent : eventTypePool
      const chosen = pickPool[Math.floor(Math.random() * pickPool.length)]
      return { target: toTargetPokemon(chosen), isEventEncounter: true }
    }
  }

  // Filtrar por bioma + rareza deseada (con fallback limpio a rareza o bioma)
  const biomePool = biome
    ? basePool.filter((w) => w.types.some((t) => biome.types.includes(t)))
    : basePool
  const biomeRarityPool = biomePool.filter((w) => getPokemonRarity(w) === desiredRarity)
  const anyRarityPool = basePool.filter((w) => getPokemonRarity(w) === desiredRarity)
  const candidates =
    biomeRarityPool.length > 0
      ? biomeRarityPool
      : anyRarityPool.length > 0
        ? anyRarityPool
        : biomePool.length > 0
          ? biomePool
          : basePool

  const uncaught = candidates.filter((w) => !pokedex[w.id]?.caught)
  const pool = uncaught.length > 0 ? uncaught : candidates
  const chosen = pool[Math.floor(Math.random() * pool.length)]
  return { target: toTargetPokemon(chosen), isEventEncounter: false }
}

/** Tipo de Poké Ball otorgado (3 intentos) según precisión, errores y tiempo:
 * - Ultra Ball (+18%): <= 1 error, 0 pistas y dentro del tiempo objetivo.
 * - Super Ball (+10%): <= 4 errores y puntaje positivo.
 * - Poké Ball (+0%): resto de partidas. */
export function chooseBallForGame(
  score: number,
  wrongCount: number,
  hintsUsed: number,
  elapsedSeconds: number,
  difficulty: Difficulty,
): BallType {
  const targetSec = targetSecondsForDifficulty(difficulty)
  if (wrongCount <= 1 && hintsUsed === 0 && elapsedSeconds <= targetSec && score > 0) {
    return 'ultraball'
  }
  if (wrongCount <= 4 && score > 0) {
    return 'superball'
  }
  return 'pokeball'
}

/** Probabilidad base del Pokémon según rareza (desafiante). */
export function getPokemonBaseRate(target: TargetPokemon): number {
  if (target.isLegendary) return 0.14
  if (target.word.length >= 9) return 0.26
  return 0.38
}

/** Probabilidad final de captura por intento:
 * probabilidad = basePokemon + bonusBall + timeDelta - errorPenalty - hintPenalty (acotada entre 10% y 90%). */
export function computeCaptureOdds(
  target: TargetPokemon,
  ball: BallType,
  wrongCount: number,
  elapsedSeconds: number,
  difficulty: Difficulty,
  hintsUsed = 0,
): CaptureOdds {
  const basePokemon = getPokemonBaseRate(target)
  const bonusBall = BALL_INFO[ball].bonus
  const targetSec = targetSecondsForDifficulty(difficulty)

  let timeDelta = 0
  if (elapsedSeconds <= targetSec) {
    const speedRatio = 1 - elapsedSeconds / targetSec
    timeDelta = Math.round(speedRatio * 0.1 * 100) / 100 // hasta +10%
  } else {
    const overtime = elapsedSeconds - targetSec
    timeDelta = -Math.min(0.15, Math.floor(overtime / 30) * 0.01) // -1% cada 30s extra (máx -15%)
  }

  const errorPenalty = Math.min(0.32, Math.round(wrongCount * 0.04 * 100) / 100) // -4% por error
  const hintPenalty = Math.min(0.24, Math.round(hintsUsed * 0.08 * 100) / 100) // -8% por pista usada
  const raw = basePokemon + bonusBall + timeDelta - errorPenalty - hintPenalty
  const total = Math.min(0.9, Math.max(0.1, Math.round(raw * 100) / 100))
  return { basePokemon, bonusBall, timeDelta, errorPenalty, hintPenalty, total }
}
