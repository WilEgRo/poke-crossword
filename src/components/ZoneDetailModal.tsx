import { useMemo } from 'react'
import { DIFFICULTY_LABEL, type Difficulty } from '../lib/crossword'
import { ITEM_SPRITES } from '../lib/bag'
import {
  getZoneEncountersForDifficulty,
  pokemonDexNumber,
  type PokedexMap,
} from '../lib/pokedex'
import { getOfficialArtworkUrl, getFullWords, type WordEntry } from '../lib/words'
import type { ZoneStatus } from '../lib/world'

interface Props {
  status: ZoneStatus
  difficulty: Difficulty
  pokedex: PokedexMap
  loading: boolean
  onChangeDifficulty: (d: Difficulty) => void
  onEnter: () => void
  onClose: () => void
}

export default function ZoneDetailModal({
  status,
  difficulty,
  pokedex,
  loading,
  onChangeDifficulty,
  onEnter,
  onClose,
}: Props) {
  const { zone, seenInZone, caughtInZone, totalInZone } = status

  const byDex = useMemo(() => {
    const map = new Map<number, WordEntry>()
    for (const w of getFullWords()) {
      if (w.category === 'pokemon') map.set(pokemonDexNumber(w.id), w)
    }
    return map
  }, [])

  const allowedDex = useMemo(
    () => getZoneEncountersForDifficulty(zone, difficulty),
    [zone, difficulty],
  )

  const pokemonList = useMemo(
    () =>
      allowedDex
        .map((dex) => byDex.get(dex))
        .filter((e): e is WordEntry => Boolean(e)),
    [allowedDex, byDex],
  )

  const hiddenInHigher = Math.max(0, zone.encounterDexNumbers.length - allowedDex.length)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/75 p-3 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Zona ${zone.name}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#111827] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera ilustrada de la zona */}
        <div className="relative overflow-hidden bg-[#111827] px-5 py-4 text-white">
          <img
            src={zone.bgImage}
            alt=""
            aria-hidden
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="relative z-10 flex items-start justify-between gap-2">
            <div>
              <span className="font-mono text-xs font-bold text-[#F59E0B]">
                ZONA {zone.code}
              </span>
              <h2 className="font-display text-2xl font-extrabold leading-tight">
                {zone.name}
              </h2>
              <p className="mt-0.5 text-xs text-[#E5E7EB]">{zone.shortTypes}</p>
            </div>
            <span className="shrink-0 rounded-full border border-white/25 bg-[#111827]/80 px-2.5 py-1 font-mono text-[11px] font-bold text-white">
              Vistos {seenInZone}/{totalInZone} · Atrap. {caughtInZone}/{totalInZone}
            </span>
          </div>
        </div>

        <div className="p-4">
          {/* Selector de dificultad para ver qué Pokémon salen en cada nivel */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-xs font-extrabold uppercase tracking-wider text-[#4B5563]">
              Pokémon en {DIFFICULTY_LABEL[difficulty]} ({pokemonList.length})
            </p>
            <div className="flex gap-1">
              {(['facil', 'medio', 'dificil'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChangeDifficulty(d)}
                  className={`rounded-full border border-[#111827] px-2.5 py-0.5 font-display text-[11px] font-extrabold transition ${
                    difficulty === d
                      ? 'bg-[#111827] text-white'
                      : 'bg-[#F3F4F6] text-[#111827] hover:bg-[#E5E7EB]'
                  }`}
                >
                  {DIFFICULTY_LABEL[d]}
                </button>
              ))}
            </div>
          </div>

          {/* Grilla de Pokémon del hábitat (silueta si nunca lo viste) */}
          <div className="mt-3 grid max-h-64 grid-cols-3 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-4">
            {pokemonList.map((entry) => {
              const rec = pokedex[entry.id]
              const seen = Boolean(rec?.seen)
              const caught = Boolean(rec?.caught)
              const artUrl = getOfficialArtworkUrl(entry)
              return (
                <div
                  key={entry.id}
                  className={`relative flex flex-col items-center justify-between rounded-xl border-2 p-2 text-center ${
                    caught
                      ? 'border-[#111827] bg-white'
                      : seen
                        ? 'border-[#D1D5DB] bg-[#F9FAFB]'
                        : 'border-[#E5E7EB] bg-[#F3F4F6]'
                  }`}
                >
                  {caught && (
                    <img
                      src={ITEM_SPRITES.pokeBall}
                      alt="Atrapado"
                      title={rec?.shinyCaught ? 'Atrapado (✨ Shiny)' : 'Atrapado'}
                      className="absolute right-1 top-1 h-4 w-4 object-contain [image-rendering:pixelated]"
                    />
                  )}
                  {rec?.shinyCaught && (
                    <span className="absolute left-1 top-0.5 text-[10px]" title="Shiny">
                      ✨
                    </span>
                  )}
                  <img
                    src={artUrl}
                    onError={(e) => {
                      const img = e.currentTarget
                      if (img.src !== entry.spriteUrl) img.src = entry.spriteUrl
                    }}
                    alt={seen ? entry.displayName : 'Pokémon desconocido'}
                    className={`h-14 w-14 object-contain transition ${
                      seen ? '' : 'brightness-0 opacity-80'
                    }`}
                  />
                  <span className="mt-1 w-full truncate font-display text-[11px] font-extrabold text-[#111827]">
                    {seen ? entry.displayName : '???'}
                  </span>
                </div>
              )
            })}
          </div>

          {hiddenInHigher > 0 && (
            <p className="mt-2.5 rounded-xl bg-[#F3F4F6] px-3 py-1.5 text-center text-[11px] font-medium text-[#4B5563]">
              Subí a{' '}
              <span className="font-bold text-[#111827]">
                {difficulty === 'facil' ? 'Medio o Difícil' : 'Difícil'}
              </span>{' '}
              para encontrar{' '}
              <span className="font-mono font-bold text-[#E30613]">+{hiddenInHigher}</span>{' '}
              {hiddenInHigher === 1 ? 'especie rara más' : 'especies raras más'} en esta zona.
            </p>
          )}

          {/* Botones Ingresar y Salir */}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border-2 border-b-4 border-[#111827] bg-white px-4 py-2.5 font-display text-sm font-extrabold text-[#111827] transition hover:bg-[#F3F4F6] active:translate-y-0.5 active:border-b-2"
            >
              Salir
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={onEnter}
              className="rounded-xl border-2 border-b-4 border-[#111827] bg-[#E30613] px-4 py-2.5 font-display text-sm font-extrabold text-white transition hover:brightness-110 active:translate-y-0.5 active:border-b-2 disabled:opacity-50"
            >
              {loading ? 'Generando…' : 'Ingresar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
