import { cellKey, type Clue, type Direction, type PhotoBlock, type Puzzle } from '../lib/crossword'
import type { GameState } from '../lib/game'
import type { TargetPokemon, TargetVisibility } from '../lib/pokedex'

interface Props {
  game: GameState
  puzzle: Puzzle
  onSelectCell: (row: number, col: number) => void
  onSelectWord?: (id: number) => void
  /** Casilla que está debajo del puntero mientras se arrastra una carta. */
  dropTarget?: { row: number; col: number } | null
  /** Pokémon salvaje objetivo de la 4ª esquina y su estado en la Pokédex. */
  targetPokemon?: TargetPokemon
  targetVisibility?: TargetVisibility
  onClickTarget?: () => void
}

function ClueContent({ clue, direction, compact = false }: { clue: Clue; direction: Direction; compact?: boolean }) {
  const arrow = direction === 'across' ? '▶' : '▼'
  return (
    <span className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-0.5">
      {clue.kind === 'sprite' && clue.spriteUrl ? (
        <img
          src={clue.spriteUrl}
          alt="Pista: sprite del Pokémon"
          width={36}
          height={36}
          loading="lazy"
          className={compact ? 'h-4 w-4 object-contain sm:h-5 sm:w-5' : 'h-7 w-7 object-contain sm:h-9 sm:w-9'}
        />
      ) : (
        <span
          className={`whitespace-pre-line text-center font-extrabold leading-[1.05] text-slate-900 ${
            compact ? 'text-[5.5px] sm:text-[7px]' : 'text-[6.5px] sm:text-[8px]'
          }`}
        >
          {clue.text}
        </span>
      )}
      {clue.pattern && !compact ? (
        <span className="max-w-full truncate font-mono text-[5.5px] font-bold leading-none tracking-tighter text-slate-800 sm:text-[7px]">
          {clue.pattern}
        </span>
      ) : null}
      <span
        aria-hidden
        className="absolute bottom-0 right-0.5 text-[7px] font-black leading-none text-slate-800"
      >
        {arrow}
      </span>
    </span>
  )
}

function PokeballBadge({ small = false }: { small?: boolean }) {
  return (
    <span
      title="Ya atrapado en tu Pokédex"
      aria-label="Ya atrapado"
      className={`relative block overflow-hidden rounded-full border border-slate-900 bg-white shadow ${
        small ? 'h-3.5 w-3.5' : 'h-4 w-4'
      }`}
    >
      <span className="absolute inset-x-0 top-0 h-1/2 bg-[#e30613]" />
      <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-slate-900" />
      <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-900 bg-white" />
    </span>
  )
}

