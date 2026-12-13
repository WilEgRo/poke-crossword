import { useState } from 'react'
import { cellKey, type Clue, type Direction, type PhotoBlock, type Puzzle } from '../lib/crossword'
import type { GameState } from '../lib/game'
import type { TargetPokemon, TargetVisibility } from '../lib/pokedex'

interface Props {
  game: GameState
  puzzle: Puzzle
  onSelectCell: (row: number, col: number) => void
  onSelectWord?: (id: number) => void
  dropTarget?: { row: number; col: number } | null
  targetPokemon?: TargetPokemon
  targetVisibility?: TargetVisibility
  onClickTarget?: () => void
  /** Porcentaje de vida (0–100) del Pokémon salvaje de la 4ª esquina. */
  targetHpPct?: number
  /** true brevemente cuando el compañero golpea al Pokémon salvaje. */
  targetHit?: boolean
  /** Celdas tapadas por Pantalla de Humo (se despejan frotando con mouse/dedo). */
  smokeCells?: Set<string>
  onWipeSmoke?: (key: string) => void
  /** Celdas vacías tapadas por Avalancha (clic para romper la roca). */
  rockCells?: Set<string>
  onClearRock?: (key: string) => void
  /** Sueño activo: cantidad de toques restantes en "¡Despertar!". */
  sleepTapsLeft?: number
  onWakeTap?: () => void
}

interface ZoomedClueCell {
  row: number
  col: number
  clues: Array<{ wordId: number; clue: Clue; direction: Direction }>
}

