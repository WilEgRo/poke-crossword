import { useMemo, useState } from 'react'
import { getFullWords } from '../lib/words'
import { pokemonDexNumber, type PokedexMap } from '../lib/pokedex'

interface Props {
  pokedex: PokedexMap
  onClose: () => void
}

type FilterMode = 'all' | 'caught' | 'seen'

export default function PokedexModal({ pokedex, onClose }: Props) {
  const [filter, setFilter] = useState<FilterMode>('all')
  const [genFilter, setGenFilter] = useState<number>(0) // 0 = todas

  const allPokemon = useMemo(
    () =>
      getFullWords()
        .filter((w) => w.category === 'pokemon')
        .sort((a, b) => pokemonDexNumber(a.id) - pokemonDexNumber(b.id)),
    [],
  )

  const byGen = useMemo(
    () => (genFilter === 0 ? allPokemon : allPokemon.filter((p) => (p.generation ?? 1) === genFilter)),
    [allPokemon, genFilter],
  )

  const caughtCount = useMemo(() => byGen.filter((p) => pokedex[p.id]?.caught).length, [byGen, pokedex])
  const seenCount = useMemo(() => byGen.filter((p) => pokedex[p.id]?.seen).length, [byGen, pokedex])

  const visible = useMemo(() => {
    if (filter === 'caught') return byGen.filter((p) => pokedex[p.id]?.caught)
    if (filter === 'seen') return byGen.filter((p) => pokedex[p.id]?.seen)
    return byGen
  }, [byGen, filter, pokedex])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Pokédex personal"
    >
      <div className="flex max-h-[88vh] w-full max-w-md flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Encabezado */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <h2 className="text-lg font-black text-slate-900">Pokédex</h2>
            <p className="text-xs text-slate-500">
              Atrapados: <b>{caughtCount}</b> · Vistos: <b>{seenCount}</b> / {byGen.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-bold text-slate-700 hover:bg-slate-200"
          >
            Cerrar
          </button>
        </div>

        {/* Filtros */}
        <div className="space-y-2 border-b border-slate-100 px-4 py-2.5">
          <div className="flex gap-1.5">
            {(
              [
                ['all', 'Todos'],
                ['caught', `Atrapados (${caughtCount})`],
                ['seen', `Vistos (${seenCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-bold ${
                  filter === key ? 'bg-[#2a75bb] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setGenFilter(0)}
              className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                genFilter === 0 ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              Todas
            </button>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenFilter(g)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                  genFilter === g ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                G{g}
              </button>
            ))}
          </div>
        </div>

        {/* Lista en grilla */}
        <div className="flex-1 overflow-y-auto p-3">
          {visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Todavía no tenés Pokémon en esta categoría. Completá un crucigrama para intentar atrapar uno.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {visible.map((p) => {
                const rec = pokedex[p.id]
                const isCaught = !!rec?.caught
                const isSeen = !!rec?.seen
                const num = pokemonDexNumber(p.id)
                return (
                  <div
                    key={p.id}
                    className={`relative flex flex-col items-center rounded-xl border p-2 text-center ${
                      isCaught
                        ? 'border-emerald-200 bg-emerald-50/60'
                        : isSeen
                          ? 'border-slate-200 bg-white'
                          : 'border-slate-100 bg-slate-50'
                    }`}
                  >
                    <span className="self-start text-[9px] font-bold text-slate-400">
                      #{String(num).padStart(3, '0')}
                    </span>
                    {isCaught && (
                      <span
                        title="Atrapado"
                        className="absolute right-1.5 top-1.5 block h-3.5 w-3.5 overflow-hidden rounded-full border border-slate-900 bg-white"
                      >
                        <span className="absolute inset-x-0 top-0 h-1/2 bg-[#e30613]" />
                        <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-slate-900" />
                        <span className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-900 bg-white" />
                      </span>
                    )}
                    <img
                      src={p.spriteUrl}
                      alt={isSeen ? p.displayName : 'Pokémon sin descubrir'}
                      width={56}
                      height={56}
                      loading="lazy"
                      className={`h-14 w-14 object-contain ${
                        isCaught ? '' : isSeen ? 'opacity-75' : 'brightness-0 opacity-25'
                      }`}
                    />
                    <span className="mt-0.5 max-w-full truncate text-[11px] font-bold text-slate-800">
                      {isSeen ? p.displayName : '???'}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
