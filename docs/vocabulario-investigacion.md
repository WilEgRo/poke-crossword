# Investigación: ampliar el vocabulario para llenar la cuadrícula

Fecha: 2026-12-12. Pregunta de Wilson: ¿se puede usar no solo Pokémon, sino también ataques o nombres de personajes, para que entren todos en la cuadrícula?

## Reglas de Wilson (2026-12-12, textuales, no reinterpretadas)

1. Se acepta UNA sola letra como respuesta: un Pikachu en una sola casilla -> P. Una casilla sola y la pregunta es Mewtwo -> M.
2. Abreviaturas con iniciales: si la pista dice "Pueblo Paleta" y solo hay 2 casillas, la respuesta es PP. "Bici de Carrera" -> BC. MT (Máquina Técnica) y MO (Máquina Oculta) son abreviaturas de 2 letras.
3. Casilla de pregunta dividida en 2: siempre que la casilla de pregunta tenga por debajo otra casilla o por la derecha otra casilla, van 2 preguntas: una para el vertical y otra para el horizontal.
4. La pista del medio corta AMBAS, vertical y horizontal: no se puede colocar una letra encima de una pregunta.
5. TODO el tablero debe llenarse, nada vacío: toda la primera fila son preguntas, toda la primera columna son preguntas. La casilla 1:1 (esquina superior izquierda) es el LOGO o la cara en la que estamos (después Wilson sube ahí una torre/imagen; por ahora hay una Poké Ball dibujada con CSS).
   - **Corrección 2026-12-12 (captura Puzle 5)**: NO puede haber preguntas verticales en la columna 1: todas deben ser horizontales (▶). La fila 0 lleva solo verticales (▼). Las respuestas de 1 letra deben ser LIMITADAS y pocas (máximo 2 por tablero, máximo 3 de 2 letras): tienen que haber más respuestas LARGAS para darle dificultad. No se puede cerrar en el medio con un techo de solo preguntas (ninguna fila entera de pistas en el medio). Una palabra puede terminar en 9 letras y la 10 es una pregunta, sea vertical u horizontal según dónde termine.
6. Vocabulario: TODO de la primera generación, en español: nombres de Pokémon, ataques en español, MT/MO, líderes de gimnasio, nombres de ciudades en español, y objetos del juego.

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

- 730 entradas: 365 completas + 365 abreviaturas por iniciales.
- Completas por categoría: Pokémon 151, ataques 165, ciudades 11, líderes 8, objetos 15, tipos 15 (solo los 15 tipos de Gen 1: sin Siniestro, Acero ni Hada, que son de generaciones posteriores).
- Abreviaturas: 291 de 1 letra, 73 de 2 letras, 1 de 3.
- Cada entrada tiene su propia pista, que nunca revela el nombre (verificado en el seed; la única excepción encontrada fue el ataque "Psíquico", cuyo nombre ES un tipo: su pista no lleva el tipo).
- La descripción de Pokédex de los Pokémon NO se usa como pista (a veces contiene el nombre, p. ej. Weezing): la pista de un Pokémon es su sprite o su texto de tipo.

## Por qué las plantillas anteriores fallaban y cómo se resolvió

- Las plantillas Rejilla A/B/C tenían TODOS los huecos de 9 letras, con muchos cruces: 0/20 en las tres, con cualquier vocabulario.
- Las plantillas de BANDAS (2026-12-12) parten el tablero en bandas de 1 fila (palabras horizontales largas de 9, o 4+4), y cada letra de la banda es además una palabra vertical de 1 letra (una abreviatura). Esas palabras de 1 letra no restringen a las largas: su letra la fija la palabra que las cruza. Se llenaban 20/20, pero Wilson las hizo borrar el 2026-12-12: ponían preguntas verticales en la columna 1 (sus celdas (2,0), (4,0)... eran letras de palabras verticales de 1 letra) y saturaban el tablero con ~45 respuestas de 1 letra por partida, cuando deben ser pocas y tiene que haber más respuestas largas para darle dificultad. También cerraban el medio con filas enteras de solo preguntas (un techo en el medio).
- Las plantillas nuevas (`Clásica`, `Rincón`, `Esquina`, 2026-12-12) siguen sus reglas corregidas: fila 0 solo verticales, columna 0 solo horizontales, 4-6 pistas interiores dispersas, huecos en su mayoría de 5-9 letras, máximo 2 huecos de 1 letra y máximo 3 de 2 por tablero, ningún hueco de 3. Pero con el vocabulario de Gen 1 NO se llenan: 0/20 las tres. La causa es estructural, no de intentos: cada palabra larga cruza 6-9 palabras largas y con ~50 palabras por longitud el tablero queda sobre-restringido (ninguna palabra de 9 letras empieza con U). Hasta la plantilla EXACTA de la captura del original (7x9) da 0/10 con este vocabulario: el original lo logra porque su diccionario tiene miles de palabras cortas (de 3-4 letras), y acá solo hay 2 de 3 y 10 de 4.
- Las letras Q, U, X, Y no tienen ninguna entrada en Gen 1 que empiece por ellas: las palabras largas que las contienen se descartan al generar. Las palabras se eligen entre las más baratas en "escasez" (I, J, Z, W, O tienen 2-5 abreviaturas).

## Resultado medido (`scripts/test-generator.ts`)

- **Clásica (23 huecos): 0/20 (0%)**, 24 nodos por intento.
- **Rincón (22 huecos): 0/20 (0%)**, 31 nodos por intento.
- **Esquina (22 huecos): 0/20 (0%)**, 91 nodos por intento.
- En 50 partidas el generador cae al respaldo por cruces: 50/50 válidas, 0 errores, 0/50 con plantilla, fill mediano 0,58, mediana de 9 palabras por partida, 0 palabras de 1 letra.
- Separadoras: 0 en las plantillas nuevas (salvo el logo): cada `#` es la pista de al menos una palabra.

## Puntos a decidir (para Wilson)

- **Vocabulario o reglas**: para que las plantillas se llenen hay que ampliar el vocabulario a Gen 2-9 (1.025 Pokémon y 938 ataques en total, más palabras largas y más iniciales) o aceptar más huecos de 1 letra, como tiene el original (4 en su tablero 7x9). Con Gen 1 solo y máximo 2 palabras de 1 letra, el tablero denso entrelazado no se llena.
- Las palabras de 1 letra se marcan completas pero NO dan bonus (decidido al corregir el puntaje: si dieran, cada letra correcta valdría +2).
- La casilla (0,0) es una Poké Ball dibujada con CSS; Wilson sube después ahí una torre/imagen.
- Próximo paso para más variedad: Gen 2-9 (más palabras largas y más iniciales, hoy Q/U/X/Y no existen).
