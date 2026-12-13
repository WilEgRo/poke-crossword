# Investigación: ampliar el vocabulario para llenar la cuadrícula

Fecha: 2026-12-12. Pregunta de Wilson: ¿se puede usar no solo Pokémon, sino también ataques o nombres de personajes, para que entren todos en la cuadrícula?

## Estado actual (2026-12-12): refactor de Wilson — Autodefinido

**Las plantillas ya no existen.** Wilson reescribió el generador él
mismo (commit 37b24693, +1099/-2103 líneas): se eliminaron
`TEMPLATES`, `fillTemplate`, `slotsFromTemplate`,
`countSeparators` y `cortadaPattern`, y con ellos los recortes,
los comodines y las cortadas. **Todas las palabras del tablero son
completas** (`kind: 'full'`, `word === entry.word`).

El tablero lo construye el generador **Autodefinido**
(`buildAutodefinidoAttempt` en `src/lib/crossword.ts`): presets
11x11 (esquinas 2x2 o 3x3), 12x12 (3x3) y 13x13 (2x2, solo
Difícil); 3 protagonistas largas en los bordes (2 horizontales y
1 vertical), después Pokémon y extras de 3-5 letras que cruzan con
ellas, y por último palabras **micro** (148 siglas y términos
técnicos de 2-5 letras, PS, MT, ASH, OAK..., construidas en el
código, no en `words.json`) para cerrar los huecos. Hasta 90
intentos por preset, se queda el mejor válido por puntaje
`fill * 200 + pokémon * 16 + cruces * 5`. En las esquinas van 4
**PhotoBlocks** con el artwork oficial en HD: 3 protagonistas +
1 decorativo con el emblema de Poké Cruci.

**La dificultad ya no es el tamaño ni las pistas solas: es la
generación** (`getWordPoolForDifficulty` + `DIFFICULTY_MAX_GEN`):
Fácil solo Gen 1 (pool 1.100), Medio Gen 1-3 (pool 1.334),
Difícil Gen 1-9 (pool 1.973) y tablero 13x13. El selector de
generación se eliminó. Guardado v12 (con `photoBlocks` y `cols`).

**Resultado medido (2026-12-12, `scripts/test-generator.ts`,
30 partidas por dificultad): 90/90 válidas, 0 errores, 0 fugas
de nombre, 100% palabras completas, 4 bloques de foto en
todas.** Fácil: fill mediana 0,75, 16,5 palabras, 9 Pokémon,
6,5 micro, 0 otras categorías, 18 cruces, 11x11 en 22 y 12x12
en 8. Medio: fill 0,78, 16 palabras, 9,5 Pokémon, 6,5 micro,
0 otras, 18 cruces, 11x11 en 16 y 12x12 en 14. Difícil: fill
0,71, 24 palabras, 12 Pokémon, 13 micro, 0 otras, 26 cruces,
13x13 en 30.

**Nota honesta del refactor:** el tablero es solo Pokémon +
micro — en 90 partidas (1.720 palabras) no entró ni un ataque,
ni una ciudad, ni un líder, ni un objeto, ni un tipo (mediana 0
en las tres dificultades), aunque el vocabulario los tiene. Y
~40% del tablero son micro de 2 letras. Los nombres largos
entran como protagonistas (3 por tablero), no como el grueso.
El llenado es ~0,75, no 1,00 (quedan casillas oscuras vacías),
a cambio del 100% de palabras completas. El comentario del
código dice "~85% Pokémon" y no se cumple: medido son ~55%.

Lo que sigue en este documento es **historia de la
investigación** (REA, vocabulario, plantillas, recortes,
comodines, cortadas y las decisiones de Wilson que llevaron al
refactor). Las secciones de plantillas y tasas de llenado por
plantilla quedaron obsoletas: no describen el código actual.
Se conservan porque explican POR QUÉ se llegó al Autodefinido.

## Reglas de Wilson (2026-12-12, textuales, no reinterpretadas)

1. Se acepta UNA sola letra como respuesta: un Pikachu en una sola casilla -> P. Una casilla sola y la pregunta es Mewtwo -> M.
2. Abreviaturas con iniciales: si la pista dice "Pueblo Paleta" y solo hay 2 casillas, la respuesta es PP. "Bici de Carrera" -> BC. MT (Máquina Técnica) y MO (Máquina Oculta) son abreviaturas de 2 letras.
3. Casilla de pregunta dividida en 2: siempre que la casilla de pregunta tenga por debajo otra casilla o por la derecha otra casilla, van 2 preguntas: una para el vertical y otra para el horizontal.
4. La pista del medio corta AMBAS, vertical y horizontal: no se puede colocar una letra encima de una pregunta.
5. TODO el tablero debe llenarse, nada vacío: toda la primera fila son preguntas, toda la primera columna son preguntas. La casilla 1:1 (esquina superior izquierda) es el LOGO o la cara en la que estamos (después Wilson sube ahí una torre/imagen; por ahora hay una Poké Ball dibujada con CSS).
   - **Corrección 2026-12-12 (captura Puzle 5)**: NO puede haber preguntas verticales en la columna 1: todas deben ser horizontales (▶). La fila 0 lleva solo verticales (▼). Las respuestas de 1 letra deben ser LIMITADAS y pocas (máximo 4 por tablero, máximo 3 de 2 letras): tienen que haber más respuestas LARGAS para darle dificultad. No se puede cerrar en el medio con un techo de solo preguntas (ninguna fila entera de pistas en el medio). Una palabra puede terminar en 9 letras y la 10 es una pregunta, sea vertical u horizontal según dónde termine.
6. Vocabulario: TODO de la primera generación, en español: nombres de Pokémon, ataques en español, MT/MO, líderes de gimnasio, nombres de ciudades en español, y objetos del juego.
   - **Ampliación 2026-12-12 (aprobada por Wilson)**: vocabulario de las 9 generaciones (1.025 Pokémon, 938 ataques). Ciudades, líderes, objetos y tipos siguen siendo solo Gen 1.
   - **Qué quedó de estas reglas tras el refactor de Wilson
     (2026-12-12, commit 37b24693)**: las reglas 2, 3 y 4 siguen
     vigentes en el Autodefinido (abreviaturas por iniciales en
     los datos, casilla de pista dividida en 2, la pista corta
     ambas direcciones). La regla 1 (respuestas de 1 letra) quedó
     solo en los datos: el generador NO coloca abreviaturas ni
     palabras de 1 letra en el tablero (las filtra y
     `validatePuzzle` exige ≥3 letras para lo no-micro); los
     cruces cortos los resuelven las palabras micro (2-5 letras).
     La regla 5 (tablero lleno al 100%, fila 0 y columna 0 todas
     pistas, (0,0) logo) ya NO describe el tablero: el
     Autodefinido no tiene techo de fila 0/columna 0, las
     esquinas son bloques de foto (3 protagonistas + 1
     decorativo con el emblema) y el llenado mediano es ~0,75
     (quedan casillas oscuras vacías). La regla 6 sigue: todo el
     vocabulario de Gen 1-9, en español.

## Datos medidos (PokéAPI, Gen 1)

### Nombres de Pokémon Gen 1 (ya en `src/data/gen1.json`)
- 151 nombres. Distribución por longitud: 3 letras: 2, 4: 4, 5: 10, 6: 30, 7: 41, 8: 28, 9: 22, 10: 14.
- Cortos (≤5 letras): solo 16.

### Ataques Gen 1 (165 movimientos, nombres en español desde PokéAPI)
- Fuente: `scripts/gen1-moves-es.json` (165 peticiones, 1 por movimiento).
- Distribución por longitud (nombre limpio, sin espacios ni tildes): 4: 3, 5: 5, 6: 13, 7: 17, 8: 22, 9: 28, 10: 26, 11: 35, 12: 5, 13: 4, 14: 5, 15: 2.
- Cortos (≤5): solo 8: CANTO, CORTE, FURIA, RAYO, SAÑA, SURF, VUELO, ÁCIDO.
- 54 de los 165 son frases de varias palabras ("Golpe Kárate", "Doble Bofetón", "Puño Fuego"): al quitar el espacio quedan palabras de 11-15 letras. Sus abreviaturas por iniciales (GK, DB, PF...) sí son útiles como palabras de 2 letras.

## Vocabulario unificado (`src/data/words.json`, generado con `scripts/seed-words.mjs`)

