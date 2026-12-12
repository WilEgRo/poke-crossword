import { cellKey, type PlacedWord, type Puzzle } from '../lib/crossword'
import type { GameState } from '../lib/game'

interface Props {
  game: GameState
  puzzle: Puzzle
  onSelectCell: (row: number, col: number) => void
}

/**
 * Tablero estilo escandinavo, como en la interfaz de referencia:
 * - Una columna de pistas a la izquierda: sprite + nombre + N.º del
 *   Pokémon cuya palabra empieza en esa fila, o un texto corto de pista
 *   (TIPO ...) cuando la fila solo es cruzada por una palabra.
 * - Las celdas sin letra son azules, como las celdas de pista del original.
 * - La palabra seleccionada se resalta en amarillo.
 * Todo el código y los estilos son propios; solo la disposición
 * (columna de pistas + tablero + mazo) sigue la referencia.
 */
export default function CrosswordBoard({ game, puzzle, onSelectCell }: Props) {
  // Recortar el tablero al rectángulo que ocupan las palabras.
  let minRow = puzzle.size
  let maxRow = -1
  let minCol = puzzle.size
  let maxCol = -1
  for (const word of puzzle.words) {
    for (let i = 0; i < word.word.length; i++) {
      const r = word.direction === 'down' ? word.row + i : word.row
      const c = word.direction === 'across' ? word.col + i : word.col
      minRow = Math.min(minRow, r)
      maxRow = Math.max(maxRow, r)
      minCol = Math.min(minCol, c)
      maxCol = Math.max(maxCol, c)
    }
  }
  if (maxRow < 0) {
    minRow = 0
    maxRow = puzzle.size - 1
    minCol = 0
    maxCol = puzzle.size - 1
  }

  const rows: number[] = []
  for (let r = minRow; r <= maxRow; r++) rows.push(r)
  const cols: number[] = []
  for (let c = minCol; c <= maxCol; c++) cols.push(c)

  const wordStartingAtRow = (row: number): PlacedWord | undefined => {
    const starts = puzzle.words
      .filter((w) => w.row === row)
      .sort((a, b) => a.col - b.col)
    return starts[0]
  }

  const acrossWordInRow = (row: number): PlacedWord | undefined =>
    puzzle.words.find((w) => w.direction === 'across' && w.row === row)

  const clueForRow = (row: number): { text: string } | null => {
    const word = acrossWordInRow(row)
    if (!word) return null
    return { text: `TIPO\n${word.pokemon.types.join('/').toUpperCase()}` }
  }

  return (
    <div
      className="grid gap-[2px] border-2 border-slate-400 bg-slate-300"
      style={{ gridTemplateColumns: `repeat(${cols.length + 1}, minmax(0, 1fr))` }}
      role="grid"
      aria-label="Tablero de crucigrama"
    >
      {rows.map((row) => {
        const startWord = wordStartingAtRow(row)
        const textClue = !startWord ? clueForRow(row) : null
        return [
          // Columna de pistas (izquierda).
          <div
            key={`clue-${row}`}
            className="relative flex aspect-square flex-col items-center justify-center overflow-hidden bg-[#dbeafe] p-0.5 text-center"
          >
            {startWord ? (
              <>
                <img
                  src={startWord.pokemon.spriteUrl}
                  alt={startWord.pokemon.displayName}
                  width={40}
                  height={40}
                  loading="lazy"
                  className="h-7 w-7 object-contain sm:h-9 sm:w-9"
                />
                <span className="text-[7px] font-extrabold leading-tight text-slate-900 sm:text-[8px]">
                  {startWord.pokemon.displayName}
                  <br />N° {String(startWord.pokemon.id).padStart(3, '0')}
                </span>
                <span
                  aria-hidden
                  className={
                    startWord.direction === 'across'
                      ? 'absolute right-0 top-1/2 h-0 w-0 -translate-y-1/2 border-y-[5px] border-l-[6px] border-y-transparent border-l-slate-500'
                      : 'absolute bottom-0 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[5px] border-t-[6px] border-x-transparent border-t-slate-500'
                  }
                />
              </>
            ) : textClue ? (
              <span className="whitespace-pre-line text-[7px] font-extrabold leading-tight text-slate-900 sm:text-[9px]">
                {textClue.text}
              </span>
            ) : (
              <span aria-hidden />
            )}
          </div>,
          // Celdas de letras de la fila.
          ...cols.map((col) => {
            const cell = puzzle.cells[row]?.[col]
            if (!cell) {
              return (
                <div
                  key={`${row}-${col}`}
                  className="aspect-square bg-[#dbeafe]"
                  aria-hidden
                />
              )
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
                className={`relative aspect-square text-xl font-black sm:text-2xl ${
                  isSelected
                    ? 'bg-[#fde68a]'
                    : inSelectedWord
                      ? 'bg-[#fef3c7]'
                      : 'bg-white'
                } ${isHinted ? 'text-blue-600' : 'text-black'} hover:bg-[#fef3c7]`}
                aria-label={`Casilla fila ${row + 1}, columna ${col + 1}${filled ? `, letra ${filled}` : ''}`}
              >
                {filled ?? ''}
              </button>
            )
          }),
        ]
      })}
    </div>
  )
}
