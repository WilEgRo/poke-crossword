/**
 * bag.ts — Mochila de Entrenador persistente en localStorage:
 * - Baya Frambu (+15% probabilidad de captura en un lanzamiento)
 * - Cura Total (limpia cualquier ataque de estado del tablero y cura a tu Compañero)
 * - Master Ball (100% de captura garantizada)
 */

export type BagItemKey = 'razzBerry' | 'fullHeal' | 'masterBall'

const POKEAPI_ITEMS_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items'

/** Sprites oficiales de objetos de PokéAPI. */
export const ITEM_SPRITES = {
  razzBerry: `${POKEAPI_ITEMS_BASE}/razz-berry.png`,
  fullHeal: `${POKEAPI_ITEMS_BASE}/full-heal.png`,
  masterBall: `${POKEAPI_ITEMS_BASE}/master-ball.png`,
  pokeBall: `${POKEAPI_ITEMS_BASE}/poke-ball.png`,
  greatBall: `${POKEAPI_ITEMS_BASE}/great-ball.png`,
  ultraBall: `${POKEAPI_ITEMS_BASE}/ultra-ball.png`,
  bagPouch: `${POKEAPI_ITEMS_BASE}/berry-pouch.png`,
} as const

export interface BagItems {
  razzBerry: number
  fullHeal: number
  masterBall: number
}

export const BAG_KEY = 'poke-crossword:bag:v1'

const DEFAULT_BAG: BagItems = {
  razzBerry: 2,
  fullHeal: 1,
  masterBall: 0,
}

export function loadBag(): BagItems {
  try {
    const raw = localStorage.getItem(BAG_KEY)
    if (!raw) return { ...DEFAULT_BAG }
    const parsed = JSON.parse(raw) as Partial<BagItems>
    return {
      razzBerry: Number.isFinite(parsed.razzBerry) ? Math.max(0, Number(parsed.razzBerry)) : DEFAULT_BAG.razzBerry,
      fullHeal: Number.isFinite(parsed.fullHeal) ? Math.max(0, Number(parsed.fullHeal)) : DEFAULT_BAG.fullHeal,
      masterBall: Number.isFinite(parsed.masterBall) ? Math.max(0, Number(parsed.masterBall)) : DEFAULT_BAG.masterBall,
    }
  } catch {
    return { ...DEFAULT_BAG }
  }
}

export function saveBag(bag: BagItems): void {
  try {
    localStorage.setItem(BAG_KEY, JSON.stringify(bag))
  } catch {
    // Sin almacenamiento.
  }
}

export function consumeBagItem(bag: BagItems, key: BagItemKey): BagItems {
  if (bag[key] <= 0) return bag
  const next: BagItems = { ...bag, [key]: bag[key] - 1 }
  saveBag(next)
  return next
}

export function rewardBagForWin(
  bag: BagItems,
  opts: { isGym: boolean; wrongCount: number; newGymStreak: number },
): { bag: BagItems; summary: string } {
  const addRazz = opts.isGym ? 2 : 1
  const addHeal = opts.isGym || opts.wrongCount <= 2 ? 1 : 0
  // La Master Ball SOLO se otorga cada 5 rachas seguidas en Gimnasios (modo contrarreloj Difícil).
  const addMaster = opts.isGym && opts.newGymStreak > 0 && opts.newGymStreak % 5 === 0 ? 1 : 0

  const next: BagItems = {
    razzBerry: bag.razzBerry + addRazz,
    fullHeal: bag.fullHeal + addHeal,
    masterBall: bag.masterBall + addMaster,
  }
  saveBag(next)

  const parts: string[] = []
  if (addRazz > 0) parts.push(`+${addRazz} Baya Frambu`)
  if (addHeal > 0) parts.push(`+${addHeal} Cura Total`)
  if (addMaster > 0) parts.push(`+${addMaster} Master Ball`)
  return { bag: next, summary: parts.join(' · ') }
}
