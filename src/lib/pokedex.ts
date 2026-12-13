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
  bonusScore: number
  total: number
}

export const POKEDEX_KEY = 'poke-crossword:pokedex:v1'
export const CAPTURE_ATTEMPTS = 3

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
    bonus: 0.12,
    topColor: '#2563eb',
    accentColor: '#ef4444',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-300',
  },
  ultraball: {
    name: 'Ultra Ball',
    bonus: 0.22,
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

export function markPokemonCaught(map: PokedexMap, target: TargetPokemon, ball: BallType): PokedexMap {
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

/** Elige el Pokémon salvaje objetivo de la 4ª esquina para la partida.
 * Prioriza Pokémon de la dificultad actual que aún no estén atrapados y que
 * no estén repetidos en el tablero. */
export function selectTargetPokemon(
  difficulty: Difficulty,
  pokedex: PokedexMap,
  excludeIds: Set<string>,
): TargetPokemon {
  const allPokes = getWordPoolForDifficulty(difficulty).filter((w) => w.category === 'pokemon')
  const fresh = allPokes.filter((w) => !excludeIds.has(w.id))
  const candidates = fresh.length > 0 ? fresh : allPokes

  const uncaught = candidates.filter((w) => !pokedex[w.id]?.caught)
  const pool = uncaught.length > 0 ? uncaught : candidates
  const chosen = pool[Math.floor(Math.random() * pool.length)]
  return toTargetPokemon(chosen)
}

/** Tipo de Poké Ball otorgado (3 intentos) según el desempeño en la partida. */
export function chooseBallForGame(
  score: number,
  opponentScore: number,
  hintsUsed: number,
  totalWords: number,
): BallType {
  if (score > opponentScore && hintsUsed === 0 && score >= Math.max(20, totalWords * 3)) {
    return 'ultraball'
  }
  if (score > opponentScore && score >= Math.max(10, totalWords * 1.5)) {
    return 'superball'
  }
  return 'pokeball'
}

/** Probabilidad base del Pokémon según rareza. */
export function getPokemonBaseRate(target: TargetPokemon): number {
  if (target.isLegendary) return 0.22
  if (target.word.length >= 9) return 0.36
  return 0.48
}

/** Probabilidad final de captura por intento:
 * probabilidad = basePokemon + bonusBall + bonusPuntaje (acotada entre 15% y 95%). */
export function computeCaptureOdds(
  target: TargetPokemon,
  ball: BallType,
  score: number,
  opponentScore: number,
  totalWords: number,
): CaptureOdds {
  const basePokemon = getPokemonBaseRate(target)
  const bonusBall = BALL_INFO[ball].bonus
  const refScore = Math.max(15, totalWords * 4)
  const rawScoreRatio = Math.min(1, Math.max(0, score / refScore))
  const marginBonus = score > opponentScore ? 0.04 : 0
  const bonusScore = Math.round((rawScoreRatio * 0.14 + marginBonus) * 100) / 100
  const total = Math.min(0.95, Math.max(0.15, Math.round((basePokemon + bonusBall + bonusScore) * 100) / 100))
  return { basePokemon, bonusBall, bonusScore, total }
}