- 3.946 entradas: 1.973 completas + 1.973 abreviaturas por iniciales.
- Completas por categoría: Pokémon 1.025 (Gen 1: 151, Gen 2: 100, Gen 3: 135, Gen 4: 107, Gen 5: 156, Gen 6: 72, Gen 7: 88, Gen 8: 96, Gen 9: 120), ataques 938 (ids 1-920 en el CSV de PokéAPI; 921-938 no existen ahí; Gen 1 reutiliza `gen1-moves-es.json`), ciudades 11, líderes 8, objetos 15, tipos 18 (los 15 de Gen 1 más Siniestro, Acero y Hada).
- Abreviaturas: 1.460 de 1 letra, 504 de 2 letras, 9 de 3. Las 26 letras tienen abreviaturas de 1 letra.
- Distribución de las completas por longitud: 3: 2, 4: 25, 5: 75, 6: 216, 7: 331, 8: 326, 9: 285, 10: 228, 11: 194 (el resto, 12+).
- Fuente Gen 2-9: `scripts/fetch-gen2-9.mjs` descarga UNA sola vez los CSV oficiales de PokéAPI (7 archivos en `scripts/pokeapi-csv/`, cacheados) en vez de ~1.600 peticiones individuales; genera `scripts/gen2-9-pokemon.json` (874 Pokémon, ids 152-1025) y `scripts/all-moves-es.json` (920 movimientos). Idioma español verificado: id 7 en `languages.csv`.
- Cada entrada tiene su propia pista, que nunca revela el nombre (verificado en el seed; la única excepción encontrada fue el ataque "Psíquico", cuyo nombre ES un tipo: su pista no lleva el tipo).
- La descripción de Pokédex de los Pokémon NO se usa como pista (a veces contiene el nombre, p. ej. Weezing): la pista de un Pokémon es su sprite o su texto de tipo.
- Tamaño final: `words.json` = 1,4 MB (Gen 1 era 236 KB). El build lo embebe en el bundle JS (1,17 MB, 159 KB gzip): carga razonable, no hizo falta partirlo por generación.

## Por qué las plantillas anteriores fallaban y cómo se resolvió — [HISTORIA: era de plantillas, eliminadas en el refactor de Wilson, 2026-12-12]

- Las plantillas Rejilla A/B/C tenían TODOS los huecos de 9 letras, con muchos cruces: 0/20 en las tres, con cualquier vocabulario.
- Las plantillas de BANDAS (2026-12-12) parten el tablero en bandas de 1 fila (palabras horizontales largas de 9, o 4+4), y cada letra de la banda es además una palabra vertical de 1 letra (una abreviatura). Esas palabras de 1 letra no restringen a las largas: su letra la fija la palabra que las cruza. Se llenaban 20/20, pero Wilson las hizo borrar el 2026-12-12: ponían preguntas verticales en la columna 1 (sus celdas (2,0), (4,0)... eran letras de palabras verticales de 1 letra) y saturaban el tablero con ~45 respuestas de 1 letra por partida, cuando deben ser pocas y tiene que haber más respuestas largas para darle dificultad. También cerraban el medio con filas enteras de solo preguntas (un techo en el medio).
- Las plantillas nuevas (`Clásica`, `Rincón`, `Esquina`, 2026-12-12) siguen sus reglas corregidas: fila 0 solo verticales, columna 0 solo horizontales, 4-6 pistas interiores dispersas, huecos en su mayoría de 5-9 letras, máximo 4 huecos de 1 letra y máximo 3 de 2 por tablero, ningún hueco de 3 ni de 4. Pero con el vocabulario de Gen 1 NO se llenan: 0/20 las tres. La causa es estructural, no de intentos: cada palabra larga cruza 6-9 palabras largas y con ~50 palabras por longitud el tablero queda sobre-restringido (ninguna palabra de 9 letras empieza con U). Hasta la plantilla EXACTA de la captura del original (7x9) da 0/10 con este vocabulario: el original lo logra porque su diccionario tiene miles de palabras cortas (de 3-4 letras), y acá solo hay 2 de 3 y 10 de 4.
- Las letras Q, U, X, Y no tienen ninguna entrada en Gen 1 que empiece por ellas: las palabras largas que las contienen se descartan al generar. Con Gen 1-9 las 26 letras tienen abreviaturas. Las palabras se eligen entre las más baratas en "escasez" (I, J, Z, W, O tienen pocas abreviaturas).

## Resultado medido (`scripts/test-generator.ts`, Gen 1-9) — [OBSOLETO tras el refactor de Wilson, 2026-12-12: las plantillas se eliminaron; el resultado actual está en "Estado actual" arriba y en el README]

- **Fácil A (7x7, 12 huecos): 0/20 (0%)**, 38 nodos por intento.
- **Fácil B (7x7, 13 huecos): 0/20 (0%)**, 30 nodos por intento.
- **Clásica (10x10, 23 huecos): 0/20 (0%)**, 103 nodos por intento.
- **Rincón (10x10, 22 huecos): 0/20 (0%)**, 199 nodos por intento.
- **Esquina (10x10, 22 huecos): 0/20 (0%)**, 76 nodos por intento.
- **Difícil 12x12: sin plantillas** (no existe ninguna válida bajo estas reglas). [SUPERSEDED 2026-12-12: ver la sección final "Correcciones tras probar el Fácil 7x7": la dificultad ya no es el tamaño y solo hay plantillas 7x7 sin separadoras.]
- En 50 partidas por dificultad el generador cae al respaldo por cruces: 150/150 válidas, 0 errores, 0/150 con plantilla. Fácil 7x7: fill mediano 0,59, mediana 5 palabras. Medio 10x10: fill 0,56, mediana 8 palabras. Difícil 12x12: fill 0,53, mediana 11 palabras. 0 palabras de 1 letra en las tres. [SUPERSEDIDO 2026-12-12: con las cortadas y las plantillas sin separadoras, las 150 partidas son con plantilla y terminan en 7x7 con fill 1,00; ver la sección final.]
- Separadoras: 0 en las plantillas nuevas (salvo el logo): cada `#` es la pista de al menos una palabra.

## Dificultad por tamaño de tablero (2026-12-12, a pedido de Wilson) — SUPERSEDED 2026-12-12

La dificultad YA NO es el tamaño del tablero: es lo ambiguas que son las pistas (ver la sección final "Correcciones tras probar el Fácil 7x7"). Lo que sigue en esta sección es historia de cómo era antes.

Fácil = 7x7 (2 plantillas), Medio = 10x10 (3 plantillas), Difícil = 12x12 (sin plantillas). Todas con las mismas reglas: huecos de 5-9, sin huecos de 3 ni 4, máx 4 de 1 y 3 de 2, fila 0 solo verticales, columna 0 solo horizontales, (0,0) logo, pistas interiores pocas y dispersas, tablero lleno al 100% (en plantilla). El selector está en la pantalla de inicio y en ajustes (`src/components/DifficultySelector.tsx`); la dificultad se guarda en el estado del juego y la partida guardada la recuerda (clave de guardado v5 -> v6). El test reporta por tamaño.

Para el 12x12 se buscaron plantillas por muestreo aleatorio (0/500 válidas), CSP (sin resultado en 100 s) y annealing (simulated annealing sobre costo de huecos inválidos): los únicos patrones "válidos" que salen son tableros degenerados con ~58 casillas separadoras azules sin pista (el 40% del tablero), así que NO se usaron. El difícil usa solo el generador por cruces a 12x12, que sí llena (fill mediano 0,53 en 50 partidas, 11 palabras de mediana).

## Puntos a decidir (para Wilson) — [HISTORIA: era de plantillas, 2026-12-12. Las decisiones aquí se resolvieron después: Gen 2-9 hecho, y el refactor de Wilson eliminó las plantillas]

- **Vocabulario o reglas**: Gen 2-9 ya está hecho (1.025 Pokémon y 938 ataques) y las plantillas SIGUEN sin llenarse: el cuello de botella es la densidad de cruces, no el tamaño del vocabulario. Los recortes y comodines (2026-12-12) tampoco las llenaron: 0/20 en las 5 plantillas, y el hueco que mata es siempre el primer vertical de la izquierda. Para que las plantillas se llenen hay que ampliar el vocabulario no-Pokémon (ciudades, líderes y objetos de Gen 2-9, hoy solo Gen 1) o aceptar más huecos de 1 letra, como tiene el original (4 en su tablero 7x9).
- Las palabras de 1 letra se marcan completas pero NO dan bonus (decidido al corregir el puntaje: si dieran, cada letra correcta valdría +2).
- La casilla (0,0) es una Poké Ball dibujada con CSS; Wilson sube después ahí una torre/imagen.
- Rendimiento (2026-12-12): con el pool 5 veces más grande, `tryBuild` se volvió 10-50 veces más lento porque recorría y barajaba el pool completo en cada intento. Se acotó a un subconjunto aleatorio de 150 candidatas por intento (`src/lib/crossword.ts`): el test completo (100 intentos de plantilla + 150 partidas) tarda 2m41s y una partida nueva en la UI sigue siendo rápida. Con recortes (2026-12-12) el espacio de búsqueda de `fillTemplate` creció y cada intento de plantilla tarda 0,5-2,5 s: se pre-ordenan los candidatos una sola vez por intento y se acota el conteo del MRV, el test completo tarda ~10 min, y `generatePuzzle` prueba cada plantilla una sola vez (antes dos) para que "Nueva partida" no tarde ~10 s.

