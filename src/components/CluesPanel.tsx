import type { PlacedWord } from '../lib/crossword'

interface Props {
  words: PlacedWord[]
  completedWordIds: number[]
  selectedWordId: number | null
  onSelectWord: (id: number) => void
}

export default function CluesPanel({ words, completedWordIds, selectedWordId, onSelectWord }: Props) {
  const across = words.filter((w) => w.direction === 'across')
  const down = words.filter((w) => w.direction === 'down')

  const renderList = (title: string, list: PlacedWord[]) => (
    <div>
      <h3 className="mb-1 text-sm font-bold text-slate-600">{title}</h3>
      <ul className="space-y-2">
        {list.map((word) => {
          const done = completedWordIds.includes(word.id)
          return (
            <li key={word.id}>
              <button
                type="button"
                onClick={() => onSelectWord(word.id)}
                className={`w-full rounded-lg border p-2 text-left text-sm ${
                  selectedWordId === word.id
                    ? 'border-yellow-400 bg-yellow-50'
                    : 'border-slate-200 bg-white'
                } ${done ? 'opacity-60' : ''}`}
              >
                <span className="font-bold">
                  {word.number}. {done ? word.pokemon.displayName : '???'}
                </span>
                <span className="block text-slate-600">{word.pokemon.description}</span>
                <span className="block text-xs text-slate-500">
                  Tipo: {word.pokemon.types.join(' / ')} · {word.word.length} letras
                  {done ? ' · ¡Completada!' : ''}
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
