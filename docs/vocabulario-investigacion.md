# Investigación: ampliar el vocabulario para llenar la cuadrícula

Fecha: 2026-12-12. Pregunta de Wilson: ¿se puede usar no solo Pokémon, sino también ataques o nombres de personajes, para que entren todos en la cuadrícula?

## Reglas de Wilson (2026-12-12, textuales, no reinterpretadas)

1. Se acepta UNA sola letra como respuesta: un Pikachu en una sola casilla -> P. Una casilla sola y la pregunta es Mewtwo -> M.
2. Abreviaturas con iniciales: si la pista dice "Pueblo Paleta" y solo hay 2 casillas, la respuesta es PP. "Bici de Carrera" -> BC. MT (Máquina Técnica) y MO (Máquina Oculta) son abreviaturas de 2 letras.
3. Casilla de pregunta dividida en 2: siempre que la casilla de pregunta tenga por debajo otra casilla o por la derecha otra casilla, van 2 preguntas: una para el vertical y otra para el horizontal.
4. La pista del medio corta AMBAS, vertical y horizontal: no se puede colocar una letra encima de una pregunta.
5. TODO el tablero debe llenarse, nada vacío: toda la primera fila son preguntas, toda la primera columna son preguntas. La casilla 1:1 (esquina superior izquierda) es el LOGO o la cara en la que estamos (después Wilson sube ahí una torre/imagen; por ahora hay una Poké Ball dibujada con CSS).
   - **Corrección 2026-12-12 (captura Puzle 5)**: NO puede haber preguntas verticales en la columna 1: todas deben ser horizontales (▶). La fila 0 lleva solo verticales (▼). Las respuestas de 1 letra deben ser LIMITADAS y pocas (máximo 4 por tablero, máximo 3 de 2 letras): tienen que haber más respuestas LARGAS para darle dificultad. No se puede cerrar en el medio con un techo de solo preguntas (ninguna fila entera de pistas en el medio). Una palabra puede terminar en 9 letras y la 10 es una pregunta, sea vertical u horizontal según dónde termine.
6. Vocabulario: TODO de la primera generación, en español: nombres de Pokémon, ataques en español, MT/MO, líderes de gimnasio, nombres de ciudades en español, y objetos del juego.
   - **Ampliación 2026-12-12 (aprobada por Wilson)**: vocabulario de las 9 generaciones (1.025 Pokémon, 938 ataques). Ciudades, líderes, objetos y tipos siguen siendo solo Gen 1.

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
- Tamaño final: `words.json` = 1,4 MB (Gen 1 era 236 KB). El build lo embebe en el bundle JS (1,17 MB, 157 KB gzip): carga razonable, no hizo falta partirlo por generación.

## Por qué las plantillas anteriores fallaban y cómo se resolvió

- Las plantillas Rejilla A/B/C tenían TODOS los huecos de 9 letras, con muchos cruces: 0/20 en las tres, con cualquier vocabulario.
- Las plantillas de BANDAS (2026-12-12) parten el tablero en bandas de 1 fila (palabras horizontales largas de 9, o 4+4), y cada letra de la banda es además una palabra vertical de 1 letra (una abreviatura). Esas palabras de 1 letra no restringen a las largas: su letra la fija la palabra que las cruza. Se llenaban 20/20, pero Wilson las hizo borrar el 2026-12-12: ponían preguntas verticales en la columna 1 (sus celdas (2,0), (4,0)... eran letras de palabras verticales de 1 letra) y saturaban el tablero con ~45 respuestas de 1 letra por partida, cuando deben ser pocas y tiene que haber más respuestas largas para darle dificultad. También cerraban el medio con filas enteras de solo preguntas (un techo en el medio).
- Las plantillas nuevas (`Clásica`, `Rincón`, `Esquina`, 2026-12-12) siguen sus reglas corregidas: fila 0 solo verticales, columna 0 solo horizontales, 4-6 pistas interiores dispersas, huecos en su mayoría de 5-9 letras, máximo 4 huecos de 1 letra y máximo 3 de 2 por tablero, ningún hueco de 3 ni de 4. Pero con el vocabulario de Gen 1 NO se llenan: 0/20 las tres. La causa es estructural, no de intentos: cada palabra larga cruza 6-9 palabras largas y con ~50 palabras por longitud el tablero queda sobre-restringido (ninguna palabra de 9 letras empieza con U). Hasta la plantilla EXACTA de la captura del original (7x9) da 0/10 con este vocabulario: el original lo logra porque su diccionario tiene miles de palabras cortas (de 3-4 letras), y acá solo hay 2 de 3 y 10 de 4.
- Las letras Q, U, X, Y no tienen ninguna entrada en Gen 1 que empiece por ellas: las palabras largas que las contienen se descartan al generar. Con Gen 1-9 las 26 letras tienen abreviaturas. Las palabras se eligen entre las más baratas en "escasez" (I, J, Z, W, O tienen pocas abreviaturas).

