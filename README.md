# PokéGrama

Autodefinido 100% del universo Pokémon con 3 regiones clásicas, 9 zonas por región con hábitats reales, Gimnasios contrarreloj con medallas oficiales, Mochila de Entrenador, Pokémon Shiny y Pokédex regional. Fangame no oficial, hecho por fans, sin fines de lucro, sin publicidad, sin login obligatorio y sin tracking.

> **Disclaimer:** PokéGrama es un fangame no oficial. No está afiliado a Nintendo, Game Freak ni The Pokémon Company, y no tiene ninguna relación comercial con ellos. Pokémon y sus personajes son marcas registradas de sus respectivos dueños. Este proyecto es solo para aprender y jugar, sin lucro y sin publicidad.

---

## Cómo se juega

### 1. Regiones, 9 Zonas con hábitats reales, Gimnasios contrarreloj y Medallas oficiales
- Podés recorrer **3 regiones clásicas** (**Kanto**, **Johto** y **Hoenn**), cada una dividida en **9 zonas progresivas** (**8 Gimnasios con sus Medallas oficiales de PokéAPI + Liga Pokémon**).
- **Hábitats fieles por zona y vista previa de tarjeta:** en cada zona solo aparecen los Pokémon propios de ese lugar (por ejemplo, en *Bosque Verde* solo encontrás Caterpie, Metapod, Butterfree, Weedle, Kakuna, Beedrill, Pidgey y el raro Pikachu; lo mismo para cada zona de Kanto, Johto y Hoenn). Al tocar una tarjeta desbloqueada se abre un **popup de zona** con los Pokémon disponibles según la dificultad elegida (`Fácil`, `Medio` o `Difícil`) —mostrados en **silueta** si aún no los encontraste— y los botones **Ingresar** y **Salir**.
- **Desbloqueo por descubrimiento (>50% vistos):** cada tarjeta de zona muestra cuántos Pokémon viste y atrapaste ahí (`Vistos X/N · Atrap. Y/N`). La zona `01` está disponible desde el inicio; para desbloquear la siguiente zona necesitás **ver más del 50%** de los Pokémon de la zona anterior (con solo encontrarlos ya quedan registrados como vistos en tu Pokédex).
- **Progreso de Pokédex regional oficial:** el panel principal, el encabezado y el visor de Pokédex usan las **Pokédex regionales oficiales** (**Kanto `/151`**, **Johto `/251`** con todos los clásicos que habitan Johto, y **Hoenn `/202`** con los 135 nuevos + los 67 clásicos de Hoenn), además de la pestaña **Nacional** con las 1.024 especies.
- **Batallas de Gimnasio contrarreloj:** el Gimnasio de cada zona se desbloquea recién cuando completás la exploración de ese bloque (**ver más del 50%** de sus Pokémon). Una vez desbloqueado podés desafiar al Líder (ej. Brock, Misty, Lt. Surge, Erika, Koga, Sabrina, Blaine, Giovanni y Lance en Kanto).
  - Los Gimnasios se juegan **siempre en tablero Difícil (13×13)**, sin pistas y con **cuenta regresiva de 06:00**. Si el reloj llega a `00:00`, perdés el Gimnasio.
  - Al completar palabras enteras (o hacer **Combo 5 Cartas**), tu Pokémon Compañero quema, paraliza, duerme, envenena o congela al Pokémon del Líder y **te suma segundos extra al reloj** (`+20 s` por palabra, `+35 s` por Combo 5).
  - El Pokémon del Líder **no se captura**: al vencerlo recibís directamente su **Medalla oficial** en el **Estuche de Medallas** (con las imágenes oficiales de PokéAPI por región).
- **Evento Activo:** cada 2 días rota automáticamente un evento temático (100% local, sin servidor) que aumenta la aparición de Pokémon raros, legendarios y **✨ Shiny**.

