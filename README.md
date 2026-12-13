# Poke-Crucigrama

Autodefinido 100% del universo Pokémon con mecánica de captura y Pokédex personal. Fangame no oficial, hecho por fans, sin fines de lucro, sin publicidad, sin login obligatorio y sin tracking.

> **Disclaimer:** Poke-Crucigrama es un fangame no oficial. No está afiliado a Nintendo, Game Freak ni The Pokémon Company, y no tiene ninguna relación comercial con ellos. Pokémon y sus personajes son marcas registradas de sus respectivos dueños. Este proyecto es solo para aprender y jugar, sin lucro y sin publicidad.

---

## Cómo se juega

### 1. Elegí la dificultad (por generaciones)
- **Fácil · Gen 1:** solo Pokémon de 1ª generación (Kanto, 151 especies) en tableros de 11×11 y 12×12.
- **Medio · Gen 1–3:** mezcla 3 generaciones (Kanto, Johto y Hoenn, 385 especies) en tableros de 11×11 y 12×12.
- **Difícil · Gen 1–9:** mezcla las 9 generaciones (1.024 especies) siempre en el tablero más grande (**13×13 con esquinas 2×2**), donde caben incluso los Pokémon más largos de 11 y 12 letras.

### 2. Completá el Autodefinido
- Todas las palabras del tablero son **100% completas** y pertenecen exclusivamente al universo Pokémon: nombres de Pokémon, ataques, siglas oficiales (`MT`, `MO`, `PS`, `PP`, `PC`, `KO`, `EV`, `IV`...), personajes, bayas, objetos, regiones y ciudades.
- Las **3 primeras esquinas** muestran bloques grandes con el artwork oficial de los Pokémon protagonistas y una flecha que apunta directamente al inicio de su palabra.
- Las pistas interiores viven dentro del tablero (casillas verdes con sprite del Pokémon o texto corto y flecha `▶` / `▼`). Al tocar o hacer clic en una casilla de pista, se abre una **vista ampliada** para leerla con total claridad. Cuando una casilla tiene **dos pistas**, la mitad superior apunta a la **derecha (`▶`)** y la mitad inferior apunta hacia **abajo (`▼`)**. Los Pokémon no muestran letras de ayuda: se reconocen por su imagen.
- El mazo tiene **5 cartas**. Arrastrá una carta a una casilla blanca (o tocá la carta y luego la casilla) para colocarla de forma provisoria, y apretá **Validar**:
  - Cada letra correcta suma **+1 punto** y queda fija en azul.
  - Cada letra incorrecta resta **−1 punto** (sin bajar de 0) y vuelve al mazo.
  - Completar una palabra otorga puntos extra iguales a su longitud.
- **Herramientas (1 uso por partida):** **Cambiar** renueva el mazo, **+** agrega una letra extra, **Palabra** muestra la pista de la palabra seleccionada y **Pista** revela una letra. **Pasar** devuelve las provisorias al mazo y suma 2 puntos al oponente.

### 3. Encuentro salvaje, captura y Pokédex
- En la **4ª esquina** (abajo a la derecha) aparece el **Pokémon salvaje objetivo** de la partida, cuyo estado visual refleja tu Pokédex:
  - **Primera vez que aparece (no visto):** se muestra como **silueta oscura** con `?`.
  - **Visto pero aún sin atrapar:** se muestra a color, **sin** la insignia de Poké Ball.
  - **Ya atrapado:** se muestra a color **con** la insignia de Poké Ball.
- Al completar el crucigrama se abre el **encuentro de captura** con **3 intentos**:
  - El tipo de Ball mejora según tu desempeño en la partida: **Poké Ball** (base), **Super Ball** (+12%) o **Ultra Ball** (+22%).
  - La probabilidad de captura en cada lanzamiento se calcula de forma transparente:
    `Probabilidad = Base del Pokémon + Bono de Ball + Extra por puntaje` (acotada entre 15% y 95%).
  - Los Pokémon legendarios y singulares tienen una tasa base más desafiante.
- Al revelarse el encuentro el Pokémon queda registrado como **visto**, y si lo atrapás queda guardado en tu **Pokédex personal** (`localStorage`), filtrable por generación y por estado (Todos / Atrapados / Vistos).

---

## Instalación y uso en local

Requisitos: **Node.js 18+** y **npm**.

```bash
# 1. Clonar el repositorio
git clone <url-del-repositorio>
cd poke-crossword

# 2. Instalar dependencias
npm install

# 3. Iniciar el servidor de desarrollo
npm run dev
```

Para compilar la versión de producción y previsualizarla:

```bash
npm run build
npm run preview
```

---

## Tecnologías y estructura

- **Frontend:** React 18, TypeScript, Vite y Tailwind CSS.
- **Datos 100% locales:** el vocabulario de Gen 1–9 vive en `src/data/words.json` (sin llamadas a la API al jugar). Las imágenes se cargan desde el repositorio público de sprites y artwork oficial de PokéAPI.
- **Módulos principales:**
  - `src/lib/crossword.ts` — Generador y validador del Autodefinido Pokémon.
  - `src/lib/words.ts` — Vocabulario local, filtrado por dificultad/generación y términos del universo Pokémon.
  - `src/lib/game.ts` — Estado de la partida, mazo, puntuación, historial y autoguardado local.
  - `src/lib/pokedex.ts` — Persistencia de Pokédex (vistos/atrapados) y cálculo de probabilidades de captura.
  - `src/components/CrosswordBoard.tsx` — Tablero visual con bloques de artwork, separadores y 4ª esquina objetivo.
  - `src/components/CaptureModal.tsx` — Pantalla interactiva de captura con 3 intentos.
  - `src/components/PokedexModal.tsx` — Visor de Pokédex con filtros por generación y estado.

---

## Licencia y notas legales

Código propio del proyecto, para uso no comercial. Los datos de Pokémon provienen de PokéAPI (descargados previamente y guardados en local, sin llamadas en vivo al jugar); los sprites y artworks se cargan desde la URL pública de sprites de PokéAPI. No se incluyen assets, código ni gráficos de terceros con derechos reservados.
