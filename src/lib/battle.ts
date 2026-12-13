/**
 * battle.ts — Sistema de combate del Autodefinido Pokémon:
 * - Ataques de estado del Pokémon salvaje (según su tipo en la 4ª esquina).
 * - Barra de PS (HP) del Pokémon salvaje (baja solo al completar palabras enteras).
 * - Combo de 5 cartas (usar todo el mazo sin fallos cura estados y aturde al salvaje).
 */
import type { Difficulty } from './crossword'
import type { TargetPokemon } from './pokedex'

export type AttackKind =
  | 'smoke'      // Siniestro / Fantasma: humo que se raspa con mouse/dedo
  | 'freeze'     // Hielo: cartas del mazo congeladas (doble clic para romper)
  | 'confusion'  // Psíquico / Hada: cartas del mazo cambian de orden
  | 'burn'       // Veneno / Fuego: cronómetro arde y corre al 2x
  | 'paralysis'  // Eléctrico: mazo y Validar bloqueados 2 segundos
  | 'sleep'      // Planta / Normal: párpados oscurecen, tocar "¡Despertar!" 3 veces
  | 'rockslide'  // Roca / Tierra: 2 casillas vacías tapadas con rocas (clic para despejar)
  | 'whirlpool'  // Agua / Volador: devuelve provisorias al mazo
  | 'web'        // Bicho: cartas atrapadas en telaraña (2 clics para cortar)
  | 'roar'       // Lucha / Dragón: suma +15 s al cronómetro

export interface AttackSpec {
  kind: AttackKind
  name: string
  description: string
  colorClass: string
}

export const ATTACK_SPECS: Record<AttackKind, AttackSpec> = {
  smoke: {
    kind: 'smoke',
    name: 'Pantalla de Humo',
    description: 'Frotá con el mouse o el dedo sobre el humo para despejar el tablero.',
    colorClass: 'bg-[#111827] text-white',
  },
  freeze: {
    kind: 'freeze',
    name: 'Rayo Hielo',
    description: '¡Cartas congeladas! Hacé doble clic rápido sobre el hielo para romperlo.',
    colorClass: 'bg-sky-600 text-white',
  },
  confusion: {
    kind: 'confusion',
    name: 'Confusión',
    description: '¡Las cartas del mazo se mezclan solas! Validá una letra correcta para calmarlas.',
    colorClass: 'bg-purple-700 text-white',
  },
  burn: {
    kind: 'burn',
    name: 'Tóxico / Quemadura',
    description: '¡El cronómetro corre al 2×! Validá una letra correcta para apagarlo.',
    colorClass: 'bg-orange-600 text-white',
  },
  paralysis: {
    kind: 'paralysis',
    name: 'Onda Trueno',
    description: '¡Parálisis! Tus botones quedaron bloqueados por 2 segundos.',
    colorClass: 'bg-amber-500 text-[#111827]',
  },
  sleep: {
    kind: 'sleep',
    name: 'Somnífero',
    description: '¡Te estás quedando dormido! Tocá "¡Despertar!" 3 veces para despejar la vista.',
    colorClass: 'bg-emerald-700 text-white',
  },
  rockslide: {
    kind: 'rockslide',
    name: 'Avalancha',
    description: '¡Rocas sobre el tablero! Hacé clic en las rocas para despejar las casillas.',
    colorClass: 'bg-stone-700 text-white',
  },
  whirlpool: {
    kind: 'whirlpool',
    name: 'Torbellino',
    description: '¡Una ola devolvió tus letras provisorias al mazo!',
    colorClass: 'bg-blue-700 text-white',
  },
  web: {
    kind: 'web',
    name: 'Telaraña',
    description: '¡Cartas atrapadas en telaraña! Hacé 2 clics rápidos para liberarlas.',
    colorClass: 'bg-lime-800 text-white',
  },
  roar: {
    kind: 'roar',
    name: 'Rugido',
    description: '¡El rugido alteró el reloj y sumó +15 segundos al cronómetro!',
    colorClass: 'bg-red-700 text-white',
  },
}