function ClueContent({ clue, direction, compact = false }: { clue: Clue; direction: Direction; compact?: boolean }) {
  const arrow = direction === 'across' ? '▶' : '▼'
  return (
    <span className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-0.5">
      {clue.kind === 'sprite' && clue.spriteUrl ? (
        <img
          src={clue.spriteUrl}
          alt="Pista: sprite del Pokémon"
          width={44}
          height={44}
          loading="lazy"
          className={
            compact
              ? 'h-4 w-4 object-contain sm:h-6 sm:w-6 md:h-7 md:w-7'
              : 'h-7 w-7 object-contain sm:h-10 sm:w-10 md:h-11 md:w-11'
          }
        />
      ) : (
        <span
          className={`whitespace-pre-line text-center font-bold leading-[1.05] text-[#111827] ${
            compact
              ? 'text-[5.5px] sm:text-[7.5px] md:text-[8.5px]'
              : 'text-[6.5px] sm:text-[9px] md:text-[10px]'
          }`}
        >
          {clue.text}
        </span>
      )}
      {clue.pattern && !compact ? (
        <span className="max-w-full truncate font-mono text-[5.5px] font-semibold leading-none tracking-tighter text-[#4B5563] sm:text-[8px]">
          {clue.pattern}
        </span>
      ) : null}
      <span
        aria-hidden
        className="absolute bottom-0 right-0.5 text-[7px] font-black leading-none text-[#111827] sm:text-[9px]"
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
      className={`relative block overflow-hidden rounded-full border border-[#111827] bg-white shadow ${
        small ? 'h-3.5 w-3.5 sm:h-4 sm:w-4' : 'h-4 w-4 sm:h-5 sm:w-5'
      }`}
    >
      <span className="absolute inset-x-0 top-0 h-1/2 bg-[#E30613]" />
      <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-[#111827]" />
      <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#111827] bg-white" />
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
  targetHpPct = 100,
  targetHit = false,
}: {
  block: PhotoBlock
  selected: boolean
  onSelect: () => void
  gridRow: string
  gridColumn: string
  targetPokemon?: TargetPokemon
  targetVisibility?: TargetVisibility
  onClickTarget?: () => void
  targetHpPct?: number
  targetHit?: boolean
}) {
  if (block.decorative) {
    const isSmall = block.colSpan <= 2
    if (targetPokemon) {
      const visibility = targetVisibility ?? 'unseen'
      const isSilhouette = visibility === 'unseen'
      const isCaught = visibility === 'caught'
      const hpBarColor =
        targetHpPct > 50 ? 'bg-emerald-500' : targetHpPct > 20 ? 'bg-[#F59E0B]' : 'bg-[#E30613]'
      return (
        <button
          type="button"
          onClick={onClickTarget}
          style={{ gridRow, gridColumn }}
          className={`group relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-1.5 transition ${
            targetHit ? 'ring-4 ring-inset ring-[#E30613] brightness-125' : ''
          } ${
            isSilhouette
              ? 'bg-[#F3F4F6] hover:bg-[#E5E7EB]'
              : 'bg-[#111827] hover:brightness-110'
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
            className={`h-[82%] w-full object-contain transition-transform duration-150 group-hover:scale-105 ${
              isSilhouette
                ? 'brightness-0 contrast-200'
                : 'drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]'
            }`}
          />
          {isSilhouette && (
            <span
              aria-hidden
              className="pointer-events-none absolute right-1 top-1 rounded-full bg-[#111827] px-1.5 text-[10px] font-black text-[#F59E0B] sm:text-xs"
            >
              ?
            </span>
          )}
          {isCaught && (
            <span className="pointer-events-none absolute right-1 top-1">
              <PokeballBadge small={isSmall} />
            </span>
          )}
          {targetPokemon.isShiny && !isSilhouette && (
            <span
              title="¡Pokémon Shiny!"
              className="pointer-events-none absolute left-1 top-1 rounded-full bg-[#F59E0B] px-1 text-[9px] font-black text-[#111827] shadow"
            >
              ✨
            </span>
          )}
          {/* Barra de PS (vida) del Pokémon salvaje en la 4ª esquina */}
          <div className="pointer-events-none absolute inset-x-1.5 bottom-1">
            <div className="h-2 w-full overflow-hidden rounded-full border border-[#111827] bg-white/90">
              <div
                className={`h-full transition-all duration-300 ${hpBarColor}`}
                style={{ width: `${targetHpPct}%` }}
              />
            </div>
          </div>
        </button>
      )
    }
    return (
      <div
        style={{ gridRow, gridColumn }}
        className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#111827] p-1.5"
        aria-label="PokéGrama"
      >
        <span
          aria-hidden
          className={`relative block overflow-hidden rounded-full border-2 border-white bg-white shadow ${
            isSmall ? 'h-8 w-8 sm:h-10 sm:w-10' : 'h-11 w-11 sm:h-14 sm:w-14'
          }`}
        >
          <span className="absolute inset-x-0 top-0 h-1/2 bg-[#E30613]" />
          <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#111827]" />
          <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#111827] bg-white" />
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
      className={`group relative flex h-full w-full items-center justify-center overflow-hidden bg-[#111827] p-1.5 transition ${
        selected ? 'ring-2 ring-inset ring-[#2563EB]' : 'hover:brightness-110'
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
        className="h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] transition-transform duration-150 group-hover:scale-105"
      />
      {isDown ? (
        <span
          aria-hidden
          style={{ left: `${arrowLeftPct}%` }}
          className="pointer-events-none absolute bottom-0 -translate-x-1/2 text-xs font-black leading-none text-[#E30613] drop-shadow sm:text-sm"
        >
          ▼
        </span>
      ) : (
        <span
          aria-hidden
          style={{ top: `${arrowTopPct}%` }}
          className="pointer-events-none absolute right-0.5 -translate-y-1/2 text-xs font-black leading-none text-[#E30613] drop-shadow sm:text-sm"
        >
          ▶
        </span>
      )}
    </button>
  )
}

/** Orden estándar de pistas partidas: arriba horizontal (▶), abajo vertical (▼). */
function sortSplitClues<T extends { direction: Direction }>(clues: T[]): T[] {
  return [...clues].sort((a, b) => (a.direction === 'across' ? 0 : 1) - (b.direction === 'across' ? 0 : 1))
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
  targetHpPct = 100,
  targetHit = false,
  smokeCells,
  onWipeSmoke,
  rockCells,
  onClearRock,
  sleepTapsLeft = 0,
  onWakeTap,
}: Props) {
  const [zoomedClue, setZoomedClue] = useState<ZoomedClueCell | null>(null)

  const { minRow, maxRow, minCol, maxCol } = puzzle.bounds
  const rows: number[] = []
  for (let r = minRow; r <= maxRow; r++) rows.push(r)
  const cols: number[] = []
  for (let c = minCol; c <= maxCol; c++) cols.push(c)

  const photoBlocks = puzzle.photoBlocks ?? []

  // Bordes gruesos en negro carbón al final de cada palabra y borde azul sutil al inicio.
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
    <div className="relative">
      <div
        className="mx-auto grid w-full max-w-[680px] gap-px rounded-lg border-2 border-[#111827] bg-[#111827] p-0.5 shadow-lg select-none"
        style={{
          gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows.length}, minmax(0, 1fr))`,
        }}
        role="grid"
        aria-label="Tablero de PokéGrama"
      >
        {photoBlocks.map((block) => (
          <PhotoBlockCard
            key={`photo-${block.id}`}
            block={block}
            selected={game.selectedWordId === block.wordId}
            onSelect={() => {
              setZoomedClue(null)
              onSelectWord?.(block.wordId)
            }}
            gridRow={`${block.row - minRow + 1} / span ${block.rowSpan}`}
            gridColumn={`${block.col - minCol + 1} / span ${block.colSpan}`}
            targetPokemon={block.decorative ? targetPokemon : undefined}
            targetVisibility={block.decorative ? targetVisibility : undefined}
            onClickTarget={block.decorative ? onClickTarget : undefined}
            targetHpPct={block.decorative ? targetHpPct : undefined}
            targetHit={block.decorative ? targetHit : undefined}
          />
        ))}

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
                  className="aspect-square bg-[#111827]"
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
                    className="aspect-square bg-[#111827]"
                  />
                )
              }
              const orderedClues = sortSplitClues(cell.clues)
              const isActiveClue = orderedClues.some((c) => c.wordId === game.selectedWordId)
              const openZoom = (wordId: number) => {
                onSelectWord?.(wordId)
                setZoomedClue({ row, col, clues: orderedClues })
              }

              if (orderedClues.length === 1) {
                const only = orderedClues[0]
                return (
                  <button
                    key={`${row}-${col}`}
                    type="button"
                    style={posStyle}
                    onClick={() => openZoom(only.wordId)}
                    className={`relative aspect-square transition duration-100 ${
                      isActiveClue
                        ? 'z-10 scale-105 bg-[#D1D5DB] shadow-md ring-2 ring-inset ring-[#2563EB]'
                        : 'bg-[#E5E7EB] hover:bg-[#D1D5DB]'
                    }`}
                    aria-label={`Pista de la palabra ${only.wordId + 1} (tocar para ampliar)`}
                  >
                    <ClueContent clue={only.clue} direction={only.direction} />
                  </button>
                )
              }

              // Dos pistas en la misma casilla: arriba a la derecha (▶), abajo hacia abajo (▼).
              return (
                <div
                  key={`${row}-${col}`}
                  style={posStyle}
                  className={`relative flex aspect-square flex-col divide-y divide-[#111827]/40 transition duration-100 ${
                    isActiveClue
                      ? 'z-10 scale-105 bg-[#D1D5DB] shadow-md ring-2 ring-inset ring-[#2563EB]'
                      : 'bg-[#E5E7EB]'
                  }`}
                >
                  {orderedClues.map((x) => (
                    <button
                      key={x.wordId}
                      type="button"
                      onClick={() => openZoom(x.wordId)}
                      className="min-h-0 w-full flex-1 hover:bg-[#D1D5DB]"
                      aria-label={`Pista ${x.direction === 'across' ? 'horizontal' : 'vertical'} (tocar para ampliar)`}
                    >
                      <ClueContent clue={x.clue} direction={x.direction} compact />
                    </button>
                  ))}
                </div>
              )
            }

            const key = cellKey(row, col)
            const hasSmoke = smokeCells?.has(key) ?? false
            const hasRock = rockCells?.has(key) ?? false
            const filled = game.filled[key]
            const pendingLetter = (game.pending ?? {})[key]
            const isSelected = game.selectedCell?.row === row && game.selectedCell?.col === col
            const isDropTarget = dropTarget?.row === row && dropTarget?.col === col
            const inSelectedWord =
              game.selectedWordId !== null && cell.wordIds.includes(game.selectedWordId)

            const sepClasses = [
              endAcross.has(key) ? 'border-r-[3px] border-r-[#111827]' : '',
              endDown.has(key) ? 'border-b-[3px] border-b-[#111827]' : '',
              startAcross.has(key) ? 'border-l-2 border-l-[#4B5563]' : '',
              startDown.has(key) ? 'border-t-2 border-t-[#4B5563]' : '',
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
                onPointerEnter={() => {
                  if (hasSmoke) onWipeSmoke?.(key)
                }}
                onPointerMove={() => {
                  if (hasSmoke) onWipeSmoke?.(key)
                }}
                onClick={() => {
                  if (hasSmoke) {
                    onWipeSmoke?.(key)
                    return
                  }
                  if (hasRock) {
                    onClearRock?.(key)
                    return
                  }
                  setZoomedClue(null)
                  onSelectCell(row, col)
                }}
                className={`relative aspect-square font-display text-base font-extrabold sm:text-xl md:text-2xl ${sepClasses} ${
                  isDropTarget
                    ? 'bg-[#DBEAFE] ring-2 ring-inset ring-[#2563EB]'
                    : isSelected
                      ? 'bg-[#DBEAFE] ring-2 ring-inset ring-[#2563EB]'
                      : inSelectedWord
                        ? 'bg-[#EEF0FF]'
                        : 'bg-white'
                } ${
                  pendingLetter
                    ? 'text-[#4B5563] ring-2 ring-inset ring-dashed ring-[#6B7280]'
                    : filled
                      ? 'text-[#2563EB]'
                      : 'text-[#111827]'
                } hover:bg-[#EEF0FF]`}
                aria-label={`Casilla fila ${row + 1}, columna ${col + 1}${
                  hasSmoke
                    ? ', cubierta por humo (frotá para despejar)'
                    : hasRock
                      ? ', tapada por roca (tocá para romper)'
                      : pendingLetter
                        ? `, letra provisoria ${pendingLetter} (tocá para devolverla)`
                        : filled
                          ? `, letra ${filled}`
                          : ''
                }`}
              >
                {cell.number !== undefined ? (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-0.5 top-0 font-mono text-[7px] font-semibold leading-none text-[#6B7280] sm:text-[9px]"
                  >
                    {cell.number}
                  </span>
                ) : null}
                {pendingLetter ?? filled ?? ''}
                {hasSmoke && (
                  <span
                    aria-hidden
                    className="absolute inset-0 z-20 flex items-center justify-center bg-[#111827]/90 text-xs text-white/70 backdrop-blur-xs"
                  >
                    🌫️
                  </span>
                )}
                {hasRock && !hasSmoke && (
                  <span
                    aria-hidden
                    className="absolute inset-0 z-20 flex items-center justify-center bg-stone-700/90 text-sm text-white"
                  >
                    🪨
                  </span>
                )}
              </button>
            )
          }),
        )}
      </div>

      {/* Capa de Sueño (párpados oscuros + botón ¡Despertar! 3 veces) */}
      {sleepTapsLeft > 0 && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center rounded-lg bg-[#111827]/90 p-4 text-center backdrop-blur-xs">
          <p className="font-display text-lg font-extrabold text-white">💤 ¡Te estás durmiendo!</p>
          <p className="mt-1 text-xs text-[#D1D5DB]">Tocá el botón rápido para despejar el tablero</p>
          <button
            type="button"
            onClick={onWakeTap}
            className="mt-3 rounded-xl border-2 border-b-4 border-white bg-[#F59E0B] px-6 py-3 font-display text-base font-extrabold text-[#111827] shadow-lg transition hover:brightness-110 active:translate-y-0.5"
          >
            ¡Despertar! ({sleepTapsLeft})
          </button>
        </div>
      )}

      {/* Vista ampliada de la pista al hacer clic */}
      {zoomedClue && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#111827]/60 p-4 backdrop-blur-[2px]"
          onClick={() => setZoomedClue(null)}
          role="dialog"
          aria-label="Pista ampliada"
        >
          <div
            className="w-full max-w-xs overflow-hidden rounded-2xl border-2 border-[#111827] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="divide-y-2 divide-[#111827]/15">
              {zoomedClue.clues.map((item) => {
                const isAcross = item.direction === 'across'
                const word = puzzle.words.find((w) => w.id === item.wordId)
                const isSelected = game.selectedWordId === item.wordId
                return (
                  <button
                    key={item.wordId}
                    type="button"
                    onClick={() => {
                      onSelectWord?.(item.wordId)
                      setZoomedClue(null)
                    }}
                    className={`flex w-full flex-col items-center gap-2 p-4 text-center transition hover:bg-[#F3F4F6] ${
                      isSelected ? 'bg-[#EEF0FF]' : 'bg-white'
                    }`}
                  >
                    <span className="rounded-full bg-[#111827] px-3 py-0.5 font-display text-[11px] font-bold text-white">
                      {isAcross ? '▶ Horizontal (derecha)' : '▼ Vertical (abajo)'}
                      {word ? ` · ${word.word.length} letras` : ''}
                    </span>
                    {item.clue.kind === 'sprite' && item.clue.spriteUrl ? (
                      <img
                        src={item.clue.spriteUrl}
                        alt="Pista: sprite del Pokémon"
                        className="h-24 w-24 object-contain drop-shadow"
                      />
                    ) : (
                      <p className="whitespace-pre-line font-display text-lg font-extrabold leading-snug text-[#111827]">
                        {item.clue.text}
                      </p>
                    )}
                    {item.clue.pattern ? (
                      <span className="rounded bg-[#F3F4F6] px-2.5 py-0.5 font-mono text-sm font-bold tracking-widest text-[#111827]">
                        {item.clue.pattern}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
            <button
              type="button"
              onClick={() => setZoomedClue(null)}
              className="w-full bg-[#111827] py-2.5 font-display text-xs font-bold uppercase tracking-wider text-white hover:bg-slate-800"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
