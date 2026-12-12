/**
 * pokemon.ts — Tipos y catálogo embebido de Pokémon (Gen 1).
 *
 * No hay acceso a datos acá: para leer Pokémon, usá SIEMPRE la capa
 * `pokemon-data.ts` (`getPokemonById`, `getPokemonByGeneration`,
 * `searchPokemon`). Este archivo solo define el tipo `PokemonInfo`,
 * la URL de sprites y el catálogo embebido que usa la capa de datos
 * como fallback cuando falta `src/data/gen1.json`.
 */

export interface PokemonInfo {
  id: number
  /** Nombre en mayúsculas, sin espacios ni guiones: la respuesta del crucigrama. */
  name: string
  /** Nombre en inglés de PokéAPI, p. ej. "charizard". */
  nameEn: string
  /** Nombre para mostrar (español), p. ej. "Charizard". */
  displayName: string
  types: string[]
  /** Altura en decímetros (dato de PokéAPI). */
  height: number
  /** Peso en hectogramos (dato de PokéAPI). */
  weight: number
  /** Pista en español, descripción de Pokédex de la especie. */
  description: string
  spriteUrl: string
  generation: number
  /** Nombre en inglés del Pokémon del que evoluciona, o null. */
  evolvesFrom: string | null
  /** Nombres en inglés a los que evoluciona. */
  evolvesTo: string[]
}

