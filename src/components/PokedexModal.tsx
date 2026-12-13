import { useMemo, useState } from 'react'
import { getFullWords, getShinySpriteUrl } from '../lib/words'
import { ITEM_SPRITES } from '../lib/bag'
import { pokemonDexNumber, type PokedexMap } from '../lib/pokedex'

interface Props {
  pokedex: PokedexMap
  buddyId: string
  onSelectBuddy: (id: string) => void
  onClose: () => void
}

type FilterMode = 'all' | 'caught' | 'seen'

export default function PokedexModal({ pokedex, buddyId, onSelectBuddy, onClose }: Props) {
  const [filter, setFilter] = useState<FilterMode>('all')
  const [genFilter, setGenFilter] = useState<number>(0)
  /** Alterna vista Normal / ✨ Shiny en tarjetas donde el usuario ya tiene el Shiny. */
  const [shinyViewMap, setShinyViewMap] = useState<Record<string, boolean>>({})

  function toggleShinyView(id: string, currentlyShowingShiny: boolean) {
    setShinyViewMap((prev) => ({ ...prev, [id]: !currentlyShowingShiny }))
  }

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
  const shinyCount = useMemo(() => byGen.filter((p) => pokedex[p.id]?.shinyCaught).length, [byGen, pokedex])
  const pct = byGen.length > 0 ? Math.round((caughtCount / byGen.length) * 100) : 0

  const visible = useMemo(() => {
    if (filter === 'caught') return byGen.filter((p) => pokedex[p.id]?.caught)
    if (filter === 'seen') return byGen.filter((p) => pokedex[p.id]?.seen)
    return byGen
  }, [byGen, filter, pokedex])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/75 p-3 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Pokédex personal"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-[#111827] bg-white shadow-2xl">
        {/* Encabezado negro editorial */}
        <div className="flex items-center justify-between bg-[#111827] px-5 py-3.5 text-white">
          <div>
            <h2 className="font-display text-xl font-extrabold">Pokédex</h2>
            <p className="font-mono text-xs text-[#E5E7EB]">
              Atrapados: <b>{caughtCount}</b> · Vistos: <b>{seenCount}</b> / {byGen.length} ({pct}%)
              {shinyCount > 0 ? ` · ✨ ${shinyCount}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border-2 border-white/20 bg-white/10 px-3 py-1.5 font-display text-xs font-bold text-white hover:bg-white/20"
          >
            Cerrar
          </button>
        </div>

        {/* Barra de progreso + filtros */}
        <div className="space-y-2.5 border-b-2 border-[#111827] bg-[#F3F4F6] px-4 py-3">
          <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#111827] bg-white">
            <div className="h-full bg-[#2563EB] transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex gap-2">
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
                className={`flex-1 rounded-full border-2 border-[#111827] px-2.5 py-1 font-display text-xs font-bold transition ${
                  filter === key ? 'bg-[#111827] text-white' : 'bg-white text-[#111827] hover:bg-[#E5E7EB]'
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
              className={`rounded-full border border-[#111827] px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                genFilter === 0 ? 'bg-[#2563EB] text-white border-[#2563EB]' : 'bg-white text-[#111827]'
              }`}
            >
              Todas
            </button>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenFilter(g)}
                className={`rounded-full border border-[#111827] px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                  genFilter === g ? 'bg-[#2563EB] text-white border-[#2563EB]' : 'bg-white text-[#111827]'
                }`}
              >
                G{g}
              </button>
            ))}
          </div>
        </div>

        {/* Grilla de tarjetas */}
        <div className="flex-1 overflow-y-auto p-3.5">
          {visible.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#4B5563]">
              Todavía no tenés Pokémon en esta categoría. Completá un crucigrama para intentar atrapar uno.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
              {visible.map((p) => {
                const rec = pokedex[p.id]
                const isCaught = !!rec?.caught
                const isSeen = !!rec?.seen
                const hasShiny = !!rec?.shinyCaught
                const hasNormal = rec?.normalCaught ?? (isCaught && !hasShiny)
                // Si tiene ambos, por defecto muestra Normal y al hacer clic pasa a Shiny (y viceversa).
                // Si solo atrapó el Shiny, arranca mostrando el Shiny (y al hacer clic alterna).
                const showingShiny = hasShiny
                  ? shinyViewMap[p.id] ?? !hasNormal
                  : false
                const isBuddy = buddyId === p.id
                const num = pokemonDexNumber(p.id)
                return (
                  <div
                    key={p.id}
                    onClick={hasShiny ? () => toggleShinyView(p.id, showingShiny) : undefined}
                    title={
                      hasShiny
                        ? showingShiny
                          ? 'Viendo forma ✨ Shiny · Hacé clic para ver forma Normal'
                          : 'Tenés este Pokémon en ✨ Shiny · Hacé clic para alternar'
                        : undefined
                    }
                    className={`relative flex flex-col items-center rounded-xl border-2 p-2 text-center transition ${
                      hasShiny ? 'cursor-pointer select-none' : ''
                    } ${
                      isBuddy
                        ? 'border-[#2563EB] bg-[#EEF0FF] ring-2 ring-[#2563EB]'
                        : showingShiny
                          ? 'border-[#F59E0B] bg-[#FFFBEB] shadow-sm'
                          : isCaught
                            ? 'border-[#111827] bg-white shadow-xs'
                            : isSeen
                              ? 'border-[#D1D5DB] bg-[#F3F4F6]'
                              : 'border-[#E5E7EB] bg-[#F9FAFB]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="font-mono text-[9px] font-semibold text-[#6B7280]">
                        #{String(num).padStart(3, '0')}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {hasShiny && (
                          <span
                            title="Tenés la versión ✨ Shiny (clic para alternar)"
                            className={`rounded-full px-1 py-0.2 font-display text-[9px] font-extrabold leading-tight ${
                              showingShiny
                                ? 'bg-[#F59E0B] text-[#111827]'
                                : 'border border-[#F59E0B] bg-[#FFFBEB] text-[#B45309]'
                            }`}
                          >
                            ✨
                          </span>
                        )}
                        {isCaught && (
                          <img
                            src={ITEM_SPRITES.pokeBall}
                            alt="Atrapado"
                            title="Atrapado"
                            className="h-4 w-4 object-contain [image-rendering:pixelated]"
                          />
                        )}
                      </div>
                    </div>
                    <img
                      src={showingShiny ? getShinySpriteUrl(p) : p.spriteUrl}
                      onError={(e) => {
                        const img = e.currentTarget
                        if (img.src !== p.spriteUrl) img.src = p.spriteUrl
                      }}
                      alt={isSeen ? p.displayName : 'Pokémon sin descubrir'}
                      width={56}
                      height={56}
                      loading="lazy"
                      className={`h-14 w-14 object-contain ${
                        isCaught ? '' : isSeen ? 'opacity-70' : 'brightness-0 opacity-20'
                      }`}
                    />
                    <span className="mt-0.5 max-w-full truncate font-display text-[11px] font-bold text-[#111827]">
                      {isSeen ? p.displayName : '???'}
                    </span>
                    {hasShiny && (
                      <span className="font-mono text-[8px] font-bold uppercase tracking-wide text-[#B45309]">
                        {showingShiny ? '✨ Shiny · clic' : 'Normal · ✨'}
                      </span>
                    )}
                    {isCaught && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectBuddy(p.id)
                        }}
                        className={`mt-1 w-full rounded-md px-1 py-0.5 font-display text-[9px] font-extrabold transition ${
                          isBuddy
                            ? 'bg-[#2563EB] text-white'
                            : 'border border-[#111827] bg-white text-[#111827] hover:bg-[#F3F4F6]'
                        }`}
                      >
                        {isBuddy ? '★ Compañero' : 'Elegir'}
                      </button>
                    )}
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
