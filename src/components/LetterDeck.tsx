interface Props {
  deck: string[]
  onPick: (letter: string, index: number) => void
  disabled: boolean
  plusUses: number
  onAddLetter: () => void
}

/**
 * Mazo de letras como en la referencia: fichas beige tipo Scrabble,
 * con borde y sombra, más una ficha azul con "+" (1 uso por partida).
 */
export default function LetterDeck({ deck, onPick, disabled, plusUses, onAddLetter }: Props) {
  return (
    <div>
      <div className="flex items-center justify-center gap-2 sm:gap-3">
        {deck.map((letter, index) => (
          <button
            key={`${letter}-${index}`}
            type="button"
            disabled={disabled}
            onClick={() => onPick(letter, index)}
            className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-[#d9b380] bg-[#f7e8c3] text-2xl font-black text-black shadow-[0_3px_0_#d9b380] hover:bg-[#fdf0d0] active:translate-y-0.5 active:shadow-none disabled:opacity-40 sm:h-14 sm:w-14 sm:text-3xl"
            aria-label={`Letra ${letter} del mazo`}
          >
            {letter}
          </button>
        ))}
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
      <p className="mt-3 text-center text-sm text-slate-600">
        ¡Toca una casilla del tablero y después una letra!
      </p>
    </div>
  )
}