## Resultado medido (`scripts/test-generator.ts`, Gen 1-9)

- **Fácil A (7x7, 12 huecos): 0/20 (0%)**, 38 nodos por intento.
- **Fácil B (7x7, 13 huecos): 0/20 (0%)**, 30 nodos por intento.
- **Clásica (10x10, 23 huecos): 0/20 (0%)**, 103 nodos por intento.
- **Rincón (10x10, 22 huecos): 0/20 (0%)**, 199 nodos por intento.
- **Esquina (10x10, 22 huecos): 0/20 (0%)**, 76 nodos por intento.
- **Difícil 12x12: sin plantillas** (no existe ninguna válida bajo estas reglas).
- En 50 partidas por dificultad el generador cae al respaldo por cruces: 150/150 válidas, 0 errores, 0/150 con plantilla. Fácil 7x7: fill mediano 0,59, mediana 5 palabras. Medio 10x10: fill 0,56, mediana 8 palabras. Difícil 12x12: fill 0,53, mediana 11 palabras. 0 palabras de 1 letra en las tres.
- Separadoras: 0 en las plantillas nuevas (salvo el logo): cada `#` es la pista de al menos una palabra.

## Dificultad por tamaño de tablero (2026-12-12, a pedido de Wilson)

Fácil = 7x7 (2 plantillas), Medio = 10x10 (3 plantillas), Difícil = 12x12 (sin plantillas). Todas con las mismas reglas: huecos de 5-9, sin huecos de 3 ni 4, máx 4 de 1 y 3 de 2, fila 0 solo verticales, columna 0 solo horizontales, (0,0) logo, pistas interiores pocas y dispersas, tablero lleno al 100% (en plantilla). El selector está en la pantalla de inicio y en ajustes (`src/components/DifficultySelector.tsx`); la dificultad se guarda en el estado del juego y la partida guardada la recuerda (clave de guardado v5 -> v6). El test reporta por tamaño.

Para el 12x12 se buscaron plantillas por muestreo aleatorio (0/500 válidas), CSP (sin resultado en 100 s) y annealing (simulated annealing sobre costo de huecos inválidos): los únicos patrones "válidos" que salen son tableros degenerados con ~58 casillas separadoras azules sin pista (el 40% del tablero), así que NO se usaron. El difícil usa solo el generador por cruces a 12x12, que sí llena (fill mediano 0,53 en 50 partidas, 11 palabras de mediana).

## Puntos a decidir (para Wilson)

- **Vocabulario o reglas**: Gen 2-9 ya está hecho (1.025 Pokémon y 938 ataques) y las plantillas SIGUEN sin llenarse: el cuello de botella es la densidad de cruces, no el tamaño del vocabulario. Los recortes y comodines (2026-12-12) tampoco las llenaron: 0/20 en las 5 plantillas, y el hueco que mata es siempre el primer vertical de la izquierda. Para que las plantillas se llenen hay que ampliar el vocabulario no-Pokémon (ciudades, líderes y objetos de Gen 2-9, hoy solo Gen 1) o aceptar más huecos de 1 letra, como tiene el original (4 en su tablero 7x9).
- Las palabras de 1 letra se marcan completas pero NO dan bonus (decidido al corregir el puntaje: si dieran, cada letra correcta valdría +2).
- La casilla (0,0) es una Poké Ball dibujada con CSS; Wilson sube después ahí una torre/imagen.
- Rendimiento (2026-12-12): con el pool 5 veces más grande, `tryBuild` se volvió 10-50 veces más lento porque recorría y barajaba el pool completo en cada intento. Se acotó a un subconjunto aleatorio de 150 candidatas por intento (`src/lib/crossword.ts`): el test completo (100 intentos de plantilla + 150 partidas) tarda 2m41s y una partida nueva en la UI sigue siendo rápida. Con recortes (2026-12-12) el espacio de búsqueda de `fillTemplate` creció y cada intento de plantilla tarda 0,5-2,5 s: se pre-ordenan los candidatos una sola vez por intento y se acota el conteo del MRV, el test completo tarda ~10 min, y `generatePuzzle` prueba cada plantilla una sola vez (antes dos) para que "Nueva partida" no tarde ~10 s.

## Prueba de huecos variados 3-8 (2026-12-12, a pedido de Wilson)

Wilson aclaró que se puede jugar con todas las longitudes (3, 4, 5, 6, 7, 8 y 9) y que una palabra de 9 letras como CHARIZARD llena 9 casillas y la décima es la pista. Se probaron 7 plantillas nuevas con huecos variados (V1, V2, V3, P-A, P-B, P-C, D1) con el solver por backtracking: todas dieron 0% de llenado en 4-16 nodos.