## Prueba de huecos variados 3-8 (2026-12-12, a pedido de Wilson) — [HISTORIA: era de plantillas]

Wilson aclaró que se puede jugar con todas las longitudes (3, 4, 5, 6, 7, 8 y 9) y que una palabra de 9 letras como CHARIZARD llena 9 casillas y la décima es la pista. Se probaron 7 plantillas nuevas con huecos variados (V1, V2, V3, P-A, P-B, P-C, D1) con el solver por backtracking: todas dieron 0% de llenado en 4-16 nodos.

La causa medida: los huecos de **3 letras son el veneno**. En todo Gen 1 solo hay 3 palabras de 3 letras (MEW, MUK, PSA) y en las 9 generaciones solo 2 nombres de Pokémon de 3 letras (MEW, MUK). Cualquier plantilla densa con un hueco de 3 letras casi siempre muere ahí. Los huecos de 4 letras también son escasos: 10 en Gen 1, 12 en las 9 generaciones.

Lo que Gen 2-9 SÍ multiplica son las palabras largas: de 5 letras 10 -> 50, de 6: 30 -> 160, de 7: 41 -> 258, de 8: 28 -> 232, de 9: 22 -> 177. Se esperaba que la combinación plantillas de 5-9 + vocabulario Gen 2-9 llenara. **No llenó (medido 2026-12-12): 0/20 en las 5 plantillas nuevas, y hasta el patrón sin pistas interiores falla por búsqueda exhaustiva.** El cuello de botella es la densidad de cruces, no el tamaño del vocabulario por longitud: ver la sección "Dificultad por tamaño de tablero" y el resultado medido arriba.

## Palabra recortada y pista con patrón (2026-12-12, idea de Wilson) — [OBSOLETO tras el refactor de Wilson, 2026-12-12: recortes, comodines y cortadas se eliminaron; todas las palabras son completas. Se conserva como historia de la investigación]

Wilson propuso "hacer trampa" en vez de decir "no se puede": cuando un hueco no se llena con nombres completos, acortar el nombre. Ejemplos suyos: Eevee con el patrón `E___E`, Charizard recortado a `CHARIZAR_` con el dibujo de Charizard, así el jugador se confunde si la última letra es Y o X. Y no solo esas casillas: hay que jugar con todo (completas, abreviaturas, recortes, todo mezclado).

Mecánica implementada en `src/lib/crossword.ts` (`fillTemplate`):
- **Recorte por prefijo**: un hueco de largo L acepta una palabra de largo L+1 con sus primeras L letras (CHARIZARD -> CHARIZAR). La letra que falta queda fuera del tablero.
- **Comodín**: un hueco de largo L acepta una palabra de largo L cuya última letra es una casilla comodín `_` (CHARIZAR_): esa letra la fija la palabra que la cruza y el jugador la deduce por el cruce. Dos comodines nunca comparten la misma casilla.
- **Orden**: el solver prueba primero palabras completas y después recortes; hay un tope de recortes por tablero (un tercio de los huecos largos) para que no salga todo el tablero de recortes.
- **Puntos**: una palabra recortada se completa con sus letras fijas; el bonus es la cantidad de letras fijas (la casilla comodín no da puntos por sí misma, solo cuenta cuando se valida la palabra que la cruza). Sin bonus para palabras de 1 letra, como ya estaba.
- **Pista con patrón (corrección de Wilson)**: la pista NUNCA muestra el nombre completo en texto, eso sería regalar la pregunta. Solo el sprite + un patrón con la mayoría de las letras ocultas y 1-2 reveladas: palabra completa corta (<= 6 letras) -> primera y última (EEVEE -> `E___E`); palabra completa larga -> solo la primera (CHARIZARD -> `C________`); recorte por prefijo -> las letras colocadas + `…` (`CHARIZAR…`); comodín -> las letras fijas + `_` (`CHARIZAR_`). El patrón del recorte muestra letras que ya están en el tablero, así que no regala nada que el jugador no vea en la cuadrícula. `validatePuzzle` verifica que el patrón nunca sea el nombre completo. Clave de guardado v6 -> v7 (las partidas viejas no cargan, como en los cambios de versión anteriores).

Resultado medido (2026-12-12, `scripts/test-generator.ts`, 20 intentos por plantilla, 50 partidas por dificultad, 150/150 válidas, 0 errores): **las plantillas SIGUEN sin llenarse ni con recortes y comodines: 0/20 en las 5**. El hueco que las mata es siempre el primer vertical de la izquierda (en los 20 intentos de cada plantilla): Fácil A y B, vertical de 6 en (1,2); Clásica, vertical de 9 en (1,1); Rincón, vertical de 9 en (1,4); Esquina, vertical de 9 en (1,2). Sus letras son las primeras letras de las palabras horizontales que lo cruzan, y ninguna palabra del vocabulario (ni completa, ni recortada, ni comodín) encaja con esa combinación. El tope de recortes NO es la causa: con el tope levantado (12 recortes en Fácil A) sigue 0/10 con los mismos nodos. El generador cae al respaldo por cruces en las 3 dificultades (recortes 0,00 por partida ahí, porque el respaldo no usa recortes): Fácil fill mediano 0,60 con 5 palabras, Medio 0,56 con 8, Difícil 0,53 con 11. Regresión Starmie OK: ninguna pista ni patrón revela el nombre.

## Ataque al primer vertical de la izquierda (2026-12-12, aprobado por Wilson) — [HISTORIA: era de plantillas]

Wilson aprobó atacar el punto exacto que mata las plantillas: el primer vertical de la izquierda. Se probaron 14 diseños nuevos en Python con una réplica fiel del solver TS (MRV + completas + recortes + comodines + abreviaturas, tope 6+6 y tope de recortes real), validada contra el solver TS real: **los nodos y el hueco que mata coinciden exactamente** (D4 1.057, D6 860, D1 924, E1 1.283 nodos/intento, mismo hueco que mata). Los finalistas se verificaron además con `fillTemplate` real (0/5 en D4, D6, D1 y E1).

### Diseños probados (20 intentos c/u, tope 6+6 y tope de recortes real)

| Diseño | Reglas | Éxito | Nodos/intento | Profundidad máx. | Hueco que mata |
|---|---|---|---|---|---|
| D1 columna 1 corta (vertical de 6) | 3 separadoras en col 0 | 0/20 | 924 | 7/18 | vertical de 6 en (1,1) |
| D2 D1 + escalera derecha | 5 separadoras en col 0 | 0/20 | 734 | 7/20 | vertical de 6 en (1,1) |
| D3 barra en col 1 filas 1-2 (vertical arranca fila 3) | **VIOLA regla: pregunta vertical en col 1** | 0/20 | 1.192 | 10/18 | vertical de 9 en (1,2) |
| D3' barra en col 2 filas 1-2 | 1 separadora | 0/20 | 637 | 7/18 | vertical de 9 en (1,3) |
| D4 split col 2 en fila 3 (2+6) | OK | 0/20 | 1.057 | 9/19 | vertical de 9 en (1,1) |
| D6 D1 + escalera + split (3,2) | 5 separadoras en col 0 | 0/20 | 860 | 7/19 | vertical de 6 en (1,1) |
| D7 fila 3 triple pista (2,3,4) + D1 | 3 separadoras en col 0 | 0/20 | 880 | 6/21 | vertical de 6 en (1,1) |
| D9 cocina-completa (barra + col 2 corta + split col 3 + escalera) | **VIOLA regla (barra en col 1)** | 0/20 | 1.348 | 7/20 | vertical de 7 en (1,2) |
| G1 Clásica + 2 celdas libres en el vertical (filas 2 y 8) | OK | 0/20 | 1.067 | 7/18 | vertical de 9 en (1,3) |
| G2 Clásica + 3 celdas libres (filas 2, 5, 8) | 5 huecos de 1 (máx 4) | 0/20 | 1.063 | 8/19 | vertical de 9 en (1,3) |
| E1 Fácil col 1 corta (vertical de 5) | 1 separadora | 0/20 | 1.283 | 8/12 | vertical de 6 en (1,2) |
| E2 E1 + doble split col 6 | 1 separadora | 0/20 | 1.084 | 7/12 | vertical de 6 en (1,2) |
| F1 Difícil col 1 corta (vertical de 8) | 3 separadoras | 0/20 | 757 | 6/22 | vertical de 8 en (1,1) |
| F2 Difícil quiebres centrales (3,6),(6,3),(6,9) | OK | 0/20 | 799 | 5/28 | vertical de 11 en (1,1) |

