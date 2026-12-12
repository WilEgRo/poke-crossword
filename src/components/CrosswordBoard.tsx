import { cellKey, type Clue, type Direction, type Puzzle } from '../lib/crossword'
import type { GameState } from '../lib/game'

interface Props {
  game: GameState
  puzzle: Puzzle
  onSelectCell: (row: number, col: number) => void
  onSelectWord?: (id: number) => void
  /** Casilla que está debajo del puntero mientras se arrastra una carta. */
  dropTarget?: { row: number; col: number } | null
}

/**
 * Tablero estilo escandinavo, como en la interfaz de referencia:
 * - Cada casilla es de LETRA (blanca) o de PISTA (azul). No hay
 *   casillas vacías: las posiciones que no son ni letra ni pista
 *   no se dibujan.
 * - La casilla de pista contiene LA pista de la palabra: el sprite
 *   solo (SIN nombre ni Nº) o un texto corto, con su flecha
 *   (▶ horizontal, ▼ vertical), y el PATRÓN con la mayoría de las
 *   letras ocultas (E___E, C________, CHARIZAR_, CHARIZAR…): nunca
 *   el nombre completo en texto (corrección de Wilson, 2026-12-12).
 *   Una casilla puede tener dos pistas (una por dirección), que se
 *   muestran partidas.
 * - Fila 0: solo pistas verticales (▼). Columna 0: solo pistas
 *   horizontales (▶). Esto sale de los datos: el generador nunca
 *   pone una pista horizontal en la fila 0 ni una vertical en la
 *   columna 0 (lo verifica `validatePuzzle`), así que el tablero
 *   las dibuja tal cual vienen.
 * - Las casillas de pista SEPARADORAS (azules con un punto, sin
 *   pista) son divisores de la plantilla, no preguntas.
 * - Tocar una casilla de pista selecciona su palabra.
 * - La palabra seleccionada se resalta en amarillo y las letras
 *   ya colocadas se ven en azul, como en la referencia.
 * Todo el código y los estilos son propios; solo la disposición
 * (pistas dentro del tablero) sigue la referencia.
 */
function ClueContent({ clue, direction }: { clue: Clue; direction: Direction }) {
  const arrow = direction === 'across' ? '▶' : '▼'
  return (
    <span className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden">
      {clue.kind === 'sprite' && clue.spriteUrl ? (
        <img
          src={clue.spriteUrl}
          alt="Pista: sprite del Pokémon"
          width={40}
          height={40}
          loading="lazy"
          className="h-7 w-7 object-contain sm:h-9 sm:w-9"
        />
      ) : (
        <span className="whitespace-pre-line px-0.5 text-center text-[7px] font-extrabold leading-tight text-slate-900 sm:text-[9px]">
          {clue.text}
        </span>
      )}
      {clue.pattern ? (
        <span className="font-mono text-[6px] font-bold leading-none tracking-tight text-slate-700 sm:text-[8px]">
          {clue.pattern}
        </span>
      ) : null}
      <span aria-hidden className="absolute bottom-0 right-0 text-[8px] leading-none text-slate-500">
        {arrow}
      </span>
    </span>
  )
}

