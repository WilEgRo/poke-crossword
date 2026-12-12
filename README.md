# Poke-Crucigrama

Crucigrama por turnos con Pokémon. Fangame no oficial, hecho por fans,
sin fines de lucro, sin publicidad, sin login obligatorio y sin tracking.

> **Disclaimer:** Poke-Crucigrama es un fangame no oficial. No está
> afiliado a Nintendo, Game Freak ni The Pokémon Company, y no tiene
> ninguna relación comercial con ellos. Pokémon y sus personajes son
> marcas registradas de sus respectivos dueños. Este proyecto es solo
> para aprender y jugar, sin lucro y sin publicidad.

## Cómo se juega

1. Elegí una generación (Gen 1-9, todas disponibles) y una
   dificultad POR PISTAS: **Fácil** (pistas claras, patrón con
   hasta 2 letras), **Medio** (pistas ambiguas, 1 letra como
   mucho) o **Difícil** (casi solo la imagen, el patrón no revela
   letras con sprite). La dificultad ya NO es el tamaño del
   tablero (corrección de Wilson, 2026-12-12): el tablero se
   adapta a las palabras y prefiere el tamaño MÁS GRANDE que se
   llene, para que quepan palabras largas (5-10 letras) como
   protagonistas; el 7x7 es el piso, no el objetivo (hoy casi
   todas las partidas terminan en 10x10, ver la nota
   honesta). El tablero mezcla
   palabras de las 9 generaciones: la generación elegida es la
   de la partida, no un filtro del vocabulario. La partida
   guardada recuerda su dificultad.
2. El mazo tiene exactamente **5 cartas**. Arrastrá una carta a una
   casilla blanca del tablero (funciona con mouse y con el dedo, en
   el celular), o tocá una carta para seleccionarla y después tocá
   una casilla. La letra queda **provisoria**: se ve en gris con
   borde punteado y todavía no suma puntos. Antes de validar la
   podés quitar tocándola (vuelve al mazo) o arrastrarla a otra
   casilla. Las letras ya validadas quedan fijas en azul y no se
   pueden mover.
3. Apretá **Validar** (botón verde, con la cantidad de letras
   provisorias). Recién ahí el programa revisa las letras:
   cada letra correcta suma **1 punto** y queda fija; cada letra
   incorrecta **resta 1 punto** (el puntaje no baja de 0) y vuelve
   al mazo. Si con las correctas se completa una palabra, ganás
   puntos extra iguales a su longitud. Después de validar, el mazo
   se rellena de nuevo hasta 5 cartas.
4. **Pasar** cede el turno: el oponente virtual suma 2 puntos y las
   letras provisorias vuelven al mazo sin puntos ni castigo.
   (Pasar ya no renueva el mazo con cartas nuevas: devolver las
   provisorias y a la vez descartar el mazo las haría desaparecer.
   Para cartas nuevas está Cambiar.)
5. **Pista** (bombilla, 1 uso) revela una letra de la palabra
   seleccionada. **Palabra** (lupa, 1 uso) muestra la pista completa
   de la palabra seleccionada. **Cambiar** (1 uso) renueva el mazo y
   el **+** (1 uso) agrega una letra.
6. No hay límite de tiempo ni monedas. La partida se guarda sola en
   tu navegador (localStorage) y el historial queda guardado en tu
   dispositivo. La clave de guardado es `poke-crossword:save:v5`:
   las partidas viejas sin provisorias cargan con provisorias vacías.

Las pistas viven **dentro del tablero**, en casillas de pista
justo antes de cada palabra, como en el crucigrama escandinavo:
un sprite del Pokémon o un texto corto (por ejemplo `TIPO
BICHO`, o `ATAQUE TIPO FUEGO POT 110` para un ataque). La pista
**nunca dice el nombre** de la respuesta: adivinarlo es el
juego. Cuando una palabra se completa, ahí sí se muestra su
nombre.

**No hay lista de preguntas abajo ni panel de palabra
seleccionada**: todo está en la hoja, como en la captura del
original. La fila 0 del tablero (el techo) es toda casillas de
pista SOLO verticales (▼), una por columna, salvo la (0,0), que
es el **logo** (por ahora una Poké Ball dibujada con CSS;
después se sube ahí una torre/imagen). La columna 0 (el
vertical de la izquierda) es toda casillas de pista SOLO
horizontales (▶): NO hay preguntas verticales en la columna 1.
**Sin puntitos (2026-12-12)**: ninguna casilla de pista queda
sin pista (separadora azul con un punto): cada celda es pista o
letra, nada vacío; cada palabra tiene su pregunta. Tocá una
casilla de pista para seleccionar su palabra. Las
letras ya colocadas se ven en azul, como en la referencia, y la
palabra seleccionada se resalta en amarillo.

**Abreviaturas (regla de Wilson)**: se acepta UNA sola letra
como respuesta (Pikachu -> P, Mewtwo -> M) y abreviaturas por
INICIALES ("Pueblo Paleta" -> PP, "Bici de Carrera" -> BC,
"Máquina Técnica" -> MT). Las palabras de 1 letra son
LIMITADAS: máximo 2 por tablero (y máximo 3 de 2 letras). Las
palabras de 1 letra se marcan completas pero NO dan bonus: si
dieran, cada letra correcta valdría +2.

## Reglas escandinavas (código propio, en `src/lib/crossword.ts`)

1. **Cada palabra tiene una sola pista**, en la casilla justo
   antes de su primera letra, con flecha ▶ (horizontal) o ▼
   (vertical). Una casilla de pista puede tener DOS pistas (una
   vertical y una horizontal), partidas en dos mitades: siempre
   que la casilla tenga por debajo otra casilla o por la derecha
   otra casilla, van las dos preguntas.
