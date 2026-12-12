import { cellKey, type Clue, type Direction, type Puzzle } from '../lib/crossword'
import type { GameState } from '../lib/game'

interface Props {
  game: GameState
  puzzle: Puzzle
  onSelectCell: (row: number, col: number) => void
}

/**
 * Tablero estilo escandinavo, como en la interfaz de referencia:
 * - Cada casilla es de LETRA (blanca) o de PISTA (azul). No hay
 *   casillas vacías: las posiciones que no son ni letra ni pista
 *   no se dibujan.
 * - La casilla de pista contiene LA pista de la palabra: el sprite
 *   solo (SIN nombre ni Nº) o un texto corto, con su flecha
 *   (▶ horizontal, ▼ vertical). Una casilla puede tener dos pistas
 *   (una por dirección), que se muestran partidas.
 * - La palabra seleccionada se resalta en amarillo.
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
      <span aria-hidden className="absolute bottom-0 right-0 text-[8px] leading-none text-slate-500">
        {arrow}
      </span>
    </span>
  )
}

export default function CrosswordBoard({ game, puzzle, onSelectCell }: Props) {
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
            return (
              <div
                key={`${row}-${col}`}
                className="relative aspect-square bg-[#dbeafe]"
                aria-label={`Pista de la palabra ${cell.clues.map((x) => x.wordId + 1).join(' y ')}`}
              >
                {cell.clues.length === 1 ? (
                  <ClueContent clue={cell.clues[0].clue} direction={cell.clues[0].direction} />
                ) : (
                  <div className="flex h-full w-full flex-col">
                    {cell.clues.map((x) => (
                      <div key={x.wordId} className="min-h-0 flex-1">
                        <ClueContent clue={x.clue} direction={x.direction} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          }
          const key = cellKey(row, col)
          const filled = game.filled[key]
          const isSelected = game.selectedCell?.row === row && game.selectedCell?.col === col
          const inSelectedWord =
            game.selectedWordId !== null && cell.wordIds.includes(game.selectedWordId)
          const isHinted = Boolean(game.hinted[key])
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectCell(row, col)}
              className={`relative aspect-square text-xl font-black sm:text-2xl ${
                isSelected ? 'bg-[#fde68a]' : inSelectedWord ? 'bg-[#fef3c7]' : 'bg-white'
              } ${isHinted ? 'text-blue-600' : 'text-black'} hover:bg-[#fef3c7]`}
              aria-label={`Casilla fila ${row + 1}, columna ${col + 1}${filled ? `, letra ${filled}` : ''}`}
            >
              {filled ?? ''}
            </button>
          )
        }),
      )}
    </div>
  )
}
