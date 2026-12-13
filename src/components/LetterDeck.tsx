import type { PointerEvent as ReactPointerEvent } from 'react'

export interface DeckCardLock {
  kind: 'freeze' | 'web'
  hitsLeft: number
}

interface Props {
  deck: string[]
  onPick: (letter: string, index: number) => void
  onDragStart: (letter: string, index: number, event: ReactPointerEvent) => void
  selectedIndex: number | null
  draggingIndex: number | null
  disabled: boolean
  plusUses: number
  onAddLetter: () => void
  /** Cartas bloqueadas por Rayo Hielo o Telaraña (requieren 2 clics para liberar). */
  lockedCards?: Record<number, DeckCardLock>
  onTapLockedCard?: (index: number) => void
  /** Confusión: las cartas vibran. */
  confused?: boolean
  /** Parálisis: mazo bloqueado temporalmente por chispas eléctricas. */
  paralyzed?: boolean
}

export default function LetterDeck({
  deck,
  onPick,
  onDragStart,
  selectedIndex,
  draggingIndex,
  disabled,
  plusUses,
  onAddLetter,
  lockedCards = {},
  onTapLockedCard,
  confused = false,
  paralyzed = false,
}: Props) {
  return (
    <div data-deck="true" className="relative">
      {paralyzed && (
        <div className="mb-1.5 flex items-center justify-center gap-1.5 rounded-lg border-2 border-[#111827] bg-[#F59E0B] px-2.5 py-1 font-display text-xs font-extrabold text-[#111827]">
          <span>⚡</span> ¡Paralizado! Esperá un momento…
        </div>
      )}
      <div className="flex items-center justify-center gap-2 sm:gap-2.5">
        {deck.map((letter, index) => {
          const isSelected = selectedIndex === index
          const isDragging = draggingIndex === index
          const lock = lockedCards[index]
          const isLocked = !!lock && lock.hitsLeft > 0
          return (
            <button
              key={`${letter}-${index}`}
              type="button"
              disabled={disabled || paralyzed}
              onClick={() => {
                if (isLocked) {
                  onTapLockedCard?.(index)
                } else {
                  onPick(letter, index)
                }
              }}
              onPointerDown={(event) => {
                if (disabled || paralyzed || isLocked || event.button > 0) return
                onDragStart(letter, index, event)
              }}
              className={`relative flex h-12 w-12 touch-none items-center justify-center rounded-xl border-2 border-b-4 font-display text-2xl font-extrabold transition duration-100 active:translate-y-0.5 active:border-b-2 disabled:opacity-45 sm:h-14 sm:w-14 sm:text-3xl ${
                isLocked
                  ? lock.kind === 'freeze'
                    ? 'border-sky-600 bg-sky-100 text-sky-900 ring-2 ring-sky-400'
                    : 'border-lime-800 bg-lime-100 text-lime-950 ring-2 ring-lime-600'
                  : isSelected
                    ? 'border-[#2563EB] bg-[#EEF0FF] text-[#2563EB] ring-2 ring-[#2563EB]'
                    : 'border-[#111827] bg-white text-[#111827] hover:bg-[#F3F4F6]'
              } ${isDragging ? 'opacity-40' : ''} ${confused && !isLocked ? 'animate-pulse' : ''}`}
              aria-label={
                isLocked
                  ? `Carta ${letter} bloqueada (${lock.kind === 'freeze' ? 'hielo' : 'telaraña'}). Tocá ${lock.hitsLeft} veces para liberarla.`
                  : `Letra ${letter} del mazo.`
              }
            >
              {letter}
              {isLocked && (
                <span className="pointer-events-none absolute -right-1.5 -top-2 rounded-full border border-[#111827] bg-white px-1 font-mono text-[9px] font-black text-[#111827] shadow">
                  {lock.kind === 'freeze' ? `❄️${lock.hitsLeft}` : `🕸️${lock.hitsLeft}`}
                </span>
              )}
            </button>
          )
        })}
        <button
          type="button"
          disabled={disabled || paralyzed || plusUses <= 0}
          onClick={onAddLetter}
          className="relative flex h-12 w-12 items-center justify-center rounded-xl border-2 border-b-4 border-[#111827] bg-[#F3F4F6] font-display text-2xl font-extrabold text-[#111827] transition duration-100 hover:bg-[#E5E7EB] active:translate-y-0.5 active:border-b-2 disabled:opacity-40 sm:h-14 sm:w-14"
          aria-label="Agregar una letra al mazo"
        >
          +
          <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-[#2563EB] font-mono text-[10px] font-bold text-white">
            {plusUses}
          </span>
        </button>
      </div>
    </div>
  )
}
