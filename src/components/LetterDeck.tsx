import type { PointerEvent as ReactPointerEvent } from 'react'

interface Props {
  deck: string[]
  /** Tocar una carta la selecciona (después se toca una casilla). */
  onPick: (letter: string, index: number) => void
  /** Empezar a arrastrar una carta (puntero o táctil). */
  onDragStart: (letter: string, index: number, event: ReactPointerEvent) => void
  /** Carta seleccionada por toque, si hay. */
  selectedIndex: number | null
  /** Carta que se está arrastrando, si hay. */
  draggingIndex: number | null
  disabled: boolean
  plusUses: number
  onAddLetter: () => void
}

/**
 * Mazo de exactamente 5 cartas, como en la referencia: fichas beige
 * tipo Scrabble, con borde y sombra, más una ficha azul con "+"
 * (1 uso por partida).
 * - Arrastrar: las cartas se arrastran con puntero/táctil (eventos
 *   de puntero, no HTML5 drag, que en el celular no anda bien).
 * - Tocar: tocar una carta la selecciona y después se toca una
 *   casilla del tablero para colocarla provisoria.
 */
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
      <div className="flex items-center justify-center gap-2 sm:gap-3">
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
              className={`flex h-12 w-12 touch-none items-center justify-center rounded-lg border-2 text-2xl font-black text-black shadow-[0_3px_0_#d9b380] hover:bg-[#fdf0d0] active:translate-y-0.5 active:shadow-none disabled:opacity-40 sm:h-14 sm:w-14 sm:text-3xl ${
                isSelected
                  ? 'border-[#2a75bb] bg-[#dbeafe] ring-2 ring-[#2a75bb]'
                  : 'border-[#d9b380] bg-[#f7e8c3]'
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
          className="relative flex h-12 w-12 items-center justify-center rounded-lg border-2 border-blue-200 bg-[#eaf2fe] text-3xl font-black text-[#2a75bb] shadow-[0_3px_0_#bfdbfe] hover:bg-blue-50 active:translate-y-0.5 active:shadow-none disabled:opacity-40 sm:h-14 sm:w-14"
          aria-label="Agregar una letra al mazo"
        >
          +
          <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#2a75bb] text-[11px] font-bold text-white">
            {plusUses}
          </span>
        </button>
      </div>
      {/* La única instrucción es el mensaje de estado del juego (App). */}
    </div>
  )
}
