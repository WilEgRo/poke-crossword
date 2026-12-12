interface Props {
  generation: number
  onSelect: (generation: number) => void
  disabled: boolean
}

const GENERATIONS = [
  { id: 1, label: 'Gen 1 · Kanto', available: true },
  { id: 2, label: 'Gen 2 · Johto', available: true },
  { id: 3, label: 'Gen 3 · Hoenn', available: true },
  { id: 4, label: 'Gen 4 · Sinnoh', available: true },
  { id: 5, label: 'Gen 5 · Teselia', available: true },
  { id: 6, label: 'Gen 6 · Kalos', available: true },
  { id: 7, label: 'Gen 7 · Alola', available: true },
  { id: 8, label: 'Gen 8 · Galar', available: true },
  { id: 9, label: 'Gen 9 · Paldea', available: true },
]

export default function GenerationSelector({ generation, onSelect, disabled }: Props) {
  return (
    <label className="block">
      <span className="text-sm font-bold text-slate-600">Generación</span>
      <select
        value={generation}
        disabled={disabled}
        onChange={(e) => onSelect(Number(e.target.value))}
        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
      >
        {GENERATIONS.map((gen) => (
          <option key={gen.id} value={gen.id} disabled={!gen.available}>
            {gen.label}
            {gen.available ? '' : ' · próximamente'}
          </option>
        ))}
      </select>
      <span className="mt-1 block text-xs text-slate-500">
        El tablero mezcla palabras de las 9 generaciones: la generación
        elegida es la de la partida, no un filtro del vocabulario.
      </span>
    </label>
  )
}