const TYPE_TO_ATTACK: Record<string, AttackKind> = {
  dark: 'smoke',
  ghost: 'smoke',
  ice: 'freeze',
  psychic: 'confusion',
  fairy: 'confusion',
  poison: 'burn',
  fire: 'burn',
  electric: 'paralysis',
  grass: 'sleep',
  normal: 'sleep',
  rock: 'rockslide',
  ground: 'rockslide',
  steel: 'rockslide',
  water: 'whirlpool',
  flying: 'whirlpool',
  bug: 'web',
  fighting: 'roar',
  dragon: 'roar',
}

/** Elige el ataque del Pokémon salvaje según sus tipos. */
export function pickAttackForTarget(target?: TargetPokemon): AttackKind {
  if (!target || target.types.length === 0) return 'smoke'
  const mapped = target.types
    .map((t) => TYPE_TO_ATTACK[t])
    .filter((k): k is AttackKind => Boolean(k))
  if (mapped.length === 0) return 'smoke'
  return mapped[Math.floor(Math.random() * mapped.length)]
}

export type BuddyStatus = 'ok' | 'stun' | 'sleep' | 'poison'

export const BUDDY_STATUS_LABEL: Record<BuddyStatus, { label: string; badgeClass: string }> = {
  ok: { label: 'Listo', badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  stun: { label: '💫 Aturdido', badgeClass: 'bg-amber-100 text-amber-900 border-amber-400' },
  sleep: { label: '💤 Dormido', badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-300' },
  poison: { label: '☠️ Envenenado', badgeClass: 'bg-purple-100 text-purple-900 border-purple-400' },
}

export function pickBuddyStatusInflicted(): Exclude<BuddyStatus, 'ok'> {
  const opts: Array<Exclude<BuddyStatus, 'ok'>> = ['stun', 'sleep', 'poison']
  return opts[Math.floor(Math.random() * opts.length)]
}

/** Cuenta regresiva inicial de una Batalla de Gimnasio (6 minutos). */
export const GYM_TIME_LIMIT_SEC = 360

/** Efecto que tu Compañero inflige al Pokémon del Líder de Gimnasio al
 * completar una palabra o hacer Combo 5, otorgando segundos extra al reloj. */
export function pickBuddyRivalEffect(buddyTypes: string[]): { verb: string; emoji: string } {
  if (buddyTypes.includes('fire') || buddyTypes.includes('dragon')) return { verb: 'quemó', emoji: '🔥' }
  if (buddyTypes.includes('electric')) return { verb: 'paralizó', emoji: '⚡' }
  if (buddyTypes.includes('ice')) return { verb: 'congeló', emoji: '❄️' }
  if (buddyTypes.includes('poison')) return { verb: 'envenenó', emoji: '☠️' }
  if (buddyTypes.includes('grass') || buddyTypes.includes('psychic') || buddyTypes.includes('fairy')) {
    return { verb: 'durmió', emoji: '💤' }
  }
  const fallback = [
    { verb: 'quemó', emoji: '🔥' },
    { verb: 'paralizó', emoji: '⚡' },
    { verb: 'durmió', emoji: '💤' },
    { verb: 'envenenó', emoji: '☠️' },
    { verb: 'congeló', emoji: '❄️' },
  ]
  return fallback[Math.floor(Math.random() * fallback.length)]
}

/** Tiempo objetivo en segundos según la dificultad:
 * - Fácil: 15:00 (cómodo para principiantes)
 * - Medio: 10:00
 * - Difícil (13x13): 08:00 */
export function targetSecondsForDifficulty(difficulty: Difficulty): number {
  if (difficulty === 'facil') return 900 // 15:00
  if (difficulty === 'medio') return 600 // 10:00
  return 480 // 08:00
}

/** Intervalo automático de ataque por tiempo (null en Fácil: solo contraataca al fallar). */
export function autoAttackIntervalSec(difficulty: Difficulty): number | null {
  if (difficulty === 'facil') return null
  if (difficulty === 'medio') return 50
  return 35
}

/** Calcula el porcentaje de PS restantes del Pokémon salvaje (solo baja al completar palabras enteras). */
export function wildHpPercent(completedWords: number, totalWords: number): number {
  if (totalWords <= 0) return 100
  const remaining = Math.max(0, totalWords - completedWords)
  return Math.round((remaining / totalWords) * 100)
}

export function formatTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
}