/** URL pública del sprite oficial en el repositorio de sprites de PokéAPI. */
export function spriteUrlFor(id: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`
}

/**
 * Catálogo embebido (Gen 1) para jugar aunque falte `src/data/gen1.json`.
 * Las descripciones son pistas propias y breves basadas en el tipo y
 * el rasgo del Pokémon, no copias literales de la Pokédex.
 */
export const FALLBACK_POKEMON: PokemonInfo[] = [
  { id: 1, name: 'BULBASAUR', nameEn: 'bulbasaur', displayName: 'Bulbasaur', types: ['grass', 'poison'], height: 7, weight: 69, description: 'Lleva una semilla en el lomo desde que nace; es de tipo planta y veneno.', spriteUrl: spriteUrlFor(1), generation: 1, evolvesFrom: null, evolvesTo: ['ivysaur'] },
  { id: 2, name: 'IVYSAUR', nameEn: 'ivysaur', displayName: 'Ivysaur', types: ['grass', 'poison'], height: 10, weight: 130, description: 'Evolución de Bulbasaur; el brote de su lomo empieza a abrirse.', spriteUrl: spriteUrlFor(2), generation: 1, evolvesFrom: 'bulbasaur', evolvesTo: ['venusaur'] },
  { id: 3, name: 'VENUSAUR', nameEn: 'venusaur', displayName: 'Venusaur', types: ['grass', 'poison'], height: 20, weight: 1000, description: 'Su flor gigante se abre con la luz del sol; evolución final de Bulbasaur.', spriteUrl: spriteUrlFor(3), generation: 1, evolvesFrom: 'ivysaur', evolvesTo: [] },
  { id: 4, name: 'CHARMANDER', nameEn: 'charmander', displayName: 'Charmander', types: ['fire'], height: 6, weight: 85, description: 'La llama de su cola arde con fuerza cuando está sano; es de tipo fuego.', spriteUrl: spriteUrlFor(4), generation: 1, evolvesFrom: null, evolvesTo: ['charmeleon'] },
  { id: 5, name: 'CHARMELEON', nameEn: 'charmeleon', displayName: 'Charmeleon', types: ['fire'], height: 11, weight: 190, description: 'Evolución de Charmander, de carácter impulsivo y garras afiladas.', spriteUrl: spriteUrlFor(5), generation: 1, evolvesFrom: 'charmander', evolvesTo: ['charizard'] },
  { id: 6, name: 'CHARIZARD', nameEn: 'charizard', displayName: 'Charizard', types: ['fire', 'flying'], height: 17, weight: 905, description: 'Dragón de fuego que vuela y escupe llamas capaces de fundir rocas.', spriteUrl: spriteUrlFor(6), generation: 1, evolvesFrom: 'charmeleon', evolvesTo: [] },
  { id: 7, name: 'SQUIRTLE', nameEn: 'squirtle', displayName: 'Squirtle', types: ['water'], height: 5, weight: 90, description: 'Tortuga de tipo agua que se esconde en su caparazón al sentir peligro.', spriteUrl: spriteUrlFor(7), generation: 1, evolvesFrom: null, evolvesTo: ['wartortle'] },
  { id: 8, name: 'WARTORTLE', nameEn: 'wartortle', displayName: 'Wartortle', types: ['water'], height: 10, weight: 225, description: 'Evolución de Squirtle, con orejas y cola peludas como símbolo de edad.', spriteUrl: spriteUrlFor(8), generation: 1, evolvesFrom: 'squirtle', evolvesTo: ['blastoise'] },
  { id: 9, name: 'BLASTOISE', nameEn: 'blastoise', displayName: 'Blastoise', types: ['water'], height: 16, weight: 855, description: 'Sus cañones de agua disparan con una presión enorme; evolución final de Squirtle.', spriteUrl: spriteUrlFor(9), generation: 1, evolvesFrom: 'wartortle', evolvesTo: [] },
  { id: 10, name: 'CATERPIE', nameEn: 'caterpie', displayName: 'Caterpie', types: ['bug'], height: 3, weight: 29, description: 'Oruga verde de tipo bicho, la primera de muchas evoluciones.', spriteUrl: spriteUrlFor(10), generation: 1, evolvesFrom: null, evolvesTo: ['metapod'] },
  { id: 11, name: 'METAPOD', nameEn: 'metapod', displayName: 'Metapod', types: ['bug'], height: 7, weight: 99, description: 'Capullo inmóvil que espera su evolución dentro de una dura coraza.', spriteUrl: spriteUrlFor(11), generation: 1, evolvesFrom: 'caterpie', evolvesTo: ['butterfree'] },
  { id: 12, name: 'BUTTERFREE', nameEn: 'butterfree', displayName: 'Butterfree', types: ['bug', 'flying'], height: 11, weight: 320, description: 'Mariposa de tipo bicho y volador, con polvos en las alas.', spriteUrl: spriteUrlFor(12), generation: 1, evolvesFrom: 'metapod', evolvesTo: [] },
  { id: 16, name: 'PIDGEY', nameEn: 'pidgey', displayName: 'Pidgey', types: ['normal', 'flying'], height: 3, weight: 18, description: 'Pajarito común de tipo normal y volador, muy fácil de encontrar.', spriteUrl: spriteUrlFor(16), generation: 1, evolvesFrom: null, evolvesTo: ['pidgeotto'] },
  { id: 17, name: 'PIDGEOTTO', nameEn: 'pidgeotto', displayName: 'Pidgeotto', types: ['normal', 'flying'], height: 11, weight: 300, description: 'Evolución de Pidgey, territorial y de vuelo rápido.', spriteUrl: spriteUrlFor(17), generation: 1, evolvesFrom: 'pidgey', evolvesTo: ['pidgeot'] },
  { id: 19, name: 'RATTATA', nameEn: 'rattata', displayName: 'Rattata', types: ['normal'], height: 3, weight: 35, description: 'Ratón morado de tipo normal, famoso por aparecer en todas partes.', spriteUrl: spriteUrlFor(19), generation: 1, evolvesFrom: null, evolvesTo: ['raticate'] },
  { id: 25, name: 'PIKACHU', nameEn: 'pikachu', displayName: 'Pikachu', types: ['electric'], height: 4, weight: 60, description: 'Ratón eléctrico de mejillas rojas; su cola tiene forma de rayo.', spriteUrl: spriteUrlFor(25), generation: 1, evolvesFrom: 'pichu', evolvesTo: ['raichu'] },
  { id: 26, name: 'RAICHU', nameEn: 'raichu', displayName: 'Raichu', types: ['electric'], height: 8, weight: 300, description: 'Evolución de Pikachu, con una cola larga que descarga electricidad.', spriteUrl: spriteUrlFor(26), generation: 1, evolvesFrom: 'pikachu', evolvesTo: [] },
  { id: 37, name: 'VULPIX', nameEn: 'vulpix', displayName: 'Vulpix', types: ['fire'], height: 6, weight: 99, description: 'Zorro de fuego con seis colas que al nacer es una sola.', spriteUrl: spriteUrlFor(37), generation: 1, evolvesFrom: null, evolvesTo: ['ninetales'] },
  { id: 39, name: 'JIGGLYPUFF', nameEn: 'jigglypuff', displayName: 'Jigglypuff', types: ['normal', 'fairy'], height: 5, weight: 55, description: 'Canta una canción que duerme a quien la escucha; es redondo y rosa.', spriteUrl: spriteUrlFor(39), generation: 1, evolvesFrom: 'igglybuff', evolvesTo: ['wigglytuff'] },
  { id: 41, name: 'ZUBAT', nameEn: 'zubat', displayName: 'Zubat', types: ['poison', 'flying'], height: 8, weight: 75, description: 'Murciélago sin ojos que se orienta con ondas sonoras en las cuevas.', spriteUrl: spriteUrlFor(41), generation: 1, evolvesFrom: null, evolvesTo: ['golbat'] },
  { id: 92, name: 'GASTLY', nameEn: 'gastly', displayName: 'Gastly', types: ['ghost', 'poison'], height: 13, weight: 1, description: 'Bola de gas fantasma que se esconde en la oscuridad.', spriteUrl: spriteUrlFor(92), generation: 1, evolvesFrom: null, evolvesTo: ['haunter'] },
  { id: 93, name: 'HAUNTER', nameEn: 'haunter', displayName: 'Haunter', types: ['ghost', 'poison'], height: 16, weight: 1, description: 'Fantasma con manos flotantes que acecha en la oscuridad.', spriteUrl: spriteUrlFor(93), generation: 1, evolvesFrom: 'gastly', evolvesTo: ['gengar'] },
  { id: 94, name: 'GENGAR', nameEn: 'gengar', displayName: 'Gengar', types: ['ghost', 'poison'], height: 15, weight: 405, description: 'Fantasma travieso que se esconde en las sombras y ríe de noche.', spriteUrl: spriteUrlFor(94), generation: 1, evolvesFrom: 'haunter', evolvesTo: [] },
  { id: 104, name: 'CUBONE', nameEn: 'cubone', displayName: 'Cubone', types: ['ground'], height: 4, weight: 65, description: 'Lleva el cráneo de su madre como casco; es de tipo tierra.', spriteUrl: spriteUrlFor(104), generation: 1, evolvesFrom: null, evolvesTo: ['marowak'] },
  { id: 133, name: 'EEVEE', nameEn: 'eevee', displayName: 'Eevee', types: ['normal'], height: 3, weight: 65, description: 'Puede evolucionar en muchas formas distintas según su entorno.', spriteUrl: spriteUrlFor(133), generation: 1, evolvesFrom: null, evolvesTo: ['vaporeon', 'jolteon', 'flareon'] },
  { id: 143, name: 'SNORLAX', nameEn: 'snorlax', displayName: 'Snorlax', types: ['normal'], height: 21, weight: 4600, description: 'Gigante dormilón que solo despierta para comer.', spriteUrl: spriteUrlFor(143), generation: 1, evolvesFrom: 'munchlax', evolvesTo: [] },
  { id: 147, name: 'DRATINI', nameEn: 'dratini', displayName: 'Dratini', types: ['dragon'], height: 18, weight: 33, description: 'Pequeño dragón serpiente que vive en el agua.', spriteUrl: spriteUrlFor(147), generation: 1, evolvesFrom: null, evolvesTo: ['dragonair'] },
  { id: 148, name: 'DRAGONAIR', nameEn: 'dragonair', displayName: 'Dragonair', types: ['dragon'], height: 40, weight: 165, description: 'Evolución de Dratini, con perlas que controlan el clima.', spriteUrl: spriteUrlFor(148), generation: 1, evolvesFrom: 'dratini', evolvesTo: ['dragonite'] },
  { id: 150, name: 'MEWTWO', nameEn: 'mewtwo', displayName: 'Mewtwo', types: ['psychic'], height: 20, weight: 1220, description: 'Pokémon legendario creado en un laboratorio; es de tipo psíquico.', spriteUrl: spriteUrlFor(150), generation: 1, evolvesFrom: null, evolvesTo: [] },
]