function PhotoBlockCard({
  block,
  selected,
  onSelect,
  gridRow,
  gridColumn,
  targetPokemon,
  targetVisibility,
  onClickTarget,
}: {
  block: PhotoBlock
  selected: boolean
  onSelect: () => void
  gridRow: string
  gridColumn: string
  targetPokemon?: TargetPokemon
  targetVisibility?: TargetVisibility
  onClickTarget?: () => void
}) {
  if (block.decorative) {
    const isSmall = block.colSpan <= 2
    if (targetPokemon) {
      const visibility = targetVisibility ?? 'unseen'
      const isSilhouette = visibility === 'unseen'
      const isCaught = visibility === 'caught'
      return (
        <button
          type="button"
          onClick={onClickTarget}
          style={{ gridRow, gridColumn }}
          className={`group relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-1.5 transition ${
            isSilhouette
              ? 'bg-gradient-to-br from-sky-200 via-blue-100 to-indigo-200 hover:brightness-95'
              : 'bg-gradient-to-br from-emerald-900 via-slate-900 to-teal-950 hover:brightness-110'
          }`}
          aria-label={
            isSilhouette
              ? 'Pokémon salvaje desconocido: completá el crucigrama para intentar atraparlo'
              : `Pokémon salvaje objetivo: ${targetPokemon.displayName}${isCaught ? ' (ya atrapado)' : ''}`
          }
          title={
            isSilhouette
              ? '¿Quién es ese Pokémon? Completá el crucigrama para atraparlo'
              : `${targetPokemon.displayName}${isCaught ? ' · Ya atrapado' : ' · Aún sin atrapar'}`
          }
        >
          <img
            src={targetPokemon.artworkUrl}
            onError={(e) => {
              const img = e.currentTarget
              if (img.src !== targetPokemon.spriteUrl) img.src = targetPokemon.spriteUrl
            }}
            alt={isSilhouette ? 'Silueta de Pokémon salvaje' : targetPokemon.displayName}
            loading="lazy"
            className={`h-full w-full object-contain transition-transform group-hover:scale-105 ${
              isSilhouette
                ? 'brightness-0 contrast-200 drop-shadow-[0_2px_4px_rgba(15,23,42,0.35)]'
                : 'drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]'
            }`}
          />
          {isSilhouette && (
            <span
              aria-hidden
              className="pointer-events-none absolute right-1 top-0.5 rounded-full bg-slate-900/75 px-1 text-[9px] font-black text-amber-300"
            >
              ?
            </span>
          )}
          {isCaught && (
            <span className="pointer-events-none absolute right-1 top-1">
              <PokeballBadge small={isSmall} />
            </span>
          )}
          {!isSmall && (
            <span
              className={`pointer-events-none absolute bottom-0.5 rounded px-1 text-[7px] font-black uppercase tracking-wider ${
                isSilhouette ? 'bg-slate-900/70 text-white' : 'bg-black/55 text-emerald-200'
              }`}
            >
              {isSilhouette ? 'Atrapar' : targetPokemon.displayName}
            </span>
          )}
        </button>
      )
    }
    return (
      <div
        style={{ gridRow, gridColumn }}
        className="relative flex h-full w-full flex-col items-center justify-center gap-0.5 overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-sky-950 p-1.5"
        aria-label="Poké Cruci"
      >
        <span
          aria-hidden
          className={`relative block overflow-hidden rounded-full border-2 border-slate-950 bg-white shadow-md ${
            isSmall ? 'h-8 w-8 sm:h-9 sm:w-9' : 'h-11 w-11 sm:h-12 sm:w-12'
          }`}
        >
          <span className="absolute inset-x-0 top-0 h-1/2 bg-[#e30613]" />
          <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-slate-950" />
          <span
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-950 bg-white ${
              isSmall ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'
            }`}
          />
        </span>
      </div>
    )
  }

  const isDown = block.direction === 'down'
  const arrowLeftPct = ((block.arrowCol - block.col + 0.5) / block.colSpan) * 100
  const arrowTopPct = ((block.arrowRow - block.row + 0.5) / block.rowSpan) * 100
  return (
    <button
      type="button"
      onClick={onSelect}
      style={{ gridRow, gridColumn }}
      className={`group relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-sky-950 p-1.5 transition ${
        selected ? 'ring-2 ring-inset ring-sky-400' : 'hover:brightness-110'
      }`}
      aria-label={`Pista protagonista (${isDown ? 'vertical' : 'horizontal'})`}
    >
      <img
        src={block.artworkUrl}
        onError={(e) => {
          const img = e.currentTarget
          if (img.src !== block.spriteUrl) img.src = block.spriteUrl
        }}
        alt="Pokémon protagonista"
        loading="lazy"
        className="h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] transition-transform group-hover:scale-105"
      />
      {/* Flecha alineada exactamente con la primera casilla de la palabra protagonista */}
      {isDown ? (
        <span
          aria-hidden
          style={{ left: `${arrowLeftPct}%` }}
          className="pointer-events-none absolute bottom-0 -translate-x-1/2 text-[11px] font-black leading-none text-pink-500 drop-shadow"
        >
          ▼
        </span>
      ) : (
        <span
          aria-hidden
          style={{ top: `${arrowTopPct}%` }}
          className="pointer-events-none absolute right-0.5 -translate-y-1/2 text-[11px] font-black leading-none text-pink-500 drop-shadow"
        >
          ▶
        </span>
      )}
    </button>
  )
}

export default function CrosswordBoard({
  game,
  puzzle,
  onSelectCell,
  onSelectWord,
  dropTarget,
  targetPokemon,
  targetVisibility,
  onClickTarget,
}: Props) {
  const { minRow, maxRow, minCol, maxCol } = puzzle.bounds
  const rows: number[] = []
  for (let r = minRow; r <= maxRow; r++) rows.push(r)
  const cols: number[] = []
  for (let c = minCol; c <= maxCol; c++) cols.push(c)

  const photoBlocks = puzzle.photoBlocks ?? []

  // Conjuntos para marcar con bordes gruesos dónde termina cada palabra
  // y dónde empieza, para que se distinga con total claridad cada tramo.
  const endAcross = new Set<string>()
  const endDown = new Set<string>()
  const startAcross = new Set<string>()
  const startDown = new Set<string>()
  for (const w of puzzle.words) {
    if (w.direction === 'across') {
      startAcross.add(cellKey(w.row, w.col))
      endAcross.add(cellKey(w.row, w.col + w.word.length - 1))
    } else {
      startDown.add(cellKey(w.row, w.col))
      endDown.add(cellKey(w.row + w.word.length - 1, w.col))
    }
  }

  return (
    <div
      className="grid gap-[1.5px] border-2 border-slate-800 bg-slate-500 shadow-sm"
      style={{
        gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${rows.length}, minmax(0, 1fr))`,
      }}
      role="grid"
      aria-label="Tablero de Autodefinido Pokémon"
    >
      {/* Bloques grandes de artwork oficial (3x3 o 2x2) + 4ª esquina objetivo */}
      {photoBlocks.map((block) => (
        <PhotoBlockCard
          key={`photo-${block.id}`}
          block={block}
          selected={game.selectedWordId === block.wordId}
          onSelect={() => onSelectWord?.(block.wordId)}
          gridRow={`${block.row - minRow + 1} / span ${block.rowSpan}`}
          gridColumn={`${block.col - minCol + 1} / span ${block.colSpan}`}
          targetPokemon={block.decorative ? targetPokemon : undefined}
          targetVisibility={block.decorative ? targetVisibility : undefined}
          onClickTarget={block.decorative ? onClickTarget : undefined}
        />
      ))}

      {/* Celdas individuales (letras, pistas y casillas bloqueadas oscuras) */}
      {rows.map((row) =>
        cols.map((col) => {
          const cell = puzzle.cells[row]?.[col]
          if (cell?.type === 'photo') return null

          const posStyle = {
            gridRow: row - minRow + 1,
            gridColumn: col - minCol + 1,
          }

          if (!cell) {
            return (
              <div
                key={`${row}-${col}`}
                style={posStyle}
                aria-hidden
                className="aspect-square bg-slate-800"
              />
            )
          }

          if (cell.type === 'clue') {
            if (cell.clues.length === 0) {
              return (
                <div
                  key={`${row}-${col}`}
                  style={posStyle}
                  aria-hidden
                  className="aspect-square bg-slate-800"
                />
              )
            }
            const selectWord = () => {
              const first = cell.clues[0]
              if (first && onSelectWord) onSelectWord(first.wordId)
            }
            const isActiveClue = cell.clues.some((c) => c.wordId === game.selectedWordId)
            return (
              <button
                key={`${row}-${col}`}
                type="button"
                style={posStyle}
                onClick={selectWord}
                className={`relative aspect-square transition ${
                  isActiveClue
                    ? 'bg-[#a3e635] ring-2 ring-inset ring-slate-900'
                    : 'bg-[#bef264] hover:bg-[#a3e635]'
                }`}
                aria-label={`Pista de la palabra ${cell.clues.map((x) => x.wordId + 1).join(' y ')}`}
              >
                {cell.clues.length === 1 ? (
                  <ClueContent clue={cell.clues[0].clue} direction={cell.clues[0].direction} />
                ) : (
                  <div className="flex h-full w-full flex-col divide-y divide-slate-800/40">
                    {[...cell.clues]
                      .sort((a, b) => (a.direction === 'down' ? 0 : 1) - (b.direction === 'down' ? 0 : 1))
                      .map((x) => (
                        <div key={x.wordId} className="min-h-0 flex-1">
                          <ClueContent clue={x.clue} direction={x.direction} compact />
                        </div>
                      ))}
                  </div>
                )}
              </button>
            )
          }

          const key = cellKey(row, col)
          const filled = game.filled[key]
          const pendingLetter = (game.pending ?? {})[key]
          const isSelected = game.selectedCell?.row === row && game.selectedCell?.col === col
          const isDropTarget = dropTarget?.row === row && dropTarget?.col === col
          const inSelectedWord =
            game.selectedWordId !== null && cell.wordIds.includes(game.selectedWordId)

          const sepClasses = [
            endAcross.has(key) ? 'border-r-[3px] border-r-slate-900' : '',
            endDown.has(key) ? 'border-b-[3px] border-b-slate-900' : '',
            startAcross.has(key) ? 'border-l-2 border-l-lime-700' : '',
            startDown.has(key) ? 'border-t-2 border-t-lime-700' : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <button
              key={key}
              type="button"
              style={posStyle}
              data-cell="letter"
              data-row={row}
              data-col={col}
              onClick={() => onSelectCell(row, col)}
              className={`relative aspect-square text-lg font-black sm:text-xl ${sepClasses} ${
                isDropTarget
                  ? 'bg-[#bfdbfe] ring-2 ring-inset ring-[#2a75bb]'
                  : isSelected
                    ? 'bg-sky-200 ring-2 ring-inset ring-[#2a75bb]'
                    : inSelectedWord
                      ? 'bg-sky-50'
                      : 'bg-white'
              } ${
                pendingLetter
                  ? 'text-slate-500 ring-2 ring-inset ring-dashed ring-slate-400'
                  : filled
                    ? 'text-[#1d4ed8]'
                    : 'text-black'
              } hover:bg-sky-50`}
              aria-label={`Casilla fila ${row + 1}, columna ${col + 1}${
                pendingLetter
                  ? `, letra provisoria ${pendingLetter} (tocá para devolverla)`
                  : filled
                    ? `, letra ${filled}`
                    : ''
              }`}
            >
              {cell.number !== undefined ? (
                <span
                  aria-hidden
                  className="pointer-events-none absolute left-0.5 top-0 text-[7px] font-bold leading-none text-slate-400"
                >
                  {cell.number}
                </span>
              ) : null}
              {pendingLetter ?? filled ?? ''}
            </button>
          )
        }),
      )}
    </div>
  )
}