### Hallazgos

- **Efecto "whack-a-mole" (pegarle al topo)**: acortar el primer vertical NO lo arregla, solo mueve el asesino a la siguiente columna. D1/D2/D6/D7 acortan el vertical de la columna 1 de 9 a 6 y el asesino pasa a ser ese mismo vertical de 6. D3 (barra) lo baja a 7 en la columna 1 y el asesino pasa a la columna 2 (9 letras). G1 libera 2 celdas del vertical con abreviaturas de 1 letra y la columna 1 deja de ser el problema, pero el asesino pasa a la columna 3. Cada arreglo local mueve el problema a la derecha; para arreglar TODAS las columnas harían falta celdas libres en cada una, o sea el diseño de bandas que Wilson ya rechazó.
- **El que más se acercó**: D3 (barra en col 1, 10/18 huecos llenos antes de morir) y E1 (8/12, el 67% del tablero), pero D3 viola la regla de Wilson (pregunta vertical en la columna 1) y E1 igual muere en el vertical de 6 de la columna 2. Entre los que respetan las reglas, el mejor es D4 (9/19 huecos, vertical de 9 en (1,1)).
- **Orden del solver (vertical primero)**: no ayuda. Con el vertical primero, las 5 plantillas viejas siguen 0/20 (solo cambia el hueco que mata y suben los nodos). Si la geometría es insatisfacible, el orden no la salva.
- **Recorte de 2 letras (palabra L+2 recortada a L)**: tampoco ayuda (Clásica, D6 y D9 siguen 0/20). Y sería estirar la regla de Wilson (él dijo que queda fuera UNA letra).
- **Sin tope de recortes**: tampoco (D4, D6, D1 y E1 siguen 0/20). El tope no es la causa.
- **Por qué muere el primer vertical (medido)**: en el rectángulo 6x5 de Fácil A, cada columna del vertical necesita una palabra cuyas letras sean letras que los horizontales tienen en esa posición. En la columna 1 (segunda letra de los horizontales de 5) solo hay 15 letras distintas posibles, y solo 38 de las 216 palabras de 6 letras son compatibles. En el 9x9 cada columna por separado tiene 201-285 verticales compatibles de 285, así que el problema no es una columna sola: es la restricción CONJUNTA de las 9 columnas a la vez (un cuadrado de palabras 9x9).
- **Prueba de insatisfacibilidad (Fácil A)**: búsqueda exhaustiva SIN tope de candidatos ni de recortes: **no existe ningún llenado, el árbol se agota en 27.946 nodos (3,8 s), profundidad máxima 8/11 huecos**. No es el tope 6+6 del solver: sin tope tampoco se llena. Clásica (10x10) exhaustiva: 1.258.600 nodos en 900 s sin encontrar llenado y sin agotar el árbol (tiempo agotado, no es prueba, pero el solver con tope agota su árbol en 1.038 nodos).
- **Por qué la geometría no deja romper el rectángulo**: con 100% de llenado, sin huecos de 3-4 y con tope de 4 de 1 letra y 3 de 2, una columna de 10x10 solo se puede partir en las filas 2, 3, 7 u 8 (una sola pista: 1+7, 2+6, 6+2, 7+1) o en 2 y 8 (1+5+1), y cada pista interior necesita compañeras en su fila para no crear huecos de 3-4, lo que quema el presupuesto de huecos de 1-2 letras. Como mucho se rompen 2-3 columnas; siempre quedan 4 o más columnas completas de 9 letras cruzando 9 horizontales de 9: un cuadrado de palabras 9x9 que el vocabulario no puede llenar.
- **Conflictos de reglas encontrados**: acortar la columna 1 desde abajo (D1, D2, D6, D7, E1, E2, F1) deja 1-5 celdas separadoras azules sin pista en la columna 0 (la columna de preguntas deja de ser toda preguntas); es el mismo defecto que ya tienen Fácil A/B. La barra en la columna 1 (D3, D9) crea una pregunta vertical en la columna 1, contra la regla de Wilson. Ninguna de las dos cosas es error de `validatePuzzle`, pero van contra lo que Wilson pidió.

### Conclusión (2026-12-12)

Ninguna de las 14 plantillas nuevas se llena. No se implementó ninguna en `src/lib/crossword.ts` (las 5 viejas se mantienen: no estorban, el generador las prueba y cae al respaldo). El tablero que juega hoy es el del generador por cruces (Fácil 0,60/5 palabras, Medio 0,56/8, Difícil 0,53/11, 150/150 válidas). Para que una plantilla densa se llene hace falta una decisión de Wilson: ampliar el vocabulario no-Pokémon (ciudades, líderes y objetos de Gen 2-9), aceptar más huecos de 1 letra como el original, o relajar alguna regla de las plantillas (por ejemplo, permitir la barra con pregunta vertical en la columna 1, que es el diseño que más se acercó: D3, 10/18 huecos).

## Palabra cortada (2026-12-12, corrección de Wilson a la "trampa") — [HISTORIA: las cortadas se eliminaron en el refactor de Wilson, 2026-12-12]

La mecánica anterior (recorte por prefijo + comodín) no cambiaba nada en el tablero: la pista mostraba el patrón pero el hueco seguía pidiendo el nombre completo (ej. Nidorino con patrón N______O seguía necesitando 8 letras). Wilson lo corrigió: la cortada se usa SOLO si se necesita, cuando el crucigrama se atasca en un hueco. Ejemplo suyo: quedan 3 casillas y en el medio está la letra M de un cruce, y ningún Pokémon tiene la M en el medio en esa posición; ahí se busca un Pokémon que tenga esa letra en su vocabulario (CHARMELEON) y se pone en la pista CHA___LEON (con el dibujo), mientras en el tablero van solo las 3 letras del trozo: RME (con la M fijada por el cruce).

Regla general: cualquier palabra puede llenar un hueco con un TROZO CONTIGUO de sus letras (un substring, que puede empezar en cualquier posición), y el resto de la palabra se revela en la pista (prefijo + sufijo alrededor del trozo) con el dibujo. Así se pueden usar absolutamente todos los Pokémon, ítems y gimnasios, porque cualquier palabra se adapta a cualquier hueco. Cuando la palabra completa encaja, va completa (con su dibujo, el jugador pone todo el nombre). La cortada es solo cuando hace falta para que encaje o para saber dónde va.

Mecánica implementada en `src/lib/crossword.ts` (`fillTemplate`, `cortadaPattern`):
- **Candidatos**: para un hueco de largo L, primero palabras completas de largo L; si no hay ninguna que encaje, trozos contiguos de largo L de palabras más largas (hasta L+8). Las letras del trozo deben coincidir con los cruces del tablero, como cualquier palabra. Las letras reveladas en la pista (prefijo/sufijo) NO interactúan con el tablero.
- **Pista**: muestra el dibujo (si es Pokémon) y el patrón con el trozo en blanco (CHA___LEON, E___E). Nunca revela las letras del trozo. Si el trozo está en un extremo se revela solo el otro lado (`___ACHU`, `PIKA___`).
- **Puntos**: la palabra cortada se completa con sus letras del tablero; el bonus es la cantidad de letras del tablero (como en los recortes). Sin bonus para palabras de 1 letra. Clave de guardado v7 -> v8.
- **Unicidad**: no se repite la misma palabra fuente dos veces en un tablero (por `sourceId`, como ya se hacía con las abreviaturas); dos trozos distintos de la misma palabra tampoco se pueden usar a la vez.
- **Tope**: el tope de recortes (un tercio de los huecos largos) vale solo para recortes por prefijo y comodines. Las cortadas NO lo tienen: medido, los llenados que existen las necesitan en 2/3 o más de los huecos (Fácil B se llena con 6-8 cortadas de 12 huecos largos; con el tope de un tercio no se llena ninguna plantilla). El orden igual las pone últimas: completas primero, recortes/comodines después, cortadas solo cuando el hueco se queda sin candidatos.
- **Rendimiento**: con cortadas el árbol de búsqueda es mucho más grande; cada intento de plantilla pasó de 0,5-2,5 s a 2-13 s. Se mitigó con un índice por (posición, letra) en las listas de candidatos (completas/recortes y cortadas): un hueco con letras fijadas por los cruces solo escanea el balde de su letra fijada más rara, que contiene todos los candidatos que pueden encajar ahí. Las listas de cortadas se acotan a las 4.000 más baratas por largo.
- **Aclaración de Wilson (2026-12-12)**: todas las preguntas verticales están en la columna 1 (fila 0 con pistas verticales, flecha hacia abajo) y todas las horizontales en la fila 1 (columna 0 con pistas horizontales, flecha hacia la derecha), (0,0) el logo. Verificado: las 5 plantillas tienen fila 0 y columna 0 todas `#`, y `validatePuzzle` ya lo exigía (fila 0 solo verticales, columna 0 solo horizontales, (0,0) logo). La mecánica de trozos no toca las pistas: solo cambia qué letras van en un hueco, así que la respeta por construcción.
- **Bug encontrado y corregido al primer llenado**: el patrón de una palabra de 2 letras (abreviatura) revelaba el nombre completo (`CA` -> patrón `CA`, sin letra del medio que tapar) y `validatePuzzle` lo marcaba como error. Nunca se había visto porque ningún tablero de plantilla se llenaba y los de respaldo no tienen palabras de 2 letras. Ahora `cluePattern` devuelve solo la primera letra + `_` para largo 2 (`C_`).