2. **La pista nunca revela la respuesta**: ni el nombre en
   español, ni el N.º. La pista es el sprite (si es Pokémon) o
   un texto corto, más un PATRÓN con la mayoría de las letras
   ocultas. **Revelar lo mínimo (2026-12-12, corrección de
   Wilson: la cosa es no regalar la pregunta; lo ideal es solo
   la imagen)**: el patrón revela como mucho lo que permite la
   dificultad: Fácil 2 letras, Medio 1 letra, Difícil 0 letras
   con sprite (solo la imagen) y 1 letra con texto (para que no
   sea imposible). Ejemplos: EEVEE -> `E___E` (Fácil), `E____`
   (Medio), `_____` (Difícil con sprite); CHARIZARD ->
   `C________` (Fácil). Los patrones de recorte y comodín
   muestran solo letras que ya están en el tablero, así que no
   regalan nada. Para abreviaturas de 1-2 letras no se chequea
   que la pista contenga esas letras como subcadena (cualquier
   texto de 1-2 letras aparece en casi todo).
3. **Todo tramo de letras de largo ≥ 2 es una palabra
   registrada**, y en los tableros de plantilla cada casilla de
   letra pertenece a al menos una palabra (también los huecos
   de 1 letra): no quedan letras sueltas ni palabras sin pista.
4. **Dos palabras de la misma dirección no comparten casilla de
   pista**, y una casilla de pista nunca es casilla de letra.
   La pista del medio corta AMBAS direcciones: no se pone
   letra encima de una pregunta.
5. **Plantillas SIN SEPARADORAS (2026-12-12, corrección de
   Wilson: "sin puntitos")**: el tablero se llena al
   100% (llenado 1,0, cero casillas nulas Y cero separadoras:
   cada `#` es la pista de al menos una palabra). La fila 0 es
   TODA casillas de pista SOLO verticales (▼) y la columna 0 es
   TODA casillas de pista SOLO horizontales (▶), salvo la (0,0),
   que es el logo. Para que cada (0,c) y cada (r,0) sea una pista
   de verdad, la fila 1 y la columna 1 son todas letras. Hay 15
   plantillas: 3 en 7x7 (`Fácil A`, `Fácil B` y `Fácil C`, 16
   palabras cada una: 4 de 1 letra, 2 de 2, 4 de 5 y 6 de 6), 3
   en 8x8, 2 en 9x7, 2 en 10x7, 4 en 9x9 y 1 en 10x10, con
   pistas interiores POCAS y dispersas (una barra o una
   escalera), nunca una fila entera de pistas en el medio. Los
   huecos son en su mayoría LARGOS (4 a 9 letras, para darle
   dificultad): máximo 4 huecos de 1 letra y máximo 3 de 2 por
   tablero, y huecos de 3-4 PERMITIDOS (2026-12-12, opción (a)
   de Wilson: se llenan con cortadas, un trozo de 3-4 letras de
   un nombre largo). Una palabra puede terminar antes del
   borde y la siguiente celda es una pregunta.
