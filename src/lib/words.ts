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

export type WordCategory = 'pokemon' | 'ataque' | 'ciudad' | 'lider' | 'objeto' | 'tipo' | 'micro'
export type Difficulty = 'facil' | 'medio' | 'dificil'

export const DIFFICULTY_REVEAL: Record<Difficulty, { sprite: number; text: number }> = {
  facil: { sprite: 2, text: 2 },
  medio: { sprite: 1, text: 1 },
  dificil: { sprite: 0, text: 1 },
}

/** Generación máxima incluida según la dificultad:
 * - Fácil: solo Gen 1 (Kanto, 151 Pokémon)
 * - Medio: Gen 1–3 (Kanto, Johto y Hoenn, 385 Pokémon)
 * - Difícil: Gen 1–9 (todas las generaciones mezcladas, 1.024 Pokémon) */
export const DIFFICULTY_MAX_GEN: Record<Difficulty, number> = {
  facil: 1,
  medio: 3,
  dificil: 9,
}

/** URL del artwork oficial HD de PokéAPI para bloques grandes de imagen. */
export function getOfficialArtworkUrl(entry: WordEntry): string {
  const match = /^pokemon-(\d+)$/.exec(entry.id)
  if (match) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${match[1]}.png`
  }
  return entry.spriteUrl
}

/** URL del artwork oficial SHINY (variocolor) de PokéAPI. */
export function getOfficialShinyArtworkUrl(entry: WordEntry): string {
  const match = /^pokemon-(\d+)$/.exec(entry.id)
  if (match) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${match[1]}.png`
  }
  return entry.spriteUrl
}