### 2. Dificultades, rarezas y tiempos objetivo
- **Fácil (tiempo objetivo 15:00):** usa la **Pokédex regional completa de la región activa** (Kanto: 151 especies; Johto: 251 especies; Hoenn: 202 especies) en tableros de 11×11 y 12×12. En este nivel casi siempre aparecen Pokémon normales/comunes (95,5% normales, 4% épicos, 0,5% legendarios).
- **Medio (tiempo objetivo 10:00):** vocabulario de 3 generaciones (Kanto, Johto y Hoenn, 385 especies) en tableros de 11×11 y 12×12, con mayor aparición de épicos (22%) y legendarios (4%).
- **Difícil (tiempo objetivo 08:00):** vocabulario de las 9 generaciones (1.024 especies) siempre en el tablero más grande (**13×13 con esquinas 2×2**), con máxima aparición de épicos (35%) y legendarios (16%).

### 3. Completá el Autodefinido
- Todas las palabras del tablero son **100% completas** y pertenecen exclusivamente al universo Pokémon: nombres de Pokémon, ataques, siglas oficiales (`MT`, `MO`, `PS`, `PP`, `PC`, `KO`, `EV`, `IV`...), personajes, bayas, objetos, regiones y ciudades.
- Las **3 primeras esquinas** muestran el artwork oficial de los Pokémon protagonistas con una flecha roja apuntando al inicio de su palabra.
- Las pistas interiores viven en casillas gris perla dentro del tablero (con sprite del Pokémon o texto corto). Al hacer clic o tocar una pista, se abre una **vista ampliada** para leerla con claridad. Cuando una casilla tiene **dos pistas**, la mitad superior apunta a la **derecha (`▶`)** y la mitad inferior apunta hacia **abajo (`▼`)**.
- **Controles cómodos en celular y PC:** arrastrá una carta del mazo de 5 a una casilla blanca, tocá carta + casilla, o en PC hacé clic en una casilla y **escribí directamente con el teclado** (`Enter` para validar, `Backspace` para devolver una provisoria).
- **Validar:** cada letra correcta suma **+1 punto** y queda fija en azul; cada incorrecta resta **−1 punto** (sin bajar de 0) y vuelve al mazo. Completar una palabra otorga puntos extra iguales a su longitud.
- **Herramientas (1 uso por partida):** **Cambiar** renueva el mazo y **Pista** revela una letra vacía de la palabra seleccionada a cambio de **−8% de probabilidad de captura y +30 segundos** en el cronómetro.

### 4. Combate durante el crucigrama (Compañero vs. Salvaje, PS y ataques)
- **Tu Pokémon Compañero vs. Pokémon Salvaje:** en la barra de combate sobre el tablero ves a tu **Compañero** (Pikachu por defecto; podés elegir cualquier Pokémon que ya atrapaste desde la Pokédex) enfrentando al Pokémon salvaje de la 4ª esquina.
  - Al **completar una palabra entera** (fila o columna), tu Compañero golpea al salvaje y baja su **barra de PS** (nunca baja por letras sueltas).
  - Cuando el Pokémon salvaje contraataca, si tu Compañero está sano tiene probabilidad de **interceptar el golpe para salvarte**, pero queda **Aturdido, Dormido o Envenenado** (mientras esté alterado no puede protegerte y los siguientes ataques pegan directo al tablero hasta que se recupere).
- **Regla de las 5 cartas y Combo:**
  - Si colocás las **5 cartas del mazo** en un solo turno sin errores, activás el **Combo 5 Cartas**: recibís +3 puntos, **curás cualquier estado alterado activo** y **aturdís** al Pokémon salvaje para que no pueda contraatacar en el siguiente turno.
  - En **Medio y Difícil**, validar dejando cartas sin usar en el mazo (cuando hay casillas disponibles) cuenta como **error** y dispara un contraataque del Pokémon salvaje. En **Fácil** no penaliza y solo muestra un aviso para practicar la mecánica.