Resultado medido (2026-12-12, `scripts/test-generator.ts`, 20 intentos por plantilla, 50 partidas por dificultad, 150/150 válidas, 0 errores, regresión Starmie OK): **¡Fácil B se llena 20/20 (100%)!** Es la primera plantilla densa que se llena en la historia del proyecto: 13 palabras por partida, fill 1,00, 6,7 cortadas y 2,0 recortes por partida, 0 comodines, 0 pistas duplicadas, 1.328 nodos por intento. En partidas reales de Fácil (50/50): 50/50 con plantilla, fill mediano 1,00, 13 palabras, 6,52 cortadas y 2,14 recortes por partida. Las demás siguen sin llenarse: Fácil A 0/20 (hueco que mata: vertical de 6 en (1,2), 15.882 nodos), Clásica 0/20 (vertical de 9 en (1,1), 10.499 nodos), Rincón 0/20 (vertical de 9 en (1,4), 4.975 nodos), Esquina 0/20 (vertical de 9 en (1,2), 14.070 nodos). En Medio (50/50 válidas, 0/50 con plantilla) y Difícil (50/50 válidas, 0/50 con plantilla) el generador sigue cayendo al respaldo por cruces (Medio fill 0,56/8 palabras, Difícil 0,53/11, 0 cortadas ahí porque el respaldo no usa cortadas). La cortada movió la aguja de verdad en el tablero chico (7x7), pero el 10x10 sigue atascado en el primer vertical de 9: ahí el trozo tendría que ser un substring de 9 letras y la combinación de las 9 primeras letras de las horizontales no aparece en ningún nombre.

## Correcciones tras probar el Fácil 7x7 (2026-12-12, pedido de Wilson) — [HISTORIA: era de plantillas. Lo vigente está en "Estado actual" arriba y en el README]

Wilson probó el Fácil 7x7 (el que se llenaba 20/20 con cortadas) y pidió cinco correcciones. Todas se implementaron en esta fecha, salvo la quinta, que quedó como pendiente documentada.

### 1. Sin puntitos: cero separadoras

En la captura del Fácil se veían casillas azules con un punto "•" (ej. fila 0 columna 1, columna 0 fila 1, última casilla de la columna 0): eran separadoras sin pista que desperdiciaban espacio, y una palabra de la segunda fila existía en el tablero pero no tenía pregunta porque su casilla era un punto. Regla nueva: **cada celda es pista o letra, nada vacío**; TODAS las celdas de la fila 0 y de la columna 0 son pistas reales, y TODA palabra tiene su pista. `validatePuzzle` ahora rechaza cualquier tablero de plantilla con separadoras (deben ser 0) y `scripts/test-validate.ts` (escenario 10) lo verifica llenando la plantilla y chequeando fila 0 y columna 0 celda por celda.

Para que cada (0,c) y cada (r,0) sea una pista de verdad, la fila 1 y la columna 1 son todas letras. Las plantillas viejas (Clásica, Rincón, Esquina en 10x10 y las Fácil A/B anteriores en 7x7) tenían separadoras y se **borraron** de `src/lib/crossword.ts`. Las nuevas, en 7x7:

| Plantilla | Filas | Huecos | Llena |
|---|---|---|---|
| Fácil A | `####### / #...... / #.....# / #...... / #.....# / #...... / #.#.#..` | 16: 4x1, 2x2, 4x5, 6x6 | 20/20 (2.877 nodos/intento) |
| Fácil B | `####### / #...... / #.....# / #...... / #.....# / #...... / #.#..#.` | 16: 4x1, 2x2, 4x5, 6x6 | 20/20 (1.346 nodos/intento) |
| Fácil C | `####### / #...... / #...... / #.....# / #...... / #.....# / #..#.#.` | 16: 4x1, 2x2, 4x5, 6x6 | 20/20 (2.076 nodos/intento) |

Pistas interiores en la columna 6 y la fila 6 (abajo/derecha), nunca una fila entera de pistas en el medio. Las tres con 0 separadoras, fill 1,00, 16 palabras, 5,6-7,0 cortadas y 0,8-1,5 recortes por partida.

**Búsqueda de plantillas 8x8 y 9x9 sin separadoras (2026-12-12, dos enumeradores)**: se enumeraron todos los diseños estructuralmente válidos con hasta 5 pistas interiores (fila 0/col 0 todas `#`, fila 1/col 1 todas letras, sin huecos de 3-4, máx 4 de 1 y 3 de 2, cada `#` con pista, sin fila/columna interior entera de pistas), ordenados por menos huecos largos, y se probaron con el solver real (`fillTemplate`, 20.000 nodos por intento): en **8x8 hay 210 diseños y los 24 con menos huecos largos dan 0/24**; en **9x9 hay 24 diseños y dan 0/24**. El hueco que mata es siempre el vertical de la columna 1 (de largo 7 en 8x8, 8 en 9x9): como la fila 1 y la columna 1 son todas letras, la columna 1 siempre es un hueco de largo size-1, y sus letras son las primeras letras de las horizontales que lo cruzan. No es una prueba de insatisfacibilidad (varios intentos llegan al presupuesto de 20.000 nodos sin agotar el árbol), pero no se llena en un tiempo jugable. El mínimo de huecos largos alcanzable en 8x8 es 7 huecos de 7. Conclusión: **no hay plantillas sin separadoras en 8x8+ bajo las reglas actuales**.

### 2. Revelar lo mínimo en la pista

> Nota (refactor de Wilson, 2026-12-12): la tabla de
> `DIFFICULTY_REVEAL` sigue vigente. Los puntos de cortada y
> recorte/comodín quedaron obsoletos con el refactor (ya no
> existen); lo vigente es: palabra completa corta primera+última
> en Fácil, primera en Medio, nada en Difícil con sprite; palabra
> larga, primera sola en Fácil, nada en Difícil con sprite;
> Pokémon y micro tienen patrón vacío (solo la imagen o el texto).

Wilson: la pista mostraba "letra, letra, guión, guión, guión, letra" (ej. GYA___) y eso regala la pregunta; lo ideal es solo la imagen (el dibujo del Pokémon) y si hace falta, 1 letra como mucho (la primera o la última). Regla nueva (`DIFFICULTY_REVEAL` en `src/lib/words.ts`, `cluePattern`/`cortadaPattern` con `maxReveal` en `src/lib/crossword.ts`):

| Dificultad | Sprite | Texto |
|---|---|---|
| Fácil | hasta 2 letras | hasta 2 letras |
| Medio | 1 letra | 1 letra |
| Difícil | 0 letras (solo la imagen) | 1 letra (para que no sea imposible) |

- Palabra completa corta: Fácil primera+última (`E___E`), Medio primera (`E____`), Difícil con sprite nada (`_____`). Palabra larga: primera sola en Fácil (`C________`), nada en Difícil con sprite.
- Cortada: el patrón revela como mucho `maxReveal` letras del prefijo+sufijo, de afuera hacia adentro (primera, última, segunda, penúltima...): `CHA___LEON` sin límite, `C________N` (Fácil, 2), `C_________` (Medio, 1), `__________` (Difícil, 0). El trozo nunca se revela.
- Recorte/comodín: muestran solo letras que ya están en el tablero (`CHARIZAR…`, `CHARIZAR_`), así que no regalan nada.
- `validatePuzzle` ya no exige el patrón exacto de revelado completo en las cortadas: acepta cualquier revelado parcial válido (cada posición del trozo es `_` y cada posición de fuera es `_` o su letra). `scripts/test-validate.ts` (escenario 11) fija los valores exactos y `scripts/test-generator.ts` verifica en cada partida que ningún patrón revele más de lo permitido por su dificultad y tipo de pista.

Medido en 50 partidas por dificultad (800 patrones por dificultad): Fácil revela 0 letras en 267, 1 en 112 y 2 en 421 (máximo 2); Medio 0 en 284 y 1 en 516 (máximo 1); Difícil 0 en 420 y 1 en 380 (máximo 1, son pistas de texto; con sprite es 0).

