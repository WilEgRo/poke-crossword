import type { PointerEvent as ReactPointerEvent } from 'react'

interface Props {
  deck: string[]
  onPick: (letter: string, index: number) => void
  onDragStart: (letter: string, index: number, event: ReactPointerEvent) => void
  selectedIndex: number | null
  draggingIndex: number | null
  disabled: boolean
  plusUses: number
  onAddLetter: () => void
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
}: Props) {
  return (
    <div data-deck="true">
      <div className="flex items-center justify-center gap-2 sm:gap-2.5">
        {deck.map((letter, index) => {
          const isSelected = selectedIndex === index
          const isDragging = draggingIndex === index
          return (
            <button
              key={`${letter}-${index}`}
              type="button"
              disabled={disabled}
              onClick={() => onPick(letter, index)}
              onPointerDown={(event) => {
                if (disabled || event.button > 0) return
                onDragStart(letter, index, event)
              }}
              className={`flex h-12 w-12 touch-none items-center justify-center rounded-xl border-2 border-b-4 font-display text-2xl font-extrabold transition duration-100 active:translate-y-0.5 active:border-b-2 disabled:opacity-40 sm:h-14 sm:w-14 sm:text-3xl ${
                isSelected
                  ? 'border-[#2563EB] bg-[#EEF0FF] text-[#2563EB] ring-2 ring-[#2563EB]'
                  : 'border-[#111827] bg-white text-[#111827] hover:bg-[#F3F4F6]'
              } ${isDragging ? 'opacity-40' : ''}`}
              aria-label={`Letra ${letter} del mazo. Arrastrala a una casilla o tocá para seleccionarla.`}
            >
              {letter}
            </button>
          )
        })}
        <button
          type="button"
          disabled={disabled || plusUses <= 0}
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