6. **Tablero adaptable (2026-12-12)**: el generador NO se rige
   por un tamaño fijo: prueba las plantillas desde 7x7 hasta
   12x12 y usa la primera que se llene; cuando a un tamaño le
   faltan casillas para que quepa una palabra entera, el tablero
   crece (se prueba el tamaño siguiente) en vez de fallar o dejar
   huecos. Con huecos de 3-4 permitidos hay plantillas que
   llenan en 8x8, 9x7, 10x7, 9x9 y 10x10 (ver "Resultado del
   generador de plantillas (medido)"); el 12x12 sigue sin
   plantillas. Si ninguna plantilla se llena en ningún tamaño, se
   usa el generador por cruces a 10x10 como respaldo.
7. **Dificultad por pistas ambiguas (2026-12-12)**: la
   dificultad ya NO es el tamaño del tablero, es lo ambiguas que
   son las pistas, sin llegar a imposibles:
   - **Fácil**: pistas claras. Pokémon: sprite o texto de tipo
     (como antes). Ataque: tipo + potencia. El patrón revela
     hasta 2 letras.
   - **Medio**: pistas ambiguas. Pokémon: solo el sprite, nunca
     el texto de tipo. Ataque: tipo sin potencia. El patrón
     revela 1 letra como mucho.
   - **Difícil**: casi solo la imagen. Pokémon: solo el sprite
     y el patrón sin letras. Ataque: solo el tipo. Las ciudades,
     líderes, objetos y tipos no tienen variantes ambiguas en los
     datos (su texto descriptivo es el mismo en las tres
     dificultades y la ambigüedad ahí la da el patrón):
     variantes ambiguas escritas a mano para esas categorías
     quedan pendientes. Ejemplo de pista ambigua que pidió
     Wilson: "¿cómo se llama el pueblo en el que iniciás?"
     (Pueblo Paleta, según se trabaje con el anime o con el
     juego).
8. **Casillas separadoras**: no hay. Las `#` de la plantilla que
   no son la pista de ninguna palabra no existen: `validatePuzzle`
   rechaza cualquier tablero de plantilla con separadoras (deben
   ser 0) y el test las reporta. Las plantillas viejas (Clásica,
   Rincón, Esquina en 10x10 y las Fácil A/B anteriores en 7x7)
   tenían separadoras y se borraron en 2026-12-12.
9. **Palabra recortada y palabra cortada (2026-12-12, ideas de
   Wilson: "hacer trampa" en vez de decir "no se puede")**:
   cuando un hueco no se llena con nombres completos, el solver
   prueba recortes, comodines y cortadas, mezclados con palabras
   completas y abreviaturas (las completas primero; hay un tope
   de recortes por tablero, un tercio de los huecos largos, para
   los recortes por prefijo y los comodines, pero NO para las
   cortadas: medido, los llenados que existen las necesitan en
   2/3 o más de los huecos):
   - **Recorte por prefijo**: un hueco de largo L acepta una
     palabra de largo L+1 con sus primeras L letras (CHARIZARD
     -> CHARIZAR). La letra que falta queda fuera del tablero y
     la pista muestra el patrón `CHARIZAR…`.
   - **Comodín**: un hueco de largo L acepta una palabra de
     largo L cuya ÚLTIMA letra es una casilla comodín `_`
     (`CHARIZAR_`): esa letra NO la fija esta palabra, la fija
     la palabra que la cruza y el jugador la deduce por el cruce
     (si el cruce pone una X, el tablero dice CHARIZARX).
     Dos comodines nunca comparten la misma casilla.
   - **Cortada (corrección de Wilson, 2026-12-12)**: un hueco de
     largo L acepta un TROZO CONTIGUO de largo L de una palabra
     más larga, que puede empezar en cualquier posición
     (CHARMELEON aporta RME, HAR, ARM...). Solo se usa cuando el
     hueco se queda sin candidatos completos/recortes: por
     ejemplo, quedan 3 casillas y en el medio está la letra M de
     un cruce, y ningún Pokémon tiene la M en el medio en esa
     posición; ahí se busca un Pokémon que tenga esa letra
     (CHARMELEON) y en el tablero van solo RME, con la M fijada
     por el cruce. La pista muestra el dibujo y el patrón con el
     trozo en blanco (`CHA___LEON`) y nunca revela las letras del
     trozo. Cuando la palabra completa encaja, va completa.
   - **Puntos**: una palabra recortada o cortada se completa con
     sus letras del tablero; el bonus es la cantidad de letras
     del tablero (la casilla comodín no da puntos por sí misma,
     solo cuenta cuando se valida la palabra que la cruza). Sin
     bonus para palabras de 1 letra, como ya estaba.
   - **Pista**: el sprite (si es Pokémon) + el patrón, nunca el
     nombre completo en texto (ver regla 2). El patrón de un
     recorte (`CHARIZAR…`, `CHARIZAR_`) muestra las letras que
     ya están en el tablero, así que no regala nada que el
     jugador no vea en la cuadrícula. El patrón de una cortada
     revela como mucho las letras que permite la dificultad del
     prefijo y el sufijo, de afuera hacia adentro (Fácil:
     `C________N`; Medio: `C_________`; Difícil: `__________`),
     nunca el trozo.

### Resultado del generador de plantillas (medido)

Medido con `scripts/test-generator.ts` (20 intentos por
plantilla, backtracking con el hueco de menos candidatos
primero, en dos fases: palabras largas primero, abreviaturas
de 1 letra después; vocabulario Gen 1-9; con recortes,
comodines y cortadas desde 2026-12-12, ver regla 9; con las
plantillas SIN SEPARADORAS desde 2026-12-12, ver reglas 5 y 6):

- **Fácil A (7x7, 16 huecos: 4x1, 2x2, 4x5, 6x6): 20/20
  (100%)**, 2.866 nodos por intento, 16 palabras, fill 1,00,
  **0 separadoras**, 6,0 cortadas y 1,9 recortes por partida,
  0,3 comodines, 0 pistas duplicadas.
- **Fácil B (7x7, 16 huecos: 4x1, 2x2, 4x5, 6x6): 20/20
  (100%)**, 1.290 nodos por intento, 16 palabras, fill 1,00,
  **0 separadoras**, 6,0 cortadas y 1,1 recortes por partida,
  0,0 comodines, 0 pistas duplicadas.
- **Fácil C (7x7, 16 huecos: 4x1, 2x2, 4x5, 6x6): 20/20
  (100%)**, 1.829 nodos por intento, 16 palabras, fill 1,00,
  **0 separadoras**, 6,8 cortadas y 0,8 recortes por partida,
  0,2 comodines, 0 pistas duplicadas.
- **8x8 A (8x8, 20 huecos: 2x1, 10x3, 8x7): 20/20 (100%)**,
  1.369 nodos por intento, 20 palabras, fill 1,00,
  **0 separadoras**, 13,6 cortadas y 2,0 recortes por partida,
  1,0 comodines, 0 pistas duplicadas. Barra en col 4, filas
  2-6.
- **8x8 B (8x8, 19 huecos: 1x1, 1x2, 8x3, 9x7): 20/20
  (100%)**, 1.603 nodos por intento, 19 palabras, fill 1,00,
  **0 separadoras**, 15,0 cortadas y 1,0 recortes por partida,
  0,0 comodines, 0 pistas duplicadas. Barra en col 4, filas
  2-5.
- **8x8 C (8x8, 18 huecos: 1x1, 7x3, 10x7): 19/20 (95%)**,
  10.011 nodos por intento, 18 palabras, fill 1,00,
  **0 separadoras**, 14,0 cortadas y 2,3 recortes por partida,
  0,7 comodines, 0 pistas duplicadas. Barra en col 4, filas
  2-4; el intento que falla muere en el vertical de 7 en
  (1,2).
- **9x7 A (7x9, 19 huecos: 2x1, 4x3, 4x4, 7x6, 2x8): 20/20
  (100%)**, 1.957 nodos por intento, 19 palabras, fill 1,00,
  **0 separadoras**, 13,7 cortadas y 1,4 recortes por partida,
  0,0 comodines, 0 pistas duplicadas. Barra en col 5.
- **9x7 B (7x9, 19 huecos: 2x1, 4x3, 4x4, 7x6, 2x8): 20/20
  (100%)**, 345 nodos por intento, 19 palabras, fill 1,00,
  **0 separadoras**, 14,0 cortadas y 1,5 recortes por partida,
  0,0 comodines, 0 pistas duplicadas. Barra en col 4.
- **10x7 A (7x10, 20 huecos: 2x1, 8x4, 8x6, 2x9): 20/20
  (100%)**, 661 nodos por intento, 20 palabras, fill 1,00,
  **0 separadoras**, 14,1 cortadas y 0,9 recortes por partida,
  0,3 comodines, 0 pistas duplicadas. Barra en col 5.
- **10x7 B (7x10, 21 huecos: 2x1, 1x2, 8x4, 1x5, 8x6, 1x9):
  20/20 (100%)**, 466 nodos por intento, 21 palabras, fill
  1,00, **0 separadoras**, 14,3 cortadas y 1,1 recortes por
  partida, 0,1 comodines, 0 pistas duplicadas. Barra en col 5
  + pista extra en (6,7).
- **9x9 A (9x9, 24 huecos: 2x1, 1x2, 6x3, 6x4, 1x5, 1x7, 7x8):
  20/20 (100%)**, 5.560 nodos por intento, 24 palabras, fill
  1,00, **0 separadoras**, 17,7 cortadas y 2,4 recortes por
  partida, 0,1 comodines, 0 pistas duplicadas. Barra en col 5
  + pista extra en (8,3).
- **9x9 B (9x9, 26 huecos: 3x1, 2x2, 7x3, 6x4, 1x5, 1x7, 6x8):
  19/20 (95%)**, 509 nodos por intento, 26 palabras, fill
  1,00, **0 separadoras**, 16,3 cortadas y 3,1 recortes por
  partida, 0,2 comodines, 0 pistas duplicadas. Barra en col 4
  + extras en (3,7) y (8,5). El intento que falla genera un
  tablero inválido (la pista de EBLO revela el nombre, ver
  "Fuga de la pista en cortadas de 4 letras" abajo).
- **9x9 C (9x9, 26 huecos: 4x1, 8x3, 7x4, 7x8): 19/20
  (95%)**, 464 nodos por intento, 26 palabras, fill 1,00,
  **0 separadoras**, 19,2 cortadas y 1,5 recortes por partida,
  0,0 comodines, 0 pistas duplicadas. Cruz parcial (barra
  vertical en col 5 + horizontal en fila 5 con #s en 2,3,5).
  El intento que falla genera un tablero inválido (la pista de
  MESE revela el nombre).
- **9x9 D (9x9, 27 huecos: 3x1, 2x2, 8x3, 5x4, 3x5, 6x8):
  20/20 (100%)**, 359 nodos por intento, 27 palabras, fill
  1,00, **0 separadoras**, 19,1 cortadas y 1,6 recortes por
  partida, 0,1 comodines, 0 pistas duplicadas. Escalera (una
  pista interior por fila).
- **10x10 A (10x10, 31 huecos: 4x1, 1x2, 20x4, 6x9): 19/20
  (95%)**, 396 nodos por intento, 31 palabras, fill 1,00,
  **0 separadoras**, 22,4 cortadas y 1,9 recortes por partida,
  0,2 comodines, 0 pistas duplicadas. Cruz asimétrica (barra
  vertical en col 5 + horizontal en fila 5 con #s en 3,4,5,7,8;
  el cruce (5,5) pregunta en horizontal). Es el PRIMER 10x10
  que se llena. El intento que falla genera un tablero
  inválido (la pista de CTRI revela el nombre).
- **12x12: sin plantillas.** Con la barra las columnas quedan
  de 11 y el primer vertical mata el tablero; la cruz crea
  más huecos de 1 que el tope de 4. Queda pendiente (ver "Qué
  queda para después").

**Fuga de la pista en cortadas de 4 letras (2026-12-12,
pendiente de arreglo):** en 1 de cada 20 intentos, una
plantilla grande genera un tablero inválido porque el TEXTO de
una pista contiene el trozo de 4 letras que va en el tablero:
`EBLO` (trozo de PUEBLO PALETA, pista "Pueblo donde vive Ash,
en Kanto" — contiene "eblo") y `MESE` (trozo de MESETA AÑIL,
pista "Meseta de la Liga Pokémon"). En la reproducción del
caso de 10x10 A apareció `ACER` (trozo de ALA DE ACERO, pista
"ATAQUE TIPO ACERO POT 70" — contiene "acer"); el caso
`CTRI` del test es el mismo patrón con otra entrada. Es una
preexistente de la regla 2 (la pista no revela la respuesta)
con las cortadas de 4 letras: con huecos de 5-6 nunca se daba,
porque un trozo de 5-6 letras rara vez aparece en el texto de
la pista, pero uno de 4 sí. El patrón NO filtra nada (ej.
`P__________A`). El generador ya lo maneja: `generatePuzzle`
valida cada tablero y descarta el inválido, probando la
siguiente plantilla, así que el jugador nunca ve un tablero
con fuga (en 150 partidas reales: 0 errores). Arreglo
pendiente: que el solver no coloque una cortada cuyo texto de
pista contenga el trozo (filtrar el candidato al construir la
lista, no por nodo).

En 50 partidas por dificultad, **150/150 válidas, 0 errores**,
**150/150 con plantilla (100%), 0 caídas al respaldo por
cruces** y **140 de 150 terminan en 10x10** (el resto en 9x9):
el generador adaptable prueba las plantillas en orden
descendente por área y, como la 10x10 A llena 19/20, la
prefiere casi siempre (el 7x7 es el piso, no el objetivo; si
ninguna plantilla se llena, caería al respaldo por cruces a
10x10). Como la dificultad ya no es el tamaño, las tres
dificultades dan el mismo tablero (31 palabras, fill 1,00) y lo
único que cambia es la pista (ver regla 7):

- **Fácil: 50/50 con plantilla (100%)**, llenado mediano
  **1,00**, mediana de **31 palabras** por partida, 3,90
  palabras de 1 letra (máx 4) y 1,00 de 2, **21,86 cortadas y
  2,08 recortes** por partida, 0,16 comodines, **0
  separadoras**. Tamaño final: 10x10 en 46, 9x9 en 4. Letras
  reveladas por patrón: 0 en 307, 1 en 147 y 2 en 1072 (máximo
  2, como permite Fácil). Longitudes (total 50 partidas):
  1:195, 2:50, 3:27, 4:945, 5:3, 7:3, 8:27, 9:276.
- **Medio: 50/50 con plantilla (100%)**, llenado mediano
  **1,00**, mediana de **31 palabras** por partida, 3,86
  palabras de 1 letra (máx 4) y 1,06 de 2, **21,56 cortadas y
  2,08 recortes** por partida, 0,20 comodines, **0
  separadoras**. Tamaño final: 10x10 en 45, 9x9 en 5. Letras
  reveladas por patrón: 0 en 307 y 1 en 1216 (máximo 1, como
  permite Medio). Longitudes: 1:193, 2:53, 3:35, 4:928, 5:9,
  7:3, 8:32, 9:270.
- **Difícil: 50/50 con plantilla (100%)**, llenado mediano
  **1,00**, mediana de **31 palabras** por partida, 3,98
  palabras de 1 letra (máx 4) y 1,02 de 2, **22,20 cortadas y
  1,98 recortes** por partida, 0,14 comodines, **0
  separadoras**. Tamaño final: 10x10 en 49, 9x9 en 1. Letras
  reveladas por patrón: 0 en 836 y 1 en 709 (máximo 1: son
  pistas de texto, que en Difícil revelan 1 letra; con sprite
  es 0). Longitudes: 1:199, 2:51, 3:7, 4:986, 5:1, 7:1, 8:6,
  9:294.

La regresión Starmie sigue OK: ninguna pista ni patrón revela
el nombre.

**Nota honesta (2026-12-12, actualizada con huecos de 3-4):
con las cortadas y sin separadoras, las 15 plantillas se
llenan 19-20/20 y TODAS las dificultades juegan tableros
densos de verdad (fill 1,00), casi siempre 10x10.** Pero hay
que decirlo sin vueltas: los tableros grandes se llenan
porque ~70% de las palabras son cortadas (21-22 de 31 por
partida). Los nombres largos son protagonistas en las PISTAS
(sprite + patrón del nombre entero), mientras el tablero
guarda sobre todo trozos de 4 letras: medido en 10 partidas
de 10x10 A, los huecos de 9 son 22% palabras completas, 70%
cortadas y 8% recortes, y los de 4 son 89% cortadas y 0%
completos (solo hay 25 palabras completas de 4 letras en Gen
1-9). Sigue siendo muy distinto de la pobreza del original
(media 3,55 letras con diccionario de palabras cortas): acá
los trozos vienen de nombres de 7-17 letras, hay 6 huecos de
9 por tablero y el jugador adivina el nombre entero por la
pista. Wilson corrigió la dirección el 2026-12-12: NO copiar
la pobreza del original. El estudio REA mostró que el
original usa palabras de **3,55 letras en promedio** y tableros
de 7x9, y eso es pobre, paupérrimo: la mayoría son palabras de
4 letras. Nuestro juego es de Pokémon, con nombres largos
(Charizard, Charmeleon, 7-10 letras), y si hay que hacer el
crucigrama MÁS GRANDE para que entren palabras largas, se hace
más grande. La idea del original (niveles pre-construidos
offline) es buena, pero no su pobreza de letras. Las plantillas
que se embarquen deben tener **palabras largas como
protagonistas, con las cortadas solo como ayuda cuando hace
falta**; no se reduce el tamaño principal a 7x9 por copiar al
original. El generador adaptable ahora prueba las plantillas en
orden DESCENDENTE por área (la más grande primero) y el 7x7 es
el piso, no el objetivo. El problema que quedaba, medido antes
de permitir huecos de 3-4: **ningún tablero más grande que 7x7
se llenaba** — cuadrados 8x8/9x9/10x10 con los mejores diseños
sin separadoras (árboles agotados en 11.000-41.000 nodos
incluso con presupuesto de 120.000, o sea que NO EXISTE
llenado, no es falta de tiempo) ni rectángulos 8-12x7 (puros,
con roturas de borde y con roturas interiores, 0/3 y 0/8 en
todos). El hueco que mata es siempre el primer vertical: el
bloque de letras tiene que ser un rectángulo de palabras válido
en las dos direcciones y el vocabulario no lo tiene más allá
de ~6x6 con roturas. Y el catálogo pre-construido offline (la
idea del original) tampoco salva tableros grandes bajo estas
reglas, por la misma razón: los árboles se agotan, no es
cuestión de presupuesto. El original "resuelve" el llenado con
palabras cortas (3,55 letras) + niveles prearmados; nosotros
nos negamos a las palabras cortas. Con huecos de 3-4
permitidos (opción (a) de Wilson, 2026-12-12) el tablero SÍ
crece hasta 10x10; lo que sigue sin llenarse es el 12x12 (ver
"Qué queda para después"). En la práctica, las tres
dificultades hoy dan EL MISMO tablero 10x10 (31 palabras,
fill 1,00, 6 huecos de 9 y 20 de 4) y solo cambian las pistas;
los nombres largos entran sobre todo por cortadas (~70% de
las palabras).

**Ataque al primer vertical (2026-12-12, aprobado por Wilson):
14 diseños nuevos probados, ninguno se llena.** Se probó
acortar el primer vertical (columna 1 corta, vertical de 6 en
10x10 y de 5 en 7x7), que empiece más abajo (barra de pistas en
la columna 1 o 2), partirlo con una pista interior, romper el
rectángulo con escaleras y quiebres centrales (10x10 y 12x12),
liberar celdas del vertical con abreviaturas de 1 letra,
elegir el vertical primero en el solver, recortes de 2 letras
y quitar el tope de recortes: **todos 0/20**. El efecto es
"pegarle al topo": acortar el vertical solo mueve el asesino a
la siguiente columna (con la barra, el asesino pasa a la
columna 2; liberando 2 celdas, la columna 1 se arregla pero el
asesino pasa a la columna 3). El que más se acercó fue la barra
en la columna 1 (10/18 huecos llenos antes de morir), pero
viola la regla de Wilson (pregunta vertical en la columna 1);
entre los que respetan las reglas, el mejor es partir la
columna 2 en la fila 3 (9/19 huecos). **Prueba de
insatisfacibilidad**: Fácil A no tiene ningún llenado ni sin
tope de candidatos ni de recortes (búsqueda exhaustiva, el
árbol se agota en 27.946 nodos); Clásica exploró 1.258.600
nodos en 900 s sin encontrar llenado. La geometría no deja
romper el rectángulo: con 100% de llenado, sin huecos de 3-4
y con tope de 4 de 1 letra y 3 de 2, como mucho se rompen 2-3
columnas y siempre quedan 4 o más columnas completas de 9
letras cruzando 9 horizontales de 9 (un cuadrado de palabras
9x9). Ver `docs/vocabulario-investigacion.md`, última sección,
con la tabla completa de los 14 diseños.

El camino para que haya tableros de 8x8 o más que se llenen ya
no es ampliar el vocabulario (con Gen 2-9, recortes, comodines
y cortadas el 8x8 y el 9x9 sin separadoras siguen 0/24: el
problema es la geometría, no la cantidad de palabras). Las
opciones que quedan son: (a) aceptar que el tablero es 7x7 en
las tres dificultades y que la dificultad sea solo la pista
(lo que pidió Wilson el 2026-12-12); (b) un catálogo de
tableros pregenerados, como el original (ver "Qué queda para
después"); o (c) relajar una regla de plantilla (la barra en la
columna 1). Ninguna de esas tres decisiones está tomada:
hace falta que Wilson elija. La cortada ya demostró que mueve
la aguja (las tres plantillas 7x7 se llenan 20/20 con 16
palabras), pero en 8x8+ el primer vertical sigue siendo el
asesino.

El botón **Palabra** muestra **la misma pista que la casilla del
tablero** (una sola fuente de verdad): si la pista es un sprite,
se ve el mismo sprite; si es texto, el mismo texto. No hay una
descripción de Pokédex distinta que contradiga al tablero, ni
panel de palabra seleccionada abajo.

## La dinámica, inspirada sin copiar

La dinámica está inspirada en Crossword Master de Easybrain
(crucigrama por turnos, mazo de letras, puntos por letra y extra por
palabra, pistas, autoguardado), según el análisis clean-room en
`~/workspace/reverse-lab/notes/crossword-puzzles.md` (sección 9).

Lo que el análisis con REA encontró en el APK (sin descompilar
código ni extraer assets, solo listado del zip y `strings` sobre
los metadatos):

- Unity 2022.3.62f2 con IL2CPP; las pantallas viven dentro de
  Unity, no como actividades de Android.
- **Los niveles NO se generan en el dispositivo: vienen
  pre-autorizados.** El APK trae 270 archivos de nivel
  (`assets/BuiltInData/Android/Levels/<idioma>/cmcs_level_<id>_<timestamp>.bytes`,
  20 por idioma) con rejilla `RLevel` / `Cell2`, y descarga
  catálogos remotos desde `s3-ca-cmcs.easybrain.com`.
- Cada palabra tiene **una pista, de un solo tipo** (`ClueType`:
  `ClueVideo`, `ClueOdd`, `ClueConnection`), en un mapa
  palabra→pista (`BuildClueWordMap`).
- Las pistas son objetos dentro de las casillas (`GridCellView`,
  `TextHintObjectsPool`, `ICellHintAnimator`), no un panel aparte.
- El mazo se rellena de forma pseudoaleatoria con las letras que
  quedan (`PseudorandomRefillEasyLettersProvider` /
  `PseudorandomRefillHardLettersProvider`).
- El oponente no juega en vivo: sus jugadas están precalculadas y
  se reproducen con animación (`OpponentMove`,
  `ExtractOpponentMoves`).

Nuestro juego aplica lo mismo con código propio: niveles
generados en el momento (porque no tenemos niveles pre-autorizados),
una pista por palabra dentro de la casilla, mazo pseudoaleatorio y
oponente que hoy solo suma puntos al pasar (el oponente que juega
letras queda para después).

## La interfaz, igual pero diferente

La pantalla del juego sigue la disposición de la captura de
referencia que eligió Wilson (Crossword Master adaptado a Pokémon):
barra superior con atrás y ajustes, marcador **Tú vs Oponente**,
cinta **Poké Cruci / Nivel** en flujo normal sobre el tablero
(sin tapar ninguna casilla), tablero estilo escandinavo con las
pistas dentro de las casillas (sprite o texto corto con flecha),
**toda la fila superior y toda la columna izquierda con
preguntas**, palabra seleccionada resaltada en amarillo, letras
colocadas en azul, letras provisorias en gris con borde punteado,
mazo de 5 fichas beige arrastrables con el botón **+**, y
barra de acciones **Cambiar / Validar / Pasar / Palabra / Pista**:
**Validar** (verde) y **Pasar** son los dos botones principales,
Cambiar / Palabra / Pista tienen 1 uso por partida. **No hay lista
de preguntas abajo ni panel de palabra seleccionada**: todo está
en la hoja.

**Sin monedas**: no hay píldora de monedas ni tienda, por decisión
de Wilson.

No se copió su código, sus assets, sus gráficos ni su interfaz pixel
por pixel: la disposición se reproduce con componentes, colores y
textos propios, y la lógica es código nuestro.

## Cómo correrlo

Requisitos: Node.js 20+ y npm.

```bash
npm install
npm run dev
```

Abrí http://localhost:5173 en el navegador.

Para producción:

```bash
npm run build
npm run preview
```

## Estructura

```
src/
  main.tsx            Entrada de React
  App.tsx             Pantalla principal y flujo del juego
  index.css           Estilos (Tailwind)
  lib/
    pokemon.ts        Tipos + catálogo embebido de respaldo
    pokemon-data.ts   Capa de datos de Pokémon (legado; el juego usa words.ts)
    words.ts          CAPA DE DATOS: getWordPool, makeClueFor,
                      initialAvailability (único punto de acceso a palabras)
    crossword.ts      Generador de crucigramas (código propio)
    game.ts           Puntos, mazo, pistas, autoguardado e historial
  data/
    gen1.json         Base local Gen 1 (generada con el seed, no a mano)
    words.json        Vocabulario unificado Gen 1-9 (3.946 entradas, con abreviaturas)
scripts/
  seed-pokeapi.mjs   Genera src/data/gen1.json desde PokéAPI (una sola vez)
  fetch-gen2-9.mjs  Descarga los CSV oficiales de PokéAPI (una sola vez) y genera gen2-9-pokemon.json + all-moves-es.json
  seed-words.mjs     Genera src/data/words.json (Pokémon + ataques + listas manuales)
  gen1-moves-es.json Ataques Gen 1 en español (fuente del seed de palabras)
  gen2-9-pokemon.json Pokémon Gen 2-9 en español (874, fuente del seed de palabras)
  all-moves-es.json  Ataques 1-920 en español (fuente del seed de palabras)
  test-generator.ts  Valida las reglas escandinavas en muchas partidas
  test-validate.ts   Valida Validar/Pasar con letras provisorias
  components/
    CrosswordBoard.tsx   Tablero estilo escandinavo, pistas dentro de las casillas (tamaño adaptable 7x7-12x12)
    LetterDeck.tsx       Mazo de 5 fichas beige + botón +
    GenerationSelector.tsx  Selector de generación
    DifficultySelector.tsx  Selector de dificultad por pistas (Fácil/Medio/Difícil; ya no define el tamaño)
    HistoryPanel.tsx     Historial local de partidas
```

## Capa de datos (decisión de arquitectura)

**MVP: JSON local.** El vocabulario unificado es `src/data/words.json`:
3.946 entradas de Gen 1-9 en español (1.025 Pokémon, 938 ataques, 11
ciudades, 8 líderes, 15 objetos, 15 tipos), cada una con su
abreviatura por iniciales (1.973 abreviaturas: 1.460 de 1 letra, 504
de 2 y 9 de 3). Un solo archivo de 1,4 MB; el build lo embebe en el
bundle JS (1,17 MB, 157 KB gzip), carga razonable, así que no se
partió por generación. Las ciudades, líderes, objetos y tipos
siguen siendo solo Gen 1.

**El acceso a datos está aislado detrás de una capa:**
`src/lib/words.ts`, con `getWordPool`, `makeClueFor` e
`initialAvailability`. El juego y la UI nunca leen el JSON
directamente ni llaman a ninguna API: todo pasa por esa capa.

**Migración a base de datos, decidida después:** las 9 generaciones
ya están en el JSON (más de 1.000 Pokémon) y el archivo único de
1,4 MB sigue siendo razonable, así que la fuente todavía es el
JSON. Si el vocabulario crece (más ciudades, líderes u objetos de
otras generaciones), la fuente podrá cambiar a SQLite, Postgres o
IndexedDB. Solo cambiará `words.ts` (y, si la fuente pasa a ser
asíncrona, el punto de carga en `App.newGame`). El generador de
crucigramas, las reglas del juego y la UI no se tocan.

## Cómo funciona la generación de pistas (datos locales, sin llamadas en vivo a PokéAPI)

**El juego no llama a PokéAPI al jugar: cero llamadas en vivo.**
Todos los datos viven en `src/data/words.json`, una base local
generada **una sola vez** con el script:

```bash
node scripts/seed-words.mjs
```

El script lee `src/data/gen1.json` (Pokémon, generado con
`seed-pokeapi.mjs`: 2 peticiones por Pokémon x 151, 700 ms entre
peticiones, unos 4 minutos), `scripts/gen2-9-pokemon.json`
(Pokémon Gen 2-9, generado con `fetch-gen2-9.mjs` desde los CSV
oficiales de PokéAPI: una sola descarga, sin peticiones
individuales), `scripts/gen1-moves-es.json` y
`scripts/all-moves-es.json` (ataques en español; con
`--fetch-moves` se vuelven a descargar: 165 peticiones, 350 ms
entre peticiones), y suma las listas manuales de ciudades,
líderes, objetos y tipos con sus pistas en español. El script es
solo para regenerar la base, no se corre al jugar.

Si el JSON no existe (por ejemplo, en un clon fresco sin correr el
seed), el juego usa un catálogo embebido de 29 Pokémon de la Gen 1
en `src/lib/pokemon.ts`, con pistas propias basadas en su tipo y
rasgos, así que siempre se puede jugar sin conexión. Los sprites se
cargan de la URL pública de sprites de PokéAPI cuando hay red; sin
red, el juego funciona igual, solo sin la imagen.

## Qué queda para después

- **El algoritmo del "mejor crucigrama del mundo"** (lo próximo
  que pidió Wilson): las plantillas viejas se borraron el
  2026-12-12 porque tenían separadoras (Clásica, Rincón,
  Esquina en 10x10 y las Fácil A/B anteriores en 7x7). Las
  plantillas nuevas SIN SEPARADORAS se llenan 19-20/20 con Gen
  2-9, recortes, comodines y cortadas, y todas las dificultades
  juegan tableros densos (fill 1,00), casi siempre 10x10. Pero
  Wilson corrigió la dirección el 2026-12-12: **no copiar la
  pobreza del original** (palabras de 3,55 letras en promedio,
  tableros de 7x9, mayoría de 4 letras): nuestro juego es de
  Pokémon con nombres largos (7-10 letras) y el tablero debe
  CRECER para que entren palabras largas como protagonistas,
  con las cortadas solo como ayuda. La opción (a) de abajo ya
  se hizo (2026-12-12, elegida por Wilson) y el tablero creció
  hasta 10x10. El generador ya prueba las plantillas en orden
  descendente por área (la más grande primero) y el solver ya
  soporta tableros RECTANGULARES (antes era solo cuadrado y las
  columnas de más se ignoraban en silencio; `Puzzle` ahora tiene
  `cols` y las partidas viejas cargan con `cols = size`). Lo que
  sigue es una decisión de Wilson, porque para un 12x12 con
  palabras de 7-10 letras enteras una regla tiene que ceder:
  (a) **permitir huecos de 3-4 letras** — HECHA 2026-12-12
  (elegida por Wilson): se llenan con cortadas, un trozo de 3-4
  de un nombre largo; con esa regla, una sola `#` interior
  parte el bloque de letras y los tableros grandes se llenan
  (8x8, 9x7, 10x7, 9x9 y 10x10, 19-20/20 cada una);
  (b) **permitir la barra en la columna 1** (pregunta vertical
  en la columna 1, el diseño D3 que más se acercó: 10/18
  huecos) — quedaría para el 12x12;
  (c) **aceptar el 10x10 como techo** (lo que hay hoy: 31
  palabras, 6 huecos de 9 y 20 de 4, ~70% cortadas).
  La opción de más huecos de 1 letra NO se propone: es copiar
  la pobreza del original, justo lo que Wilson rechazó.
- **Fuga de la pista en cortadas de 4 letras (2026-12-12,
  pendiente de arreglo)**: el texto de algunas pistas contiene
  el trozo de 4 letras que va en el tablero (EBLO de PUEBLO
  PALETA, MESE de MESETA AÑIL, ACER de ALA DE ACERO). En 1 de
  cada 20 intentos, una plantilla grande genera un tablero
  inválido que el generador descarta (el jugador nunca lo ve;
  150/150 partidas reales válidas). Arreglo pendiente: que el
  solver no coloque una cortada cuyo texto de pista contenga el
  trozo (filtrar el candidato al construir la lista).
- **Catálogo pregenerado (lo que hace el original, visto con
  REA)**: el original NO resuelve el problema de llenado con un
  algoritmo: trae 270 niveles prearmados en paquetes UnityFS y
  elige uno del catálogo (ver `notes/crossword-puzzles.md`,
  sección 9, en el repo `re-lab`). Nuestra respuesta hasta ahora
  es otra: plantillas adaptables + generación en vivo. El
  catálogo pregenerado es el camino obvio si se quiere variedad
  de tamaños sin relajar reglas: generar tableros llenos fuera
  de línea con el solver (sin límite de tiempo) y embarcarlos
  como datos, con distribución secuencial o por rotación como el
  original. **Pero medido 2026-12-12: no salvaba tableros
  grandes bajo las reglas viejas (sin huecos de 3-4).** Los
  mejores diseños 8x8/9x9/10x10 agotaban sus árboles en
  11.000-41.000 nodos con presupuesto de 120.000: no existía
  llenado, no era falta de tiempo ni de presupuesto. El original
  "resuelve" el llenado porque sus palabras son cortas (3,55
  letras en promedio) y sus tableros chicos; con nombres
  Pokémon de 7-10 letras el catálogo offline se topaba con el
  mismo muro. Con huecos de 3-4 permitidos ya EXISTEN diseños
  grandes que se llenan (hasta 10x10), así que el catálogo
  ahora sí es viable para esos tamaños; igual la generación en
  vivo ya funciona (150/150 partidas con plantilla), así que el
  catálogo queda como opción de variedad, no como necesidad. No
  está decidido ni implementado.
- **Imágenes grandes (2 casillas, 2026-12-12, pedido de Wilson,
  queda pendiente)**: en los crucigramas que investigó Wilson,
  para mostrar un Pokémon grande usan dos casillas grandes (la
  imagen ocupa 2 casillas, p. ej. Rayquaza en dos filas) para
  que entre todo lo demás. No se implementó en esta corrección
  para no romper el tablero: una pista de 2 casillas choca con
  la regla de sin separadoras (la fila 1 debe ser toda letras;
  un span de 2 filas se come una casilla de letra, y uno de 2
  columnas en la fila 0 se come una pista). El lugar limpio
  sería una pista interior que ocupe 2 casillas `#` contiguas
  (una sola pista grande), lo que requiere soporte en la
  plantilla (dos `#` adyacentes que forman una pista), en el
  solver (la pista grande cuenta como una) y en el render
  (`grid-row: span 2` en `CrosswordBoard.tsx`, saltando la
  casilla cubierta). Diseño documentado, implementación
  pendiente de decisión.
- Oponente virtual completo, como en el original (hoy solo suma
  2 puntos cuando se pasa el turno).
- Modo contra un amigo (local o en línea).
- Ocultar las respuestas de verificación hasta terminar la partida.
- Más variedad de pistas (silueta del Pokémon, pista por evolución o rasgos).
- Guardado en la nube con login opcional (hoy el historial es local).

## Licencia y notas legales

Código propio del proyecto, para uso no comercial. Los datos de
Pokémon provienen de PokéAPI (descargados una sola vez con el seed
y guardados en local, sin llamadas en vivo al jugar); los sprites
se cargan desde la URL pública de sprites de PokéAPI. No se
incluyen assets, código ni gráficos del juego original.
