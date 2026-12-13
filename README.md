# Poké-Crucigrama

Autodefinido 100% del universo Pokémon con ruta progresiva de ubicaciones, eventos diarios de Pokémon raros, captura y Pokédex personal. Fangame no oficial, hecho por fans, sin fines de lucro, sin publicidad, sin login obligatorio y sin tracking.

> **Disclaimer:** Poké-Crucigrama es un fangame no oficial. No está afiliado a Nintendo, Game Freak ni The Pokémon Company, y no tiene ninguna relación comercial con ellos. Pokémon y sus personajes son marcas registradas de sus respectivos dueños. Este proyecto es solo para aprender y jugar, sin lucro y sin publicidad.

---

## Cómo se juega

### 1. Ruta progresiva de ubicaciones y eventos
- Al iniciar podés explorar **5 ubicaciones con fondo ilustrado propio**, cada una habitada por tipos específicos de Pokémon:
  1. **01 · Bosque Verde** *(Planta · Bicho · Normal)* — disponible desde el inicio.
  2. **02 · Monte y Cueva** *(Roca · Tierra · Lucha · Acero · Veneno)* — se desbloquea al atrapar 2 Pokémon en Bosque Verde.
  3. **03 · Costa Marina** *(Agua · Hielo · Volador)* — se desbloquea al atrapar 2 Pokémon en Monte y Cueva.
  4. **04 · Central y Volcán** *(Eléctrico · Fuego · Dragón)* — se desbloquea al atrapar 2 Pokémon en Costa Marina.
  5. **05 · Ruinas y Torre** *(Fantasma · Psíquico · Siniestro · Hada)* — se desbloquea al atrapar 2 Pokémon en Central y Volcán.
- **Evento Activo:** cada 2 días rota automáticamente un evento temático (100% local, sin servidor) que aumenta la aparición de Pokémon raros y legendarios.

### 2. Dificultad por generaciones
- **Fácil · Gen 1:** solo Pokémon de 1ª generación (Kanto, 151 especies) en tableros de 11×11 y 12×12.
- **Medio · Gen 1–3:** mezcla 3 generaciones (Kanto, Johto y Hoenn, 385 especies) en tableros de 11×11 y 12×12.
- **Difícil · Gen 1–9:** mezcla las 9 generaciones (1.024 especies) siempre en el tablero más grande (**13×13 con esquinas 2×2**), donde caben incluso los Pokémon más largos de 11 y 12 letras.

### 3. Completá el Autodefinido
- Todas las palabras del tablero son **100% completas** y pertenecen exclusivamente al universo Pokémon: nombres de Pokémon, ataques, siglas oficiales (`MT`, `MO`, `PS`, `PP`, `PC`, `KO`, `EV`, `IV`...), personajes, bayas, objetos, regiones y ciudades.
- Las **3 primeras esquinas** muestran el artwork oficial de los Pokémon protagonistas con una flecha roja apuntando al inicio de su palabra.
- Las pistas interiores viven en casillas gris perla dentro del tablero (con sprite del Pokémon o texto corto). Al hacer clic o tocar una pista, se abre una **vista ampliada** para leerla con claridad. Cuando una casilla tiene **dos pistas**, la mitad superior apunta a la **derecha (`▶`)** y la mitad inferior apunta hacia **abajo (`▼`)**.
- **Controles cómodos en celular y PC:** arrastrá una carta del mazo de 5 a una casilla blanca, tocá carta + casilla, o en PC hacé clic en una casilla y **escribí directamente con el teclado** (`Enter` para validar, `Backspace` para devolver una provisoria).
- **Validar:** cada letra correcta suma **+1 punto** y queda fija en azul; cada incorrecta resta **−1 punto** (sin bajar de 0) y vuelve al mazo. Completar una palabra otorga puntos extra iguales a su longitud.
- **Herramientas (1 uso por partida):** **Cambiar** renueva el mazo, **+** agrega una letra extra, **Palabra** muestra la pista de la palabra seleccionada y **Pista** revela una letra.

### 4. Encuentro salvaje, captura y Pokédex
- En la **4ª esquina** (abajo a la derecha) aparece el **Pokémon salvaje objetivo** de esa ubicación, con 3 estados según tu Pokédex:
  - **Nunca visto:** silueta oscura con `?`.
  - **Visto pero aún sin atrapar:** artwork a color **sin** insignia de Poké Ball.
  - **Ya atrapado:** artwork a color **con** insignia de Poké Ball.
- Al completar el crucigrama se abre el **encuentro de captura** con **3 intentos** (sin minijuego de aro, cómodo con un clic o toque):
  - Según tu desempeño recibís **Poké Ball** (+0%), **Super Ball** (+12%) o **Ultra Ball** (+22%).
  - Probabilidad transparente por lanzamiento: `Base del Pokémon + Bono de Ball + Extra por puntaje` (entre 15% y 95%).
- Los Pokémon vistos y atrapados se guardan en tu **Pokédex personal** (`localStorage`), junto con tu **racha de partidas** y tu progreso de desbloqueo de ubicaciones.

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

- **Frontend:** React 18, TypeScript, Vite y Tailwind CSS con tipografías `Outfit`, `Ubuntu` y `Spline Sans Mono`.
- **Datos y fondos locales:** el vocabulario de Gen 1–9 vive en `src/data/words.json` y los 5 fondos ilustrados por bioma en `public/biomes/`. Los sprites y artworks de Pokémon se cargan desde la URL pública de PokéAPI.
- **Módulos principales:**
  - `src/lib/crossword.ts` — Generador y validador del Autodefinido Pokémon.
  - `src/lib/words.ts` — Vocabulario local, filtrado por dificultad/generación y términos del universo Pokémon.
  - `src/lib/world.ts` — Ruta progresiva de 5 ubicaciones, eventos diarios de Pokémon raros y racha.
  - `src/lib/pokedex.ts` — Pokédex personal (`localStorage`), selección por bioma/evento y cálculo de probabilidades de captura.
  - `src/lib/game.ts` — Estado de la partida, mazo, puntuación, historial y autoguardado local.
  - `src/components/CrosswordBoard.tsx` — Tablero editorial monocromático con vista ampliada de pistas y 4ª esquina objetivo.
  - `src/components/CaptureModal.tsx` — Escena de captura con 3 intentos y desglose visual de probabilidad.
  - `src/components/PokedexModal.tsx` — Visor de Pokédex con filtros por generación y estado.

---

## Licencia y notas legales

Código propio del proyecto, para uso no comercial. Los datos de Pokémon provienen de PokéAPI (descargados previamente y guardados en local, sin llamadas en vivo al jugar); los sprites y artworks se cargan desde la URL pública de sprites de PokéAPI. No se incluyen assets, código ni gráficos de terceros con derechos reservados.