- **Ataques interactivos del Pokémon salvaje (según su tipo):** al equivocarte al validar (y periódicamente en Medio/Difícil), el Pokémon de la 4ª esquina ataca según su tipo:
  - *Pantalla de Humo* (Siniestro/Fantasma): frotá con el mouse o dedo para despejar el humo.
  - *Rayo Hielo* (Hielo) / *Telaraña* (Bicho): doble clic rápido en las cartas bloqueadas del mazo para liberarlas.
  - *Confusión* (Psíquico/Hada): las cartas del mazo cambian de lugar solas hasta validar una letra correcta.
  - *Tóxico / Quemadura* (Veneno/Fuego): el cronómetro arde y corre al **2×** hasta validar una letra correcta.
  - *Onda Trueno* (Eléctrico): paraliza el mazo y Validar por 2 segundos.
  - *Somnífero* (Planta/Normal): oscurece el tablero; tocá **¡Despertar!** 3 veces.
  - *Avalancha* (Roca/Tierra/Acero): rocas tapan casillas vacías; clic para despejarlas.
  - *Torbellino* (Agua/Volador): devuelve al mazo tus letras provisorias sin validar.
  - *Rugido* (Lucha/Dragón): suma +15 segundos al cronómetro.

### 5. Mochila de Entrenador (objetos consumibles)
Empezás tu aventura con un kit inicial (`2 Bayas Frambu` y `1 Cura Total`) y ganás más objetos completando crucigramas, venciendo Gimnasios y manteniendo rachas:
- **🍓 Baya Frambu:** usala en la pantalla de captura para sumar **+15% de probabilidad** al lanzamiento actual. Se gana completando cualquier crucigrama (`+1`) o Gimnasio (`+2`).
- **💊 Cura Total:** usala durante la batalla (botón en la barra de combate) para limpiar de inmediato cualquier ataque/estado activo en el tablero y **curar a tu Pokémon Compañero**. Se gana ganando en Medio/Difícil (`+1`), en Gimnasios (`+1`) o cada 3 de racha.
- **🟣 Master Ball:** garantiza **100% de captura** sin fallar (ideal para Legendarios o **✨ Shiny**). Solo se gana al lograr **5 victorias seguidas en Gimnasios** (contrarreloj en modo Difícil); si perdés un Gimnasio por tiempo, la racha de Gimnasio se reinicia.

### 6. Encuentro salvaje, captura desafiante y Pokédex
- En la **4ª esquina** (abajo a la derecha) aparece el **Pokémon salvaje objetivo** de esa zona, con 3 estados según tu Pokédex:
  - **Nunca visto:** silueta oscura con `?`.
  - **Visto pero aún sin atrapar:** artwork a color **sin** insignia de Poké Ball.
  - **Ya atrapado:** artwork a color **con** insignia de Poké Ball.
- Al completar el crucigrama se abre el **encuentro de captura** con **3 intentos** (cómodo con un clic o toque):
  - **Tipo de Ball según precisión y tiempo:** **Ultra Ball** (+18%, máx. 1 error, 0 pistas y dentro del tiempo objetivo), **Super Ball** (+10%, máx. 4 errores) o **Poké Ball** (+0%).
  - **Probabilidad transparente:** `Base del Pokémon (38% común / 26% raro / 14% legendario) + Bono de Ball + Baya Frambu (+15%) + Bono/Penalización de tiempo − Errores (−4% c/u) − Pistas (−8% c/u)` (entre 10% y 90%, o 100% con Master Ball).
- **✨ Pokémon Shiny (Variocolor):** cada encuentro tiene una probabilidad especial de aparecer en su versión **Shiny** (1 en 30 base; 1 en 12 durante Eventos o con Racha ≥ 3; +2% en Difícil), mostrando su artwork variocolor oficial y quedando guardado junto a la versión normal en la **misma tarjeta de la Pokédex** (con insignia `✨` para alternar entre Normal y Shiny al hacer clic).
- Los Pokémon vistos y atrapados se guardan en tu **Pokédex personal** (`localStorage`), junto con tu **Mochila**, tu **racha de partidas**, tus **Medallas de Gimnasio** y tu progreso por región.
- **Respaldo para cambiar de dispositivo:** sin necesidad de cuenta ni base de datos, desde **Ajustes (⚙️)** podés usar **Descargar progreso** (exporta un archivo `pokegrama-progreso-YYYY-MM-DD.json` con tu Pokédex, Medallas, Mochila, Compañero, rachas e historial) y **Cargar partida** en cualquier otro teléfono o PC.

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