La causa medida: los huecos de **3 letras son el veneno**. En todo Gen 1 solo hay 3 palabras de 3 letras (MEW, MUK, PSA) y en las 9 generaciones solo 2 nombres de Pokémon de 3 letras (MEW, MUK). Cualquier plantilla densa con un hueco de 3 letras casi siempre muere ahí. Los huecos de 4 letras también son escasos: 10 en Gen 1, 12 en las 9 generaciones.

Lo que Gen 2-9 SÍ multiplica son las palabras largas: de 5 letras 10 -> 50, de 6: 30 -> 160, de 7: 41 -> 258, de 8: 28 -> 232, de 9: 22 -> 177. Se esperaba que la combinación plantillas de 5-9 + vocabulario Gen 2-9 llenara. **No llenó (medido 2026-12-12): 0/20 en las 5 plantillas nuevas, y hasta el patrón sin pistas interiores falla por búsqueda exhaustiva.** El cuello de botella es la densidad de cruces, no el tamaño del vocabulario por longitud: ver la sección "Dificultad por tamaño de tablero" y el resultado medido arriba.

## Palabra recortada y pista con patrón (2026-12-12, idea de Wilson)

Wilson propuso "hacer trampa" en vez de decir "no se puede": cuando un hueco no se llena con nombres completos, acortar el nombre. Ejemplos suyos: Eevee con el patrón `E___E`, Charizard recortado a `CHARIZAR_` con el dibujo de Charizard, así el jugador se confunde si la última letra es Y o X. Y no solo esas casillas: hay que jugar con todo (completas, abreviaturas, recortes, todo mezclado).

Mecánica implementada en `src/lib/crossword.ts` (`fillTemplate`):
- **Recorte por prefijo**: un hueco de largo L acepta una palabra de largo L+1 con sus primeras L letras (CHARIZARD -> CHARIZAR). La letra que falta queda fuera del tablero.
- **Comodín**: un hueco de largo L acepta una palabra de largo L cuya última letra es una casilla comodín `_` (CHARIZAR_): esa letra la fija la palabra que la cruza y el jugador la deduce por el cruce. Dos comodines nunca comparten la misma casilla.
- **Orden**: el solver prueba primero palabras completas y después recortes; hay un tope de recortes por tablero (un tercio de los huecos largos) para que no salga todo el tablero de recortes.
- **Puntos**: una palabra recortada se completa con sus letras fijas; el bonus es la cantidad de letras fijas (la casilla comodín no da puntos por sí misma, solo cuenta cuando se valida la palabra que la cruza). Sin bonus para palabras de 1 letra, como ya estaba.
- **Pista con patrón (corrección de Wilson)**: la pista NUNCA muestra el nombre completo en texto, eso sería regalar la pregunta. Solo el sprite + un patrón con la mayoría de las letras ocultas y 1-2 reveladas: palabra completa corta (<= 6 letras) -> primera y última (EEVEE -> `E___E`); palabra completa larga -> solo la primera (CHARIZARD -> `C________`); recorte por prefijo -> las letras colocadas + `…` (`CHARIZAR…`); comodín -> las letras fijas + `_` (`CHARIZAR_`). El patrón del recorte muestra letras que ya están en el tablero, así que no regala nada que el jugador no vea en la cuadrícula. `validatePuzzle` verifica que el patrón nunca sea el nombre completo. Clave de guardado v6 -> v7 (las partidas viejas no cargan, como en los cambios de versión anteriores).

Resultado medido (2026-12-12, `scripts/test-generator.ts`, 20 intentos por plantilla, 50 partidas por dificultad, 150/150 válidas, 0 errores): **las plantillas SIGUEN sin llenarse ni con recortes y comodines: 0/20 en las 5**. El hueco que las mata es siempre el primer vertical de la izquierda (en los 20 intentos de cada plantilla): Fácil A y B, vertical de 6 en (1,2); Clásica, vertical de 9 en (1,1); Rincón, vertical de 9 en (1,4); Esquina, vertical de 9 en (1,2). Sus letras son las primeras letras de las palabras horizontales que lo cruzan, y ninguna palabra del vocabulario (ni completa, ni recortada, ni comodín) encaja con esa combinación. El tope de recortes NO es la causa: con el tope levantado (12 recortes en Fácil A) sigue 0/10 con los mismos nodos. El generador cae al respaldo por cruces en las 3 dificultades (recortes 0,00 por partida ahí, porque el respaldo no usa recortes): Fácil fill mediano 0,60 con 5 palabras, Medio 0,56 con 8, Difícil 0,53 con 11. Regresión Starmie OK: ninguna pista ni patrón revela el nombre.

## Ataque al primer vertical de la izquierda (2026-12-12, aprobado por Wilson)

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

## Palabra cortada (2026-12-12, corrección de Wilson a la "trampa")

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
