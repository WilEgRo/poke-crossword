/**
 * words.ts — Vocabulario unificado de Gen 1-9 (la capa de acceso a datos
 * de las palabras del crucigrama).
 *
 * TODA la lectura de palabras pasa por acá: el juego y la UI nunca
 * importan `src/data/*.json` directamente ni llaman a ninguna API.
 *
 * El vocabulario (`src/data/words.json`, generado con
 * `scripts/seed-words.mjs`) es TODO Pokémon Gen 1-9 (1.025, con sprite),
 * ataques 1-920 en español, ciudades de Kanto (11), líderes de gimnasio
 * de Kanto (8), objetos (15) y tipos (15, solo Gen 1). Cada entrada
 * tiene su propia pista, que nunca revela el nombre de la respuesta.
 * Las ciudades, líderes, objetos y tipos siguen siendo Gen 1: no se
 * agregaron los de otras generaciones.
 *
 * ABREVIATURAS (regla de Wilson): cada entrada tiene además una
 * entrada de abreviatura con las INICIALES de su nombre completo:
 * "Pueblo Paleta" -> PP, "Bici de Carrera" -> BC, "Máquina Técnica"
 * -> MT, "Pikachu" -> P, "Mewtwo" -> M. La pista de una abreviatura
 * es la pista de su entrada original (el sprite, o su descripción).
 * Las abreviaturas de 1 letra solo valen en huecos de 1 casilla,
 * las de 2 en huecos de 2.
 */
import wordsData from '../data/words.json'

export type WordCategory = 'pokemon' | 'ataque' | 'ciudad' | 'lider' | 'objeto' | 'tipo'
export type Difficulty = 'facil' | 'medio' | 'dificil'

export const DIFFICULTY_REVEAL: Record<Difficulty, { sprite: number; text: number }> = {
  facil: { sprite: 2, text: 2 },
  medio: { sprite: 1, text: 1 },
  dificil: { sprite: 0, text: 1 },
}

export interface WordEntry {
  /** Id único, p. ej. "pokemon-25" o "pokemon-25-abbr". */
  id: string
  /** Respuesta tal como se coloca en el tablero, en mayúsculas sin espacios. */
  word: string
  /** Nombre para mostrar, p. ej. "Pikachu" o "Pueblo Paleta". */
  displayName: string
  /** Nombre completo original (para una abreviatura, el nombre del que sale). */
  sourceName: string
  category: WordCategory
  /** Pista en texto (para Pokémon no se usa: la pista es el sprite o el tipo). */
  clueText: string
  clueKind: 'sprite' | 'text'
  spriteUrl: string
  /** Tipos en inglés de PokéAPI (solo Pokémon y ataques). */
  types: string[]
  /** Generación del Pokémon (solo Pokémon; 1-9). */
  generation?: number
  /** true si es una abreviatura por iniciales. */
  isAbbrev: boolean
  /** Id de la entrada original (solo abreviaturas). */
  sourceId: string | null
}

export interface Clue {
  kind: 'sprite' | 'text'
  text?: string
  spriteUrl?: string
  /** Patrón que se muestra en la pista (lo pone el generador, no
      `makeClueFor`): la mayoría de las letras ocultas, solo 1-2
      reveladas (E___E, C________, CHARIZAR_, CHARIZAR…). Nunca el
      nombre completo en texto (corrección de Wilson, 2026-12-12):
      el sprite sí se muestra, reconocer al Pokémon por el dibujo
      es parte del juego. */
  pattern?: string
}

interface DataFile {
  generation: number
  count: number
  words: WordEntry[]
}

function loadSource(): WordEntry[] {
  try {
    const data = wordsData as unknown as DataFile
    if (Array.isArray(data?.words) && data.words.length >= 100) return data.words
  } catch {
    // Sin JSON local: no hay vocabulario.
  }
  return []
}

const ALL: WordEntry[] = loadSource()

const TYPE_ES: Record<string, string> = {
  grass: 'PLANTA',
  poison: 'VENENO',
  fire: 'FUEGO',
  flying: 'VOLADOR',
  water: 'AGUA',
  bug: 'BICHO',
  normal: 'NORMAL',
  electric: 'ELÉCTRICO',
  ground: 'TIERRA',
  fairy: 'HADA',
  fighting: 'LUCHA',
  psychic: 'PSÍQUICO',
  rock: 'ROCA',
  ghost: 'FANTASMA',
  ice: 'HIELO',
  dragon: 'DRAGÓN',
  dark: 'SINIESTRO',
  steel: 'ACERO',
}

export function getWordPool(): WordEntry[] {
  return [...ALL]
}

export function getFullWords(): WordEntry[] {
  return ALL.filter((w) => !w.isAbbrev)
}

export function getAbbrevEntries(): WordEntry[] {
  return ALL.filter((w) => w.isAbbrev)
}

export function getWordById(id: string): WordEntry | undefined {
  return ALL.find((w) => w.id === id)
}

/**
 * Pista de una palabra: LA pista que se muestra en su casilla del
 * tablero (y en el botón Palabra). Nunca contiene el nombre.
 * - Fácil: Pokémon puede usar su tipo y ataques incluyen tipo y
 *   potencia; Medio y Difícil ocultan esos detalles.
 * - Abreviatura de Pokémon: siempre el sprite de su Pokémon
 *   (regla de Wilson: la pista es Pikachu, la respuesta es P).
 * - Ciudades, líderes, objetos y tipos conservan su descripción.
 */
export function makeClueFor(entry: WordEntry, index: number, difficulty: Difficulty = 'facil'): Clue {
  if (entry.category === 'pokemon') {
    if (entry.isAbbrev) {
      return { kind: 'sprite', spriteUrl: entry.spriteUrl }
    }
    if (difficulty === 'facil' && index % 3 === 2) {
      return {
        kind: 'text',
        text: `TIPO\n${entry.types.map((t) => TYPE_ES[t] ?? t.toUpperCase()).join('/')}`,
      }
    }
    return { kind: 'sprite', spriteUrl: entry.spriteUrl }
  }
  if (entry.category === 'ataque') {
    const [attackLabel, typeLine, powerLine] = entry.clueText.split('\n')
    if (difficulty === 'dificil') {
      return { kind: 'text', text: typeLine ?? entry.clueText }
    }
    if (difficulty === 'medio') {
      return { kind: 'text', text: [attackLabel, typeLine].filter(Boolean).join('\n') }
    }
    return {
      kind: 'text',
      text: [attackLabel, typeLine, powerLine].filter(Boolean).join('\n'),
    }
  }
  return { kind: 'text', text: entry.clueText }
}

/**
 * Cuántas entradas de abreviatura de 1 letra hay por cada inicial.
 * El generador lo usa para no elegir palabras con letras que
 * ninguna abreviatura puede responder (Q, U, X, Y no tienen
 * ninguna entrada en Gen 1) y para preferir las palabras con
 * letras abundantes.
 */
export function initialAvailability(): Map<string, number> {
  const map = new Map<string, number>()
  for (const e of ALL) {
    if (e.isAbbrev && e.word.length === 1) {
      map.set(e.word, (map.get(e.word) ?? 0) + 1)
    }
  }
  return map
}

/** Generaciones presentes en el vocabulario (1-9). */
export function getAvailableGenerations(): number[] {
  const gens = new Set<number>()
  for (const e of ALL) {
    if (e.category === 'pokemon' && e.generation) gens.add(e.generation)
  }
  return [...gens].sort((a, b) => a - b)
}