/** URL del sprite SHINY de PokéAPI. */
export function getShinySpriteUrl(entry: WordEntry): string {
  const match = /^pokemon-(\d+)$/.exec(entry.id)
  if (match) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${match[1]}.png`
  }
  return entry.spriteUrl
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

/** Palabras cortas y siglas 100% del universo Pokémon (siglas reales del juego,
 * personajes, bayas, objetos, regiones y mecánicas) para rellenar los cruces
 * cortos sin mezclar jamás nada ajeno a Pokémon. */
const POKE_EXTRA_SHORT_RAW: ReadonlyArray<[string, string]> = [
  // Siglas reales de Pokémon (2–3 letras)
  ['PS', 'Puntos de\nSalud'],
  ['PP', 'Puntos de\nPoder'],
  ['MT', 'Máquina\nTécnica'],
  ['MO', 'Máquina\nOculta'],
  ['PC', 'Caja de\nPokémon'],
  ['KO', 'Fuera de\ncombate'],
  ['EV', 'Puntos de\nEsfuerzo'],
  ['IV', 'Valores\nIndiv.'],
  ['HP', 'Salud\n(inglés)'],
  ['XP', 'Experiencia'],
  ['EXP', 'Experiencia'],
  ['TM', 'Máq. Técn.\n(inglés)'],
  ['HM', 'Máq. Ocult.\n(inglés)'],
  ['DT', 'Disco\nTécnico'],
  ['EX', 'Carta\nPokémon de la era XY'],
  ['GX', 'Carta\nPokémon de Alola'],
  ['GO', 'Pokémon\npara el móvil'],
  ['TR', 'Team\nRocket'],
  ['UE', 'Ultraente'],
  ['UB', 'Ultraente\n(inglés)'],
  ['NV', 'Nivel\nPokémon'],
  ['LV', 'Nivel\n(inglés)'],
  ['VS', 'Buscapelea'],
  ['TCG', 'Juego de\nCartas'],
  ['GTS', 'Intercambio\nGlobal'],
  ['ATQ', 'Estad.\nAtaque'],
  ['DEF', 'Estad.\nDefensa'],
  ['VEL', 'Estad.\nVelocidad'],
  ['ESP', 'Especial\n(Gen 1)'],
  ['GYM', 'Gimnasio\nPokémon'],
  ['DEX', 'Pokédex'],
  ['AZ', 'Rey antiguo\nde Kalos'],
  // Personajes reales del universo Pokémon
  ['ASH', 'Entrenador\nde Paleta'],
  ['OAK', 'Profesor\nde Kanto'],
  ['RED', 'Campeón\nde Kanto'],
  ['ELM', 'Profesor\nde Johto'],
  ['HOP', 'Rival\nde Galar'],
  ['MAX', 'Hermano\nde Aura'],
  ['MAY', 'Entrenadora\nde Hoenn'],
  ['KAI', 'Capitán\nde Alola'],
  ['LIZ', 'Líder gemela\nde Hoenn'],
  ['GARY', 'Rival\nde Ash'],
  ['AURA', 'Entrenadora\nde Hoenn'],
  ['AZUL', 'Rival\nde Kanto'],
  ['ROJO', 'Campeón\nde Kanto'],
  ['DAWN', 'Entrenadora\nde Sinnoh'],
  ['LEAF', 'Entrenadora\nde Kanto'],
  ['LEON', 'Campeón\nde Galar'],
  ['IRIS', 'Campeona\nde Teselia'],
  ['MAYA', 'Entrenadora\nde Sinnoh'],
  ['POLO', 'Rival\nde Sinnoh'],
  ['LANA', 'Capitana\nde Alola'],
  ['LILY', 'Amiga\nen Alola'],
  ['VITO', 'Líder gemelo\nde Hoenn'],
  ['KUKUI', 'Profesor\nde Alola'],
  ['ROWAN', 'Profesor\nde Sinnoh'],
  ['BIRCH', 'Profesor\nde Hoenn'],
  ['LANCE', 'Campeón\nDragón'],
  ['BRUNO', 'Alto Mando\nLucha'],
  ['CLAIR', 'Líder Dragón\nde Johto'],
  ['ARVEN', 'Amigo\nen Paldea'],
  ['PENNY', 'Amiga\nen Paldea'],
  // Bayas reales del juego
  ['BAYA', 'Fruta\ncurativa'],
  ['ARJA', 'Baya\ncurativa'],
  ['ZIDRA', 'Baya que\nrecupera PS'],
  ['MELOC', 'Baya cura\nveneno'],
  ['SAFRE', 'Baya cura\nquemadura'],
  ['PERA', 'Baya cura\nparálisis'],
  ['CAQUI', 'Baya cura\nconfusión'],
  ['ZREZA', 'Baya cura\nparálisis'],
  ['ATANA', 'Baya cura\nsueño'],
  ['PINIA', 'Baya de\ncaramelos'],
  ['ORAN', 'Baya Aranja\n(inglés)'],
  ['PECHA', 'Baya Meloc\n(inglés)'],
  ['LUM', 'Baya Ziuela\n(inglés)'],
  ['RAZZ', 'Baya Frambu\n(inglés)'],
  ['LEPPA', 'Baya Zanama\n(inglés)'],
  ['CHERI', 'Baya Zreza\n(inglés)'],
  // Objetos reales del juego
  ['BALL', 'Esfera de\ncaptura'],
  ['ETER', 'Objeto que\nrecupera PP'],
  ['BICI', 'Vehículo\nde ruta'],
  ['CANA', 'Caña de\npescar'],
  ['DOMO', 'Fósil de\nKabuto'],
  ['HELIX', 'Fósil de\nOmanyte'],
  ['AMBAR', 'Revive a\nAerodactyl'],
  ['FOSIL', 'Revive\nextintos'],
  ['PERLA', 'Objeto\nvalioso'],
  ['SEDA', 'Sube tipo\nNormal'],
  ['IMAN', 'Sube tipo\nEléctrico'],
  ['GARRA', 'Objeto de\ncombate'],
  ['CEBO', 'Objeto de\nZona Safari'],
  ['MALLA', 'Tipo de\nPoké Ball'],
  ['OCASO', 'Poké Ball\nnocturna'],
  ['LUJO', 'Poké Ball\nde amistad'],
  ['HONOR', 'Poké Ball\nespecial'],
  ['SANA', 'Poké Ball\ncurativa'],
  ['VELOZ', 'Ball del\n1er turno'],
  ['PESO', 'Ball para\npesados'],
  ['AMIGO', 'Poké Ball\nde amistad'],
  ['AMOR', 'Ball de\ngénero op.'],
  ['LUNA', 'Piedra\nevolutiva'],
  ['SOL', 'Piedra\nevolutiva'],
  ['HOJA', 'Piedra\nevolutiva'],
  ['ALBA', 'Piedra\nevolutiva'],
  ['NOCHE', 'Piedra\nevolutiva'],
  ['ORBE', 'Objeto\nlegendario'],
  ['JOYA', 'Potencia\nun tipo'],
  ['LAZO', 'Objeto de\ncrianza'],
  ['CINTA', 'Premio de\nconcurso'],
  ['MAPA', 'Muestra\nla región'],
  ['RADAR', 'Busca\nvariocolor'],
  ['LLAVE', 'Abre\ngimnasios'],
  ['PASE', 'Boleto de\nbarco/tren'],
  ['LENTE', 'Sube\nprecisión'],
  ['CASCO', 'Daña al\ncontacto'],
  ['BANDA', 'Resiste\ncon 1 PS'],
  ['GAFAS', 'Sube Atq.\nEspecial'],
  ['REPEL', 'Aleja\nsalvajes'],
  // Regiones y lugares del juego
  ['KANTO', 'Región\nGen 1'],
  ['JOHTO', 'Región\nGen 2'],
  ['HOENN', 'Región\nGen 3'],
  ['KALOS', 'Región\nGen 6'],
  ['ALOLA', 'Región\nGen 7'],
  ['GALAR', 'Región\nGen 8'],
  ['HISUI', 'Antigua\nSinnoh'],
  ['UNOVA', 'Teselia\n(inglés)'],
  ['ORRE', 'Región de\nColosseum'],
  ['RUTA', 'Camino\nPokémon'],
  ['CUEVA', 'Lugar de\nZubat'],
  ['MONTE', 'Monte Moon\no Silver'],
  ['ISLA', 'Islas Espuma\no Canela'],
  ['LIGA', 'Torneo de\nCampeones'],
  ['SILPH', 'Empresa de\nAzafrán'],
  ['DEVON', 'Empresa\nde Hoenn'],
  ['TORRE', 'Torre de\ncombate'],
  ['MOON', 'Monte de\nClefairy'],
  ['ANNE', 'Barco\nS.S. Anne'],
  ['ANIL', 'Meseta de\nla Liga'],
  ['OLIVO', 'Ciudad\nde Johto'],
  ['FERRO', 'Ciudad\nde Hoenn'],
  // Mecánicas 100% Pokémon
  ['POKE', 'Prefijo de\nla saga'],
  ['MEGA', 'Evolución\ntemporal'],
  ['GIGA', 'Forma\nGigamax'],
  ['TERA', 'Teracrista-\nlización'],
  ['DINA', 'Fenómeno\nDinamax'],
  ['SHINY', 'Pokémon\nvariocolor'],
  ['STAB', 'Bono del\nmismo tipo'],
  ['CRIT', 'Golpe\ncrítico'],
]

function buildMicroEntries(raw: ReadonlyArray<[string, string]>, prefix: string): WordEntry[] {
  return raw.map(([word, clueText], idx) => ({
    id: `${prefix}-${idx}`,
    word,
    displayName: word,
    sourceName: word,
    category: 'micro',
    clueText,
    clueKind: 'text',
    spriteUrl: '',
    types: [],
    isAbbrev: false,
    sourceId: null,
  }))
}

const POKE_EXTRA_SHORT: WordEntry[] = buildMicroEntries(POKE_EXTRA_SHORT_RAW, 'pokeextra')

export function getPokemonShortExtras(): WordEntry[] {
  return [...POKE_EXTRA_SHORT]
}

export function getWordPool(): WordEntry[] {
  return [...ALL]
}

/** Vocabulario completo (sin abreviaturas) filtrado por dificultad:
 * - Fácil: si se pasa una Pokédex regional (Kanto 151, Johto 251, Hoenn 202),
 *   usa exactamente los Pokémon de esa Pokédex regional (incluidos los clásicos
 *   que habitan esa región); si no, usa Gen 1.
 * - Medio: siempre Gen 1–3 en todas las regiones.
 * - Difícil: siempre Gen 1–9 en todas las regiones.
 * Además incluye las demás categorías del universo Pokémon (ataques, ciudades, líderes, objetos, tipos). */
export function getWordPoolForDifficulty(
  difficulty: Difficulty,
  regionalDexSet?: ReadonlySet<number> | null,
): WordEntry[] {
  const maxGen = DIFFICULTY_MAX_GEN[difficulty]
  return ALL.filter((w) => {
    if (w.isAbbrev) return false
    if (w.category === 'pokemon') {
      if (difficulty === 'facil' && regionalDexSet && regionalDexSet.size > 0) {
        const m = /^pokemon-(\d+)$/.exec(w.id)
        const num = m ? Number(m[1]) : 0
        return regionalDexSet.has(num)
      }
      const gen = w.generation ?? 1
      return gen <= maxGen
    }
    return true
  })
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
export function makeClueFor(entry: WordEntry, _index: number, difficulty: Difficulty = 'facil'): Clue {
  if (entry.category === 'pokemon') {
    // Siempre sprite para Pokémon: visualmente claro y fiel a un crucigrama Pokémon.
    return { kind: 'sprite', spriteUrl: entry.spriteUrl }
  }
  if (entry.category === 'ataque') {
    const [, typeLine, powerLine] = entry.clueText.split('\n')
    const shortType = (typeLine ?? '').replace(/^TIPO\s+/i, '').trim()
    const shortPower = (powerLine ?? '').replace(/^POT\s+/i, '').trim()
    if (difficulty === 'dificil') {
      return { kind: 'text', text: shortType ? `ATQ.\n${shortType}` : 'ATAQUE' }
    }
    if (difficulty === 'medio') {
      return { kind: 'text', text: shortType ? `ATAQUE\n${shortType}` : 'ATAQUE' }
    }
    const powerPart = shortPower && shortPower !== '—' ? ` · ${shortPower}` : ''
    return {
      kind: 'text',
      text: shortType ? `ATAQUE\n${shortType}${powerPart}` : 'ATAQUE',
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