### 3. Tablero adaptable, no tamaños fijos

Wilson: no regirse por 7x7 / 10x10 / 12x12; la plantilla debe adaptarse a lo que se está haciendo y, cuando falten casillas para que quepa una palabra entera, se agrega otra columna o fila. Implementado en `generatePuzzle` (`src/lib/crossword.ts`): prueba las plantillas en orden DESCENDENTE por área (la más grande primero, corrección 2026-12-12: el 7x7 es el piso, no el objetivo) y usa la primera que se llene y valide; si ninguna se llena en ningún tamaño, cae al generador por cruces a 10x10 (150 intentos, como antes). `DIFFICULTY_SIZE` se borró; el selector de dificultad ya no define el tamaño (ver punto 4). **Resultado honesto (2026-12-12)**: en la práctica todas las partidas terminan en 7x7 porque ningún tablero más grande se llena bajo las reglas actuales (ver la sección final "Corrección de dirección: palabras largas, tablero más grande").

**Resultado honesto**: en la práctica todas las partidas terminan en 7x7 porque las tres plantillas 7x7 llenan siempre. Medido en 150 partidas (50 por dificultad): **150/150 válidas, 0 errores, 150/150 con plantilla, 0 caídas al respaldo, 150/150 terminan en 7x7**, fill mediano 1,00 en las tres, 16 palabras por partida, 0 separadoras. El crecimiento a 8x8+ está implementado pero **no se ejercita**: si algún día una plantilla 7x7 dejara de llenar, el generador subiría de tamaño buscando otra y, de no haber ninguna (hoy no hay plantillas 8x8+), caería al respaldo por cruces.

### 4. Dificultad por pistas ambiguas, no por tamaño

> Nota (refactor de Wilson, 2026-12-12): la dificultad ahora es
> también la GENERACIÓN (Fácil Gen 1, Medio Gen 1-3, Difícil
> Gen 1-9), y el Pokémon en Fácil es SIEMPRE sprite (la variante
> "texto de tipo cuando `index % 3 === 2`" se eliminó). El ataque
> en Fácil es tipo + potencia, en Medio tipo sin potencia, en
> Difícil solo el tipo abreviado (`ATQ.`). Lo vigente está en
> "Estado actual" arriba y en el README.

Wilson: la dificultad ahora es que las pistas sean menos, más ambiguas, pero no imposibles. Ejemplo suyo: "¿cómo se llama el pueblo en el que iniciás?" (Pueblo Paleta, según se trabaje con el anime o con el juego). Implementado en `makeClueFor(entry, index, difficulty)` (`src/lib/words.ts`) y en el patrón (punto 2):

- **Fácil (pistas claras)**: Pokémon: sprite, o texto de tipo cuando `index % 3 === 2` (como antes). Ataque: tipo + potencia (`ATAQUE / TIPO NORMAL / POT 40`). Patrón hasta 2 letras.
- **Medio (pistas ambiguas)**: Pokémon: **solo el sprite**, nunca el texto de tipo. Ataque: tipo sin potencia. Patrón 1 letra como mucho.
- **Difícil (casi solo la imagen)**: Pokémon: solo el sprite y patrón sin letras. Ataque: solo el tipo. Patrón 0 con sprite, 1 con texto.
- Ciudades, líderes, objetos y tipos: su texto descriptivo es el mismo en las tres dificultades (ej. Pueblo Paleta: "Pueblo donde vive Ash, en Kanto"; Brock: "Líder de gimnasio de tipo roca"; Poké Ball: "Bola para atrapar Pokémon") y la ambigüedad ahí la da solo el patrón. **Falta documentada: no hay variantes ambiguas escritas a mano para esas categorías** (una pista ambigua como la de Pueblo Paleta hay que escribirla a mano, no se puede generar del dato que hay hoy: el dato tiene la descripción directa, no la pregunta). Queda pendiente.

Consecuencia medida: las tres dificultades dan **el mismo tablero 7x7** (16 palabras, fill 1,00) y lo único que cambia es la pista y el patrón. Si Wilson quiere que Medio y Difícil se sientan distintos en el tablero (no solo en la pista), es una decisión pendiente: (a) aceptar el 7x7 en las tres (lo que pidió), (b) un catálogo pregenerado (ver punto 6), o (c) relajar una regla de plantilla.

### 5. Imágenes grandes (2 casillas) — HECHO en el refactor de Wilson (2026-12-12): los PhotoBlocks

Wilson: en los crucigramas que investigó, para mostrar un Pokémon grande usan dos casillas grandes (la imagen ocupa 2 casillas, ej. Rayquaza en dos filas) para que entre todo lo demás. **Se implementó en el refactor de Wilson (2026-12-12) como PhotoBlocks**: 4 bloques en las esquinas del tablero (3 protagonistas con el artwork oficial en HD + 1 decorativo con el emblema de Poké Cruci), de 2x2 o 3x3 casillas (`grid-row: span` / `grid-column: span` en `CrosswordBoard.tsx`). Lo que sigue en esta sección es la investigación previa (era de plantillas), que se conserva como historia.

- El render (`src/components/CrosswordBoard.tsx`) es una grilla CSS construida mapeando filas x columnas; una casilla que abarque 2 celdas necesitaría `grid-row: span 2` (o `grid-column: span 2`) y saltar la casilla cubierta en el mapeo.
- Conflicto con la regla de sin separadoras: la fila 1 debe ser toda letras, así que un span de 2 filas desde la fila 0 se come una casilla de letra; un span de 2 columnas en la fila 0 se come una pista. El lugar limpio sería una **pista interior que ocupe 2 casillas `#` contiguas** (una sola pista grande, p. ej. dos celdas verticales adyacentes en el interior), lo que requiere soporte en tres capas: la plantilla (dos `#` adyacentes que forman una sola pista), el solver (la pista grande cuenta como una, con su palabra) y el render (span + salto de la casilla cubierta). Diseño documentado, implementación pendiente de decisión.

### 6. Cómo lo resolvió el original (hallazgo REA, 2026-12-12)

Wilson pidió usar el repo de REA con el APK que mandó para ver cómo resolvieron ELLOS el problema de que no se llena el crucigrama. Respuesta honesta, del análisis estructural del APK (`~/workspace/reverse-lab/notes/crossword-puzzles.md`, sección 9, sin descompilar código ni extraer assets): **el original NO resuelve el problema de llenado con un algoritmo. Trae 270 niveles prearmados** en paquetes UnityFS (`assets/BuiltInData/Android/Levels/<idioma>/cmcs_level_<id>_<fecha>.bytes`, 20 por idioma) con rejilla `RLevel` / `Cell2`, más catálogos remotos desde `s3-ca-cmcs.easybrain.com`, y elige uno del catálogo con distribución secuencial o por rotación (`SequentialLevelDistribution`, `RotationLevelDistribution`). Cada palabra tiene una pista de un solo tipo (`ClueType`: `ClueVideo`, `ClueOdd`, `ClueConnection`) en un mapa palabra→pista. Los niveles los diseña (o genera fuera de línea) Easybrain; el dispositivo solo los carga y los juega. El oponente tampoco juega en vivo: sus jugadas están precalculadas y se reproducen.

Nuestra respuesta hasta ahora es otra: plantillas adaptables + generación en vivo (con cortadas, recortes y comodines). El **catálogo pregenerado es el camino obvio si se quiere variedad de tamaños sin relajar reglas**: generar tableros llenos fuera de línea con el solver (sin límite de tiempo ni de nodos) y embarcarlos como datos, con distribución secuencial o por rotación como el original. No está decidido ni implementado.

> Nota (refactor de Wilson, 2026-12-12): la respuesta actual ya
> no son las plantillas: es el generador Autodefinido (ver
> "Estado actual" arriba). El catálogo pregenerado sigue siendo
> una opción de variedad, no una necesidad.

### Resultado medido final (2026-12-12, actualizado con huecos de 3-4) — [OBSOLETO tras el refactor de Wilson, 2026-12-12: las plantillas se eliminaron; el resultado actual está en "Estado actual" arriba]

`scripts/test-generator.ts` (20 intentos por plantilla + 50 partidas por dificultad, 150 partidas):