### Despliegue en Netlify
El proyecto incluye [netlify.toml](netlify.toml) listo para publicar sin configuración extra (`npm run build` → carpeta `dist` con redirección SPA):
- **Opción rápida (sin Git):** ejecutá `npm run build` y arrastrá la carpeta `dist/` a [Netlify Drop](https://app.netlify.com/drop).
- **Opción automática (con GitHub):** conectá el repositorio en Netlify y se desplegará automáticamente en cada push.

---

## Tecnologías y estructura

- **Frontend:** React 18, TypeScript, Vite y Tailwind CSS con tipografías `Outfit`, `Ubuntu` y `Spline Sans Mono`.
- **Datos y fondos locales:** el vocabulario de Gen 1–9 vive en `src/data/words.json` y los 5 fondos ilustrados por bioma en `public/biomes/`. Los sprites, artworks (normales y shiny), objetos de Mochila (`razz-berry`, `full-heal`, `master-ball`, `poke-ball`, `great-ball`, `ultra-ball`, `berry-pouch`) y medallas oficiales se cargan desde la URL pública de PokéAPI.
- **Módulos principales:**
  - `src/lib/crossword.ts` — Generador y validador del Autodefinido Pokémon.
  - `src/lib/words.ts` — Vocabulario local, filtrado por dificultad/generación y términos del universo Pokémon.
  - `src/lib/battle.ts` — Sistema de combate, ataques interactivos por tipo, barra de PS y tiempos objetivo.
  - `src/lib/world.ts` — Regiones (Kanto, Johto, Hoenn), 9 zonas con hábitats reales, desbloqueo >50% vistos, Gimnasios y Medallas oficiales.
  - `src/lib/regional-dex.ts` — Listas oficiales de Pokédex Regional (Kanto 151, Johto 251, Hoenn 202) en su orden canónico.
  - `src/lib/bag.ts` — Mochila de Entrenador (`Baya Frambu`, `Cura Total`, `Master Ball`) y recompensas por victoria.
  - `src/lib/backup.ts` — Exportación (**Descargar progreso**) e importación (**Cargar partida**) en formato `.json` para cambiar de dispositivo.
  - `src/lib/pokedex.ts` — Pokédex personal (`localStorage`), selección por hábitat de zona, Shiny y cálculo de probabilidades de captura.
  - `src/lib/game.ts` — Estado de la partida, mazo de 5 cartas, puntuación, historial y autoguardado local.
  - `src/components/CrosswordBoard.tsx` — Tablero editorial monocromático con vista ampliada de pistas y 4ª esquina objetivo.
  - `src/components/CaptureModal.tsx` — Escena de captura con 3 intentos, uso de Baya Frambu / Master Ball y desglose visual de probabilidad.
  - `src/components/BagModal.tsx` — Visor de la Mochila de Entrenador con cantidades y cómo conseguir cada objeto.
  - `src/components/ZoneDetailModal.tsx` — Popup de cada zona con los Pokémon disponibles según dificultad (siluetas si no vistos) y botones **Ingresar** / **Salir**.
  - `src/components/MedalCaseModal.tsx` — Estuche de Medallas oficiales por región.
  - `src/components/GymResultModal.tsx` — Resultado de batallas de Gimnasio contrarreloj.
  - `src/components/PokedexModal.tsx` — Visor de Pokédex por región (**Kanto**, **Johto**, **Hoenn** y **Nacional**) con alternancia Normal / ✨ Shiny y selección de Pokémon Compañero.

---

## Licencia y notas legales

Código propio del proyecto, para uso no comercial. Los datos de Pokémon provienen de PokéAPI (descargados previamente y guardados en local, sin llamadas en vivo al jugar); los sprites, artworks y medallas se cargan desde la URL pública de sprites de PokéAPI. No se incluyen assets, código ni gráficos de terceros con derechos reservados.