export default function CrosswordBoard({ game, puzzle, onSelectCell, onSelectWord, dropTarget }: Props) {
  const { minRow, maxRow, minCol, maxCol } = puzzle.bounds
  const rows: number[] = []
  for (let r = minRow; r <= maxRow; r++) rows.push(r)
  const cols: number[] = []
  for (let c = minCol; c <= maxCol; c++) cols.push(c)

  return (
    <div
      className="grid gap-[2px] border-2 border-slate-400 bg-slate-300"
      style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))` }}
      role="grid"
      aria-label="Tablero de crucigrama"
    >
      {rows.map((row) =>
        cols.map((col) => {
          const cell = puzzle.cells[row]?.[col]
          if (!cell) {
            // Casilla bloqueada (azul, sin contenido), como en la
            // referencia: no es una casilla de letra ni de pista.
            return <div key={`${row}-${col}`} aria-hidden className="aspect-square bg-[#dbeafe]" />
          }
          if (cell.type === 'clue') {
            if (cell.logo) {
              // Casilla (0,0): el logo. Por ahora una Poké Ball
              // dibujada con CSS (sin emoji); después Wilson sube
              // ahí una torre/imagen.
              return (
                <div
                  key={`${row}-${col}`}
                  className="relative flex aspect-square items-center justify-center bg-[#dbeafe]"
                  aria-label="Poké Cruci"
                  title="Poké Cruci"
                >
                  <span
                    aria-hidden
                    className="relative block h-3/5 w-3/5 overflow-hidden rounded-full border-2 border-slate-800 bg-white"
                  >
                    <span className="absolute inset-x-0 top-0 h-1/2 bg-[#e30613]" />
                    <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-slate-800" />
                    <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-800 bg-white" />
                  </span>
                </div>
              )
            }
            if (cell.clues.length === 0) {
              // Separadora de plantilla: azul con un punto, sin pista.
              return (
                <div
                  key={`${row}-${col}`}
                  className="relative flex aspect-square items-center justify-center bg-[#dbeafe]"
                  aria-hidden
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                </div>
              )
            }
            const selectWord = () => {
              const first = cell.clues[0]
              if (first && onSelectWord) onSelectWord(first.wordId)
            }
            return (
              <button
                key={`${row}-${col}`}
                type="button"
                onClick={selectWord}
                className="relative aspect-square bg-[#dbeafe] hover:bg-[#bfdbfe]"
                aria-label={`Pista de la palabra ${cell.clues.map((x) => x.wordId + 1).join(' y ')}`}
              >
                {cell.clues.length === 1 ? (
                  <ClueContent clue={cell.clues[0].clue} direction={cell.clues[0].direction} />
                ) : (
                  // Dos preguntas partidas: arriba la vertical (▼),
                  // abajo la horizontal (▶), como en la captura original.
                  <div className="flex h-full w-full flex-col">
                    {[...cell.clues]
                      .sort((a, b) => (a.direction === 'down' ? 0 : 1) - (b.direction === 'down' ? 0 : 1))
                      .map((x) => (
                        <div key={x.wordId} className="min-h-0 flex-1">
                          <ClueContent clue={x.clue} direction={x.direction} />
                        </div>
                      ))}
                  </div>
                )}
              </button>
            )
          }
          const key = cellKey(row, col)
          const filled = game.filled[key]
          // Letra provisoria: gris con borde punteado, todavía sin
          // validar (no suma puntos). Tocar la casilla la devuelve
          // al mazo (lo maneja onSelectCell en App).
          const pendingLetter = (game.pending ?? {})[key]
          const isSelected = game.selectedCell?.row === row && game.selectedCell?.col === col
          const isDropTarget = dropTarget?.row === row && dropTarget?.col === col
          const inSelectedWord =
            game.selectedWordId !== null && cell.wordIds.includes(game.selectedWordId)
          return (
            <button
              key={key}
              type="button"
              data-cell="letter"
              data-row={row}
              data-col={col}
              onClick={() => onSelectCell(row, col)}
              className={`relative aspect-square text-xl font-black sm:text-2xl ${
                isDropTarget
                  ? 'bg-[#bfdbfe] ring-2 ring-inset ring-[#2a75bb]'
                  : isSelected
                    ? 'bg-[#fde68a]'
                    : inSelectedWord
                      ? 'bg-[#fef3c7]'
                      : 'bg-white'
              } ${
                pendingLetter
                  ? 'text-slate-400 ring-2 ring-inset ring-dashed ring-slate-400'
                  : filled
                    ? 'text-[#2563eb]'
                    : 'text-black'
              } hover:bg-[#fef3c7]`}
              aria-label={`Casilla fila ${row + 1}, columna ${col + 1}${
                pendingLetter ? `, letra provisoria ${pendingLetter} (tocá para devolverla)` : filled ? `, letra ${filled}` : ''
              }`}
            >
              {pendingLetter ?? filled ?? ''}
            </button>
          )
        }),
      )}
    </div>
  )
}