- Plantillas: **Fácil A 20/20, Fácil B 20/20, Fácil C 20/20** (16 huecos cada una, 0 separadoras, fill 1,00); **8x8 A 20/20, 8x8 B 20/20, 8x8 C 19/20**; **9x7 A 20/20, 9x7 B 20/20**; **10x7 A 20/20, 10x7 B 20/20**; **9x9 A 20/20, 9x9 B 19/20, 9x9 C 19/20, 9x9 D 20/20**; **10x10 A 19/20** (31 huecos, 0 separadoras, fill 1,00). Las de 19/20 pierden un intento por un tablero inválido (la pista de un trozo de 4 letras revela el nombre, ver la sección final) o por el vertical que mata (8x8 C).
- Partidas: **150/150 válidas, 0 errores, 150/150 con plantilla, 0 al respaldo, 140/150 terminan en 10x10 y 10/150 en 9x9**, fill mediano 1,00, 31 palabras por partida (mediana), ~3,9 de 1 letra (máx 4), ~1,0 de 2, 21,6-22,2 cortadas y ~2,0 recortes por partida, 0,1-0,2 comodines, 0 separadoras. Patrones dentro del límite de su dificultad en las 150 partidas.
- `npm run build` pasa; `npx tsx scripts/test-validate.ts` pasa (TODO OK, con los escenarios 10, 11 y 12 nuevos: sin separadoras, patrón con revelado máximo, y hueco de 3 llenado por cortada).
- Regresión Starmie OK: ninguna pista ni patrón revela el nombre.
- Clave de guardado: sigue `poke-crossword:save:v8` (no cambió el formato de guardado; las partidas viejas cargan igual).

## Corrección de dirección: palabras largas, tablero más grande (2026-12-12, pedido de Wilson) — [HISTORIA: era de plantillas. Lo vigente está en "Estado actual" arriba: el refactor de Wilson eliminó las plantillas y el tablero es Autodefinido 11x11/12x12/13x13 con palabras 100% completas]

Wilson corrigió la dirección del trabajo: **NO copiemos lo del original en cuanto a palabras cortas.** El estudio REA mostró que el original usa palabras de **3,55 letras en promedio** y tableros de 7x9, y eso es pobre, paupérrimo: la mayoría son palabras de 4 letras. Nuestro juego es de Pokémon, con nombres largos (Charizard, Charmeleon, 7-10 letras), y si hay que hacer el crucigrama MÁS GRANDE para que entren palabras largas, se hace más grande. La idea del original (niveles pre-construidos offline) es buena, pero no su pobreza de letras. Ajuste pedido: el tablero adaptable debe crecer para que quepan palabras LARGAS (5-10 letras), no achicarse para palabras cortas; las plantillas que se embarquen deben tener palabras largas como protagonistas, con las cortadas solo como ayuda cuando hace falta; no reducir el tamaño principal a 7x9 por copiar al original. El resto de la tarea sigue igual (sin puntitos, revelar lo mínimo, dificultad por pistas ambiguas, imágenes grandes si entran).

### Lo que se ajustó en el código

- **`generatePuzzle` ahora prueba las plantillas en orden DESCENDENTE por área** (la más grande primero, hasta 3 por área, un intento cada una) y usa la primera que se llene y valide. El 7x7 es el piso, no el objetivo: si algún día aparece una plantilla grande que se llene, el generador la va a preferir automáticamente. Hoy no hay ninguna, así que el comportamiento no cambia (todas las partidas terminan en 7x7).
- **El solver ya soporta tableros RECTANGULARES.** Bug encontrado al probar rectángulos anchos: `slotsFromTemplate` usaba `rows.length` para las dos dimensiones y las columnas de más se ignoraban en silencio (un 12x7 se resolvía como 7x7, con los mismos 9.083 nodos que el 7x7 puro). Ahora `Puzzle` tiene `cols` (filas = `size`), `slotsFromTemplate` y `fillTemplate` usan filas y columnas, `validatePuzzle` también, `CrosswordBoard.tsx` ya iteraba por filas/columnas del bounds (no hubo que tocarlo), `App.tsx` muestra `size x cols` y `loadGame` pone `cols = size` para las partidas viejas (v8, cuadradas). Clave de guardado sigue v8.

### Lo que se midió: ningún tablero más grande que 7x7 se llena

**Cuadrados 8x8/9x9/10x10 con presupuesto GRANDE (catálogo offline, 120.000 nodos, ~50 s por intento):** los mejores diseños sin separadoras (menos huecos largos) dan 0/3 en cada tamaño, y los árboles se AGOTAN en 11.000-41.000 nodos: **no existe llenado, no es falta de tiempo ni de presupuesto.** 8x8: el vertical de 7 en (1,1) agota en ~17.000 nodos. 9x9: el hueco de 8 agota en 14.000-41.000. 10x10: el vertical de 9 en (1,1)/(1,4) agota en ~11.000-12.000. Esto mata también la idea del catálogo offline para tableros grandes bajo las reglas actuales: un tablero que no se llena con 120.000 nodos no se llena nunca, por más tiempo que se le dé fuera de línea.

**Rectángulos anchos 9-12x7 (con el solver ya rectangular, presupuesto de juego 20.000 nodos):** puros (bloque de letras completo, huecos de 6 y de 8-11) 0/3 en todos los anchos, árboles agotados en 5.000-12.000 nodos; variantes con roturas de borde (última columna 1+2+1, fila de abajo partida, estilo Fácil A/B/C) 0/3 en todos. El hueco que mata es siempre el primer vertical de 6 en (1,1): en 7x7 ese mismo vertical de 6 SÍ se llena, pero cruzado por horizontales de 8-11 ya no.

