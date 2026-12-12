import { makeClue, type PlacedWord } from '../lib/crossword'

interface Props {
  words: PlacedWord[]
  completedWordIds: number[]
  selectedWordId: number | null
  onSelectWord: (id: number) => void
}

/**
 * Lista de pistas. Cada palabra muestra SU pista, la misma que su
 * casilla del tablero: el sprite solo (sin nombre) o el texto corto.
 * El nombre solo aparece cuando la palabra está completa.
 * No se muestra la descripción de Pokédex acá: esa es una pista
 * extra que solo se ve con el botón Palabra (1 uso por partida).
 */
export default function CluesPanel({ words, completedWordIds, selectedWordId, onSelectWord }: Props) {
  const across = words.filter((w) => w.direction === 'across')
  const down = words.filter((w) => w.direction === 'down')

  const renderList = (title: string, list: PlacedWord[]) => (
    <div>
      <h3 className="mb-1 text-sm font-bold text-slate-600">{title}</h3>
      <ul className="space-y-2">
        {list.map((word) => {
          const done = completedWordIds.includes(word.id)
          // Defensa: palabra vieja sin `clue` -> reconstruirla.
          const clue = word.clue ?? makeClue(word.pokemon, word.id)
          return (
            <li key={word.id}>
              <button
                type="button"
                onClick={() => onSelectWord(word.id)}
                className={`flex w-full items-center gap-2 rounded-lg border p-2 text-left text-sm ${
                  selectedWordId === word.id
                    ? 'border-yellow-400 bg-yellow-50'
                    : 'border-slate-200 bg-white'
                } ${done ? 'opacity-60' : ''}`}
              >
                {clue.kind === 'sprite' && clue.spriteUrl ? (
                  <img
                    src={clue.spriteUrl}
                    alt="Pista: sprite del Pokémon"
                    width={40}
                    height={40}
                    loading="lazy"
                    className="h-10 w-10 shrink-0 object-contain"
                  />
                ) : null}
                <span>
                  <span className="font-bold">
                    {word.number}. {done ? word.pokemon.displayName : '???'} · {word.word.length} letras
                    {done ? ' · ¡Completada!' : ''}
                  </span>
                  {clue.kind === 'text' && (
                    <span className="block whitespace-pre-line text-slate-600">{clue.text}</span>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )

  return (
    <div className="space-y-4 rounded-xl bg-white p-4 shadow">
      <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Pistas</h2>
      {renderList('Horizontales', across)}
      {renderList('Verticales', down)}
    </div>
  )
}
