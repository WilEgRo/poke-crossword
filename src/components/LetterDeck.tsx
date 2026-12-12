interface Props {
  deck: string[]
  onPick: (letter: string, index: number) => void
  disabled: boolean
}

export default function LetterDeck({ deck, onPick, disabled }: Props) {
  return (
    <div className="rounded-xl bg-white p-4 shadow">
      <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">
        Mazo de letras
      </h2>
      {deck.length === 0 ? (
        <p className="text-sm text-slate-600">No quedan letras en el mazo.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {deck.map((letter, index) => (
            <button
              key={`${letter}-${index}`}
              type="button"
              disabled={disabled}
              onClick={() => onPick(letter, index)}
              className="h-12 w-12 rounded-lg bg-poke-blue text-xl font-extrabold text-white shadow hover:bg-blue-700 disabled:opacity-40"
            >
              {letter}
            </button>
          ))}
        </div>
      )}
      <p className="mt-2 text-xs text-slate-500">
        Tocá una casilla del tablero y después una letra del mazo. Solo entra
        la letra correcta.
      </p>
    </div>
  )
}