**Rectángulos 10x7 con roturas interiores (185 diseños válidos con hasta 5 # interiores, k<=5; k=6 no agrega ninguno):** los 8 con MÁS huecos largos (>= 7 letras, 6 por tablero) dan 0/8 (árboles agotados en 6.000-18.000 nodos) y los 8 con MENOS huecos largos (3 por tablero, los más rotos, más parecidos a las 7x7 que sí llenan) dan 0/8 (6 con árbol agotado en 13.000-16.000, 2 llegan al presupuesto). El hueco que mata es el primer vertical de 6, o el vertical de la columna 2, o un horizontal de 9.

**8x7 (el paso más chico más allá de 7x7, horizontales de 7 letras enteras como PIKACHU):** puro 0/3 (árbol agotado en 7.615 nodos, mata el vertical de 6 en (1,2) — el asesino se mueve una columna a la derecha) y variante con roturas 0/3 (llega al presupuesto, mata el vertical de 6 en (1,1)).

### Por qué pasa (la geometría, medida)

El bloque de letras tiene que ser un rectángulo de palabras válido en las dos direcciones. En 7x7 las plantillas que llenan NO tienen un bloque completo: las # interiores (última columna 1+2+1, fila de abajo) lo parten en piezas chicas y el bloque efectivo es de ~5x5. Al agrandar el tablero, el bloque crece y la restricción conjunta (cada horizontal tiene que cruzar cada vertical con palabras válidas) lo mata: el primer vertical de 6, cruzado por 6 horizontales de 5-6, se llena; cruzado por 6 horizontals de 7-11, no. Y partir el bloque por dentro cuesta huecos de 1-2 letras (tope: 4 de 1 y 3 de 2 por tablero): una columna de 6 solo se puede partir con DOS # (1+2+1), porque una sola # en el medio crea huecos de 3-4 (prohibidos). Con ese presupuesto solo se pueden partir ~2 columnas interiores, y el resto del bloque sigue entero. La columna 1 no se puede partir por abajo: una # en (última fila, 1) dejaría a la (última fila, 0) sin pista (separadora), porque la columna 0 es toda pistas y la (r,0) solo es pista del horizontal que empieza en (r,1).

### Por qué el original sí puede y nosotros no (todavía)

El original "resuelve" el llenado con dos cosas que nosotros rechazamos: palabras CORTAS (3,55 letras en promedio, mayoría de 4) y niveles prearmados (270 tableros diseñados/generados fuera de línea). Con palabras cortas, un bloque de letras es fácil de llenar; con nombres Pokémon de 7-10 letras, el mismo bloque es imposible bajo nuestras reglas. El catálogo offline no es la salida mientras no exista un diseño grande que se llene: el problema no es el tiempo de búsqueda, es que el diseño no tiene llenado.

### Decisión pendiente de Wilson (para tener tableros grandes con palabras de 7-10 letras enteras)

Una regla tiene que ceder. Opciones concretas, en orden de recomendación:

1. **Permitir huecos de 3-4 letras — HECHA 2026-12-12 (elegida por Wilson).** Ver la sección final "Huecos de 3-4 permitidos (opción (a))": el tablero creció hasta 10x10, 140/150 partidas terminan ahí.
2. **Permitir la barra en la columna 1** (pregunta vertical en la columna 1): el diseño D3 que más se acercó (10/18 huecos). Viola la regla de Wilson de "sin preguntas verticales en la columna 1".
3. **Aceptar el 7x7** con palabras de 5-6 letras y nombres largos por cortadas (lo que hay hoy). Las cortadas son hoy 6-7 por partida de 16 palabras (~40%), no solo "como ayuda cuando hace falta": el tablero 7x7 no admite nombres de 7-10 letras enteros (su hueco máximo es 6).
4. **Más huecos de 1 letra NO se propone**: es copiar la pobreza del original, justo lo que Wilson rechazó.

Wilson eligió la opción 1 el 2026-12-12 (permitir huecos de 3-4). Ver la sección final: el juego ya no está en 7x7, está en 10x10 con 31 palabras. Lo que queda pendiente para un 12x12 es la opción 2 (barra en la columna 1) o aceptar el 10x10 como techo. El código ya prefería tableros grandes en cuanto existiera uno que se llenara (orden descendente por área + solver rectangular) y ahora lo hace.

## Huecos de 3-4 permitidos (opción (a), 2026-12-12, elegida por Wilson) — [OBSOLETO tras el refactor de Wilson, 2026-12-12: las plantillas y las cortadas se eliminaron; se conserva como historia de la investigación]

### La regla que cedió

Se PERMITEN huecos de 3-4 letras. La idea: un hueco de 3-4 se llena con una cortada (un trozo de 3-4 letras de un nombre largo, ej. RME de CHARMELEON) o con una palabra corta completa, y una sola pista interior (`#`) puede partir el bloque de letras para que el tablero grande se llene. El código del solver YA lo soportaba (los huecos de 3-4 son `longSlots` y `candidatesFor` les da cortadas cuando se quedan sin completos/recortes); la prohibición estaba solo en el diseño de las plantillas y en los comentarios. `validatePuzzle` no prohibía los 3-4 (solo tope de 4 de 1 y 3 de 2, sin separadoras, fila 0 solo verticales, columna 0 solo horizontales). Lo que cambió en el código: 12 plantillas nuevas en `src/lib/crossword.ts` + comentarios + escenario 12 en `scripts/test-validate.ts` (hueco de 3 llenado por cortada, con tablero real de la 8x8 A: 3 letras + bonus 3 = 6 puntos).

### Diseño: la barra (y la cruz, y la escalera)

Se probaron los diseños primero en Python con una réplica fiel del solver TS (MRV, 6+6 candidatos por hueco, tope de recortes real, validada contra las 7x7: llenan 3/3 con nodos en el mismo rango que el solver real), con el vocabulario real (`src/data/words.json`, 3.946 entradas):

- **14 diseños a mano** (barras en col 4/5/6, escalera, centro 2x2, rectángulos): llenan **8x8 barra col 4 (2/2), 9x7 barra col 5 (2/2), 9x7 barra col 4 (3/3), 10x7 barra col 5 (2/2), 10x7 barra + extra (3/3)**. Los 9x9 y 10x10 con barra sola fallan: el primer vertical de 8-9 mata el tablero (árboles agotados en 4.500-10.000 nodos). La cruz (barra vertical + horizontal) es inválida con el cruce en `#` (la casilla del cruce no pregunta nada: separadora) y con hueco en el cruce crea 6 huecos de 1, más que el tope de 4. La doble barra escalonada agota en 1.300 nodos (no existe llenado).
- **Segunda tanda (cruz con hueco, doble barra, barra + extra)**: llena **9x9 barra col 5 + extra en (8,3) (3/3)** — la primera 9x9. La extra parte la última fila en 2+5 y la columna 3 en 7+1.
- **Búsqueda aleatoria (96 diseños: barra, cruz, escalera, doble barra, 1 intento cada uno, presupuesto 8.000 nodos)**: llenan 4 más, confirmados 5/5 con presupuesto 20.000: **9x9 barra col 4 + extras (3,7) y (8,5), 9x9 cruz parcial (barra col 5 + horizontal en fila 5 con #s en 2,3,5), 9x9 escalera (una pista interior por fila), y 10x10 cruz asimétrica (barra col 5 + horizontal en fila 5 con #s en 3,4,5,7,8)** — el PRIMER 10x10 que se llena, en 115 nodos. La fila 5 tiene 5 pistas de 9 celdas: no es "solo preguntas" (tiene 4 letras), así que no viola la regla del techo en el medio, pero es el precio del 10x10.

### Resultado medido (solver real, `scripts/test-generator.ts`, 20 intentos por plantilla)

- **7x7: Fácil A/B/C 20/20.** **8x8: A 20/20, B 20/20, C 19/20** (el intento que falla muere en el vertical de 7 en (1,2)). **9x7: A 20/20, B 20/20. 10x7: A 20/20, B 20/20. 9x9: A 20/20, B 19/20, C 19/20, D 20/20. 10x10 A: 19/20.** Las de 19/20 pierden un intento por un tablero inválido (fuga de la pista, ver abajo) salvo la 8x8 C.
- **Partidas (50 por dificultad): 150/150 válidas, 0 errores, 150/150 con plantilla, 140/150 en 10x10 y 10/150 en 9x9**, fill 1,00, 31 palabras por partida (mediana), ~3,9 de 1 letra (máx 4), ~1,0 de 2, 21,6-22,2 cortadas y ~2,0 recortes por partida, 0,1-0,2 comodines, 0 separadoras.
- **Nota honesta:** los tableros grandes se llenan porque ~70% de las palabras son cortadas. Medido en 10 partidas de 10x10 A: los huecos de 9 son 22% palabras completas, 70% cortadas y 8% recortes; los de 4 son 89% cortadas y 0% completos (solo hay 25 palabras completas de 4 letras en Gen 1-9). Los nombres largos son protagonistas en las PISTAS (sprite + patrón del nombre entero), mientras el tablero guarda sobre todo trozos de 4 letras. Sigue siendo muy distinto de la pobreza del original (media 3,55 letras con diccionario de palabras cortas): los trozos vienen de nombres de 7-17 letras y hay 6 huecos de 9 por tablero.

### Fuga de la pista en cortadas de 4 letras — [RESUELTO por el refactor de Wilson, 2026-12-12: ya no hay cortadas]

En 1 de cada 20 intentos, una plantilla grande generaba un tablero inválido porque el TEXTO de una pista contenía el trozo de 4 letras que iba en el tablero: `EBLO` (trozo de PUEBLO PALETA, pista "Pueblo donde vive Ash, en Kanto"), `MESE` (trozo de MESETA AÑIL, pista "Meseta de la Liga Pokémon") y `ACER` (trozo de ALA DE ACERO, pista "ATAQUE TIPO ACERO POT 70"). Era una interacción de la regla "la pista no revela la respuesta" con las cortadas de 4 letras: con huecos de 5-6 nunca se daba. El generador ya lo manejaba (`generatePuzzle` validaba y descartaba el tablero inválido), así que el jugador nunca lo veía (150/150 partidas reales válidas). Con el refactor el problema desaparece de raíz: **no hay cortadas**, todas las palabras son completas y `validatePuzzle` rechaza cualquier tablero cuya pista o patrón revele el nombre (`scripts/test-generator.ts` lo comprueba en 90 partidas, 0 fugas).

Lo que SÍ apareció con el refactor fue una fuga parecida en las palabras micro: 3 pistas contenían la sigla que era la respuesta — EX ("Carta\nPokémon EX"), GX ("Carta\nPokémon GX") y GO ("Pokémon\nGO") — y el test del generador la detectó (2026-12-12). Se corrigieron en `src/lib/words.ts`: "Carta\nPokémon de la era XY", "Carta\nPokémon de Alola" y "Pokémon\npara el móvil".

### Lo que queda (actualizado tras el refactor de Wilson, 2026-12-12)

- **Variedad de categorías en el tablero.** El Autodefinido solo coloca Pokémon y palabras micro: en 90 partidas (1.720 palabras) no entró ni un ataque, ni una ciudad, ni un líder, ni un objeto, ni un tipo, aunque el vocabulario los tiene (938 ataques, 11 ciudades, 8 líderes, 15 objetos, 15 tipos). Hay que tocar `buildAutodefinidoAttempt` (reservar huecos para extras o subir su peso en el puntaje) si el tablero tiene que mezclarlos.
- **Imágenes grandes (2 casillas): HECHO en el refactor** — los PhotoBlocks (3 protagonistas con artwork oficial HD + 1 decorativo con el emblema) ocupan 2x2 o 3x3 casillas en las esquinas (ver sección "Estado actual" arriba).
- **Variantes ambiguas a mano para ciudades/líderes/objetos/tipos**: sigue pendiente (su texto descriptivo es el mismo en las tres dificultades; la ambigüedad hoy la da solo el patrón).
- **Oponente que juegue de verdad, login e historial en la nube**: siguen pendientes.
- **12x12 sin plantillas**: ya no aplica — no hay plantillas; Difícil es 13x13 con el Autodefinido y llena 30/30.
