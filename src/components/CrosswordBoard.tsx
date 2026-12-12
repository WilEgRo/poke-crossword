import { cellKey, type Puzzle } from '../lib/crossword'
import type { GameState } from '../lib/game'

interface Props {
  game: GameState
  puzzle: Puzzle
  onSelectCell: (row: number, col: number) => void
}

export default function CrosswordBoard({ game, puzzle, onSelectCell }: Props) {
  return (
    <div
      className="inline-grid gap-[2px] rounded-xl bg-slate-300 p-2 shadow"
      style={{ gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))` }}
      role="grid"
      aria-label="Tablero de crucigrama"
    >
      {puzzle.cells.map((rowCells, row) =>
        rowCells.map((cell, col) => {
          if (!cell) {
            return <div key={`${row}-${col}`} className="aspect-square w-7 bg-slate-100 sm:w-9" />
          }
          const key = cellKey(row, col)
          const filled = game.filled[key]
          const isSelected =
            game.selectedCell?.row === row && game.selectedCell?.col === col
          const inSelectedWord =
            game.selectedWordId !== null && cell.wordIds.includes(game.selectedWordId)
          const isHinted = Boolean(game.hinted[key])
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectCell(row, col)}
              className={`relative aspect-square w-7 text-sm font-bold sm:w-9 sm:text-base ${
                isSelected
                  ? 'bg-yellow-300'
                  : inSelectedWord
                    ? 'bg-yellow-100'
                    : 'bg-white'
              } ${isHinted ? 'text-blue-600' : 'text-slate-800'} border border-slate-300 hover:bg-yellow-200`}
              aria-label={`Casilla fila ${row + 1}, columna ${col + 1}${filled ? `, letra ${filled}` : ''}`}
            >
              {cell.number !== undefined && (
                <span className="absolute left-0.5 top-0 text-[8px] font-semibold text-slate-500 sm:text-[10px]">
                  {cell.number}
                </span>
              )}
              {filled ?? ''}
            </button>
          )
        }),
      )}
    </div>
  )
}
