import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import CrosswordBoard from './components/CrosswordBoard'
import LetterDeck from './components/LetterDeck'
import HistoryPanel from './components/HistoryPanel'
import DifficultySelector from './components/DifficultySelector'
import CaptureModal from './components/CaptureModal'
import PokedexModal from './components/PokedexModal'
import { getFullWords, getWordPoolForDifficulty } from './lib/words'
import {
  DIFFICULTY_LABEL,
  DIFFICULTY_MAX_GEN,
  generatePuzzle,
  wordCells,
  type Difficulty,
  type Puzzle,
} from './lib/crossword'
import {
  chooseBallForGame,
  getTargetVisibility,
  loadPokedex,
  markPokemonCaught,
  markPokemonSeen,
  pokemonDexNumber,
  selectTargetPokemon,
  type BallType,
  type PokedexMap,
} from './lib/pokedex'
import {
  getActiveDailyEvent,
  getBiomeById,
  getBiomeStatuses,
  incrementStreak,
  loadStreak,
  type BiomeId,
} from './lib/world'
import {
  addLetterToDeck,
  clearSave,
  createGame,
  loadGame,
  loadHistory,
  placePending,
  recordHistory,
  removePending,
  saveGame,
  swapDeck,
  useHint,
  useWordHint,
  validatePending,
  wordsAt,
  type GameState,
  type HistoryEntry,
} from './lib/game'

function shuffle<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function PokeballMini({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const cls = size === 'sm' ? 'h-4 w-4' : 'h-6 w-6'
  return (
    <span
      aria-hidden
      className={`relative inline-block shrink-0 overflow-hidden rounded-full border-2 border-[#111827] bg-white ${cls}`}
    >
      <span className="absolute inset-x-0 top-0 h-1/2 bg-[#E30613]" />
      <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#111827]" />
      <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#111827] bg-white" />
    </span>
  )
}

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5 5l2.1 2.1M16.9 16.9L19 19M19 5l-2.1 2.1M7.1 16.9L5 19" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

export default function App() {
  const [game, setGame] = useState<GameState | null>(() => loadGame())
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory())
  const [pokedex, setPokedex] = useState<PokedexMap>(() => loadPokedex())
  const [streak, setStreak] = useState<number>(() => loadStreak())
  const [loading, setLoading] = useState(false)
  const [difficulty, setDifficulty] = useState<Difficulty>(() => loadGame()?.difficulty ?? 'facil')
  const [selectedBiomeId, setSelectedBiomeId] = useState<BiomeId>(() => loadGame()?.biomeId ?? 'bosque')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [pokedexOpen, setPokedexOpen] = useState(false)
  const [captureOpen, setCaptureOpen] = useState(false)
  const [hasSave, setHasSave] = useState(() => loadGame() !== null)

  const [drag, setDrag] = useState<{ letter: string; index: number; x: number; y: number } | null>(null)
  const [dropTarget, setDropTarget] = useState<{ row: number; col: number } | null>(null)
  const [selectedDeckIndex, setSelectedDeckIndex] = useState<number | null>(null)
  const dragMovedRef = useRef(false)
  const dragStartRef = useRef<{ x: number; y: number } | null>(null)
  const dropTargetRef = useRef<{ row: number; col: number } | null>(null)

  const dailyEvent = useMemo(() => getActiveDailyEvent(), [])
  const biomeStatuses = useMemo(() => getBiomeStatuses(pokedex), [pokedex])
  const unlockedCount = useMemo(() => biomeStatuses.filter((b) => b.unlocked).length, [biomeStatuses])
  const activeBiome = getBiomeById(game?.biomeId ?? selectedBiomeId)

  const allPokemonEntries = useMemo(
    () =>
      getFullWords()
        .filter((w) => w.category === 'pokemon')
        .sort((a, b) => pokemonDexNumber(a.id) - pokemonDexNumber(b.id)),
    [],
  )

  const maxGenForDiff = DIFFICULTY_MAX_GEN[difficulty]
  const dexTotalForDiff = useMemo(
    () => allPokemonEntries.filter((p) => (p.generation ?? 1) <= maxGenForDiff).length,
    [allPokemonEntries, maxGenForDiff],
  )
  const caughtForDiff = useMemo(
    () => allPokemonEntries.filter((p) => (p.generation ?? 1) <= maxGenForDiff && pokedex[p.id]?.caught).length,
    [allPokemonEntries, maxGenForDiff, pokedex],
  )
  const caughtTotal = useMemo(() => Object.values(pokedex).filter((r) => r.caught).length, [pokedex])
  const dexPct = dexTotalForDiff > 0 ? Math.round((caughtForDiff / dexTotalForDiff) * 100) : 0

  const recentDiscovered = useMemo(() => {
    const byId = new Map(allPokemonEntries.map((p) => [p.id, p]))
    const recs = Object.values(pokedex)
      .filter((r) => r.seen)
      .sort((a, b) => (b.caughtAt ?? b.firstSeenAt).localeCompare(a.caughtAt ?? a.firstSeenAt))
      .slice(0, 6)
    return recs.map((r) => ({ rec: r, entry: byId.get(r.id) })).filter((x) => x.entry)
  }, [allPokemonEntries, pokedex])

  useEffect(() => {
    if (game) saveGame(game)
  }, [game])

  // Arrastre táctil / puntero de cartas del mazo
  useEffect(() => {
    if (!drag) return
    function onMove(event: PointerEvent) {
      setDrag((prev) => (prev ? { ...prev, x: event.clientX, y: event.clientY } : prev))
      const start = dragStartRef.current
      if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) {
        dragMovedRef.current = true
      }
      const el = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-cell="letter"]')
      const target =
        el instanceof HTMLElement
          ? { row: Number(el.dataset.row), col: Number(el.dataset.col) }
          : null
      dropTargetRef.current = target
      setDropTarget(target)
    }
    function onUp() {
      const target = dropTargetRef.current
      const dragged = drag
      dropTargetRef.current = null
      setDropTarget(null)
      setDrag(null)
      dragStartRef.current = null
      if (target && dragged) placePendingAt(target.row, target.col, dragged.index)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag !== null])

  // Soporte de teclado físico en PC cuando hay una casilla seleccionada
  useEffect(() => {
    if (!game || game.finished || captureOpen || pokedexOpen || settingsOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (!game) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'Enter' && Object.keys(game.pending ?? {}).length > 0) {
        e.preventDefault()
        handleValidate()
        return
      }
      if (!game.selectedCell) return
      const { row, col } = game.selectedCell
      if (e.key === 'Backspace') {
        const key = `${row},${col}`
        if ((game.pending ?? {})[key]) {
          e.preventDefault()
          setGame(removePending(game, row, col))
        }
        return
      }
      if (/^[a-zA-Z]$/.test(e.key)) {
        const upper = e.key.toUpperCase()
        const idx = game.deck.indexOf(upper)
        if (idx < 0) return
        e.preventDefault()
        const res = placePending(game, row, col, idx)
        if (!res.ok) return
        // Avanzar automáticamente a la siguiente casilla vacía de la palabra activa
        const activeWord = res.state.puzzle.words.find((w) => w.id === res.state.selectedWordId)
        let nextCell = res.state.selectedCell
        if (activeWord) {
          const cells = wordCells(activeWord)
          const curIdx = cells.findIndex((c) => c.row === row && c.col === col)
          const nextEmpty = cells
            .slice(curIdx + 1)
            .find((c) => !res.state.filled[`${c.row},${c.col}`] && !res.state.pending[`${c.row},${c.col}`])
          if (nextEmpty) nextCell = { row: nextEmpty.row, col: nextEmpty.col }
        }
        setGame({ ...res.state, selectedCell: nextCell })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, captureOpen, pokedexOpen, settingsOpen])

  function onGameCompleted(completed: GameState) {
    setHistory(recordHistory(completed))
    setStreak(incrementStreak())
    clearSave()
    setHasSave(false)
    if (completed.targetPokemon && !completed.captureDone) {
      setCaptureOpen(true)
    }
  }

  function newGame(diff: Difficulty = difficulty, biomeId: BiomeId = selectedBiomeId) {
    setLoading(true)
    try {
      const biome = getBiomeById(biomeId)
      const pool = shuffle(getWordPoolForDifficulty(diff))
      const puzzle: Puzzle = generatePuzzle(pool, diff, 10)
      const excludeIds = new Set(puzzle.words.map((w) => w.entry.id))
      const { target, isEventEncounter } = selectTargetPokemon(diff, pokedex, excludeIds, biome, dailyEvent)
      setGame(createGame(puzzle, DIFFICULTY_MAX_GEN[diff], diff, target, biome.id, isEventEncounter))
      setSelectedDeckIndex(null)
      setDrag(null)
      setDropTarget(null)
      setDifficulty(diff)
      setSelectedBiomeId(biome.id)
      setHasSave(true)
      setSettingsOpen(false)
      setCaptureOpen(false)
    } catch (err) {
      setGame((prev) =>
        prev ? { ...prev, message: 'No se pudo generar el crucigrama. Probá con Nueva partida.' } : prev,
      )
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function handleSelectCell(row: number, col: number) {
    if (!game) return
    const key = `${row},${col}`
    if ((game.pending ?? {})[key]) {
      setGame(removePending(game, row, col))
      setSelectedDeckIndex(null)
      return
    }
    if (selectedDeckIndex !== null) {
      placePendingAt(row, col, selectedDeckIndex)
      setSelectedDeckIndex(null)
      return
    }
    const words = wordsAt(game.puzzle, row, col)
    if (words.length === 0) return
    const current = words.find((w) => w.id === game.selectedWordId)
    const next = current ?? words[0]
    setGame({ ...game, selectedCell: { row, col }, selectedWordId: next.id })
  }

  function placePendingAt(row: number, col: number, deckIndex: number) {
    if (!game) return
    const result = placePending(game, row, col, deckIndex)
    setGame(result.state)
  }

  function handleDragStart(letter: string, index: number, event: ReactPointerEvent) {
    if (!game || game.finished) return
    event.preventDefault()
    dragMovedRef.current = false
    dragStartRef.current = { x: event.clientX, y: event.clientY }
    setSelectedDeckIndex(null)
    setDrag({ letter, index, x: event.clientX, y: event.clientY })
  }

  function handlePickLetter(letter: string, index: number) {
    if (dragMovedRef.current) {
      dragMovedRef.current = false
      return
    }
    if (!game) return
    if (selectedDeckIndex === index) {
      setSelectedDeckIndex(null)
      setGame({ ...game, message: 'Arrastrá una carta a una casilla, tocá para colocarla o escribí con el teclado.' })
    } else {
      setSelectedDeckIndex(index)
      setGame({ ...game, message: `Carta ${letter} seleccionada. Tocá una casilla blanca del tablero.` })
    }
  }

  function handleValidate() {
    if (!game) return
    const result = validatePending(game)
    setGame(result.state)
    if (result.state.finished && !game.finished) {
      onGameCompleted(result.state)
    }
    setSelectedDeckIndex(null)
  }

  function handleUseHint() {
    if (!game) return
    const next = useHint(game)
    setGame(next)
    if (next.finished && !game.finished) {
      onGameCompleted(next)
    }
  }

  function handleClickTarget() {
    if (!game?.targetPokemon) return
    if (game.finished && !game.captureDone) {
      setCaptureOpen(true)
      return
    }
    const vis = getTargetVisibility(pokedex, game.targetPokemon.id)
    const msg =
      vis === 'unseen'
        ? '¿Quién es ese Pokémon? Completá el crucigrama para recibir 3 Poké Balls e intentar atraparlo.'
        : vis === 'caught'
          ? `Objetivo salvaje: ${game.targetPokemon.displayName} (ya en tu Pokédex). Completá el crucigrama para atraparlo de nuevo.`
          : `Objetivo salvaje: ${game.targetPokemon.displayName} (aún sin atrapar). Completá el crucigrama para intentar atraparlo.`
    setGame({ ...game, message: msg })
  }

  function handleExit() {
    setGame(null)
    setHasSave(loadGame() !== null)
    setSettingsOpen(false)
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#111827] text-[#111827]">
      {/* Fondo ilustrado dinámico según la ubicación seleccionada */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <img
          src={activeBiome.bgImage}
          alt=""
          className="h-full w-full object-cover opacity-90 transition-opacity duration-300"
        />
        <div className="absolute inset-0 bg-[#111827]/25" />
      </div>

      {/* VISTA 1: INICIO Y RUTA DE UBICACIONES ("/") */}
      {!game && (
        <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-4 px-3 py-4 sm:px-6 sm:py-6">
          {/* Barra superior editorial */}
          <header className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#111827] bg-white px-4 py-2.5 shadow-md">
            <div className="flex items-center gap-2.5">
              <PokeballMini />
              <div>
                <h1 className="font-display text-lg font-extrabold leading-tight text-[#111827] sm:text-xl">
                  Poké-Crucigrama
                </h1>
                <p className="text-[11px] font-medium text-[#4B5563]">Crucigramas de Pokémon</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPokedexOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111827] bg-white px-3 py-1.5 font-display text-xs font-bold text-[#111827] transition hover:bg-[#F3F4F6] sm:text-sm"
              >
                <PokeballMini size="sm" />
                <span className="font-mono">
                  Pokédex · {caughtForDiff}/{dexTotalForDiff}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen((v) => !v)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#111827] bg-white text-[#111827] transition hover:bg-[#F3F4F6]"
                aria-label="Ajustes"
              >
                <GearIcon />
              </button>
            </div>
          </header>

          {settingsOpen && (
            <section className="rounded-2xl border-2 border-[#111827] bg-white p-4 shadow-lg">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-extrabold">Ajustes</h2>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="rounded-lg border border-[#111827] px-2.5 py-1 font-display text-xs font-bold hover:bg-[#F3F4F6]"
                >
                  Cerrar
                </button>
              </div>
              <div className="mt-3">
                <DifficultySelector difficulty={difficulty} onSelect={setDifficulty} disabled={loading} />
              </div>
            </section>
          )}

          {/* Fila Hero: Progreso del entrenador + Evento Activo */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Tarjeta izquierda: Tu aventura de palabras */}
            <section className="flex flex-col justify-between rounded-2xl border-2 border-[#111827] bg-white p-5 shadow-md">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-extrabold text-[#111827]">
                    Tu aventura de palabras
                  </h2>
                  <span className="rounded-full bg-[#FFEEDE] px-3 py-1 font-display text-xs font-extrabold text-[#2A1700]">
                    Racha: {streak} 🔥
                  </span>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs font-medium text-[#4B5563]">
                    <span>Progreso de Pokédex ({DIFFICULTY_LABEL[difficulty]})</span>
                    <span className="font-mono font-bold text-[#111827]">
                      {caughtForDiff} / {dexTotalForDiff} ({dexPct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full border-2 border-[#111827] bg-[#F3F4F6]">
                    <div
                      className="h-full bg-[#2563EB] transition-all duration-300"
                      style={{ width: `${dexPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <p className="text-xs font-bold text-[#4B5563]">Últimos Pokémon descubiertos:</p>
                <div className="mt-2 grid grid-cols-6 gap-1.5">
                  {Array.from({ length: 6 }).map((_, idx) => {
                    const item = recentDiscovered[idx]
                    if (!item?.entry) {
                      return (
                        <div
                          key={idx}
                          className="flex aspect-[4/5] flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D1D5DB] bg-[#F3F4F6] text-xs font-bold text-[#9CA3AF]"
                        >
                          ?
                        </div>
                      )
                    }
                    return (
                      <button
                        key={item.entry.id}
                        type="button"
                        onClick={() => setPokedexOpen(true)}
                        className="flex aspect-[4/5] flex-col items-center justify-center rounded-xl border-2 border-[#111827] bg-white p-1 transition hover:bg-[#F3F4F6]"
                        title={item.entry.displayName}
                      >
                        <img
                          src={item.entry.spriteUrl}
                          alt={item.entry.displayName}
                          className={`h-9 w-9 object-contain ${item.rec.caught ? '' : 'opacity-65'}`}
                        />
                        <span className="w-full truncate text-center text-[9px] font-bold text-[#111827]">
                          {item.entry.displayName}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </section>

            {/* Tarjeta derecha: Evento Activo (negro editorial + ámbar) */}
            <section className="relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#111827] bg-[#111827] p-5 text-white shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B] px-3 py-0.5 font-display text-xs font-extrabold text-[#111827]">
                    ⚡ Evento Activo
                  </span>
                  <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
                    {dailyEvent.title}{' '}
                    <span className="text-[#F59E0B]">{dailyEvent.highlight}</span>
                  </h2>
                  <p className="mt-1 text-xs text-[#D1D5DB] sm:text-sm">{dailyEvent.subtitle}</p>
                </div>
              </div>

              <div className="my-2 flex items-center justify-center">
                <img
                  src={dailyEvent.featuredArtworkUrl}
                  alt={`Pokémon destacado del evento ${dailyEvent.title} ${dailyEvent.highlight}`}
                  className="h-24 w-24 object-contain drop-shadow-[0_0_20px_rgba(245,158,11,0.45)] sm:h-28 sm:w-28"
                />
              </div>

              <div className="flex items-center justify-center">
                <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-xs font-semibold text-[#E5E7EB]">
                  {dailyEvent.daysLeft === 1 ? '1 día restante' : `${dailyEvent.daysLeft} días restantes`}
                </span>
              </div>
            </section>
          </div>

          {/* Ruta progresiva de 5 ubicaciones */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between rounded-2xl border-2 border-[#111827] bg-white px-4 py-2.5 shadow-sm">
              <h2 className="font-display text-base font-extrabold text-[#111827]">Ruta de ubicaciones</h2>
              <span className="rounded-full border border-[#111827] bg-[#F3F4F6] px-3 py-0.5 font-mono text-xs font-bold text-[#111827]">
                {unlockedCount} / {biomeStatuses.length} desbloqueadas
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {biomeStatuses.map(({ biome, unlocked, catchesInPrev, prevName }) => {
                const isSelected = selectedBiomeId === biome.id
                return (
                  <button
                    key={biome.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => setSelectedBiomeId(biome.id)}
                    className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 p-3 text-left transition ${
                      isSelected
                        ? 'border-[#2563EB] bg-white ring-2 ring-[#2563EB] shadow-md'
                        : unlocked
                          ? 'border-[#111827] bg-white hover:bg-[#F3F4F6] shadow-sm'
                          : 'border-[#111827]/60 bg-[#E5E7EB]/90 opacity-85 cursor-not-allowed'
                    }`}
                  >
                    {isSelected && (
                      <img
                        src={biome.bgImage}
                        alt=""
                        aria-hidden
                        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
                      />
                    )}
                    <div className="relative z-10 flex items-start justify-between">
                      <span
                        className={`font-display text-xl font-extrabold ${
                          isSelected ? 'text-[#2563EB]' : unlocked ? 'text-[#111827]' : 'text-[#6B7280]'
                        }`}
                      >
                        {biome.code}
                      </span>
                      {!unlocked && (
                        <span className="text-[#4B5563]">
                          <LockIcon />
                        </span>
                      )}
                    </div>
                    <div className="relative z-10 mt-2">
                      <p className="font-display text-sm font-extrabold leading-tight text-[#111827]">
                        {biome.name}
                      </p>
                      <p className="mt-0.5 text-[10px] font-medium text-[#4B5563]">
                        {unlocked
                          ? biome.shortTypes
                          : `Atrapa ${catchesInPrev}/${biome.requiresCatches} en ${prevName}`}
                      </p>
                    </div>
                    <div className="relative z-10 mt-3">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 font-display text-[10px] font-bold ${
                          isSelected
                            ? 'border-[#2563EB] bg-[#2563EB] text-white'
                            : unlocked
                              ? 'border-[#111827] bg-white text-[#111827]'
                              : 'border-[#9CA3AF] bg-white/70 text-[#4B5563]'
                        }`}
                      >
                        {isSelected ? 'Seleccionado' : unlocked ? 'Disponible' : 'Bloqueado'}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Barra inferior de control: Dificultad + Jugar / Continuar */}
          <section className="flex flex-col items-stretch justify-between gap-4 rounded-2xl border-2 border-[#111827] bg-white p-4 shadow-md lg:flex-row lg:items-center">
            <div>
              <p className="font-display text-xs font-extrabold uppercase tracking-wider text-[#4B5563]">
                Dificultad por generaciones
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(['facil', 'medio', 'dificil'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    disabled={loading}
                    className={`rounded-full border-2 border-[#111827] px-3.5 py-1.5 font-display text-xs font-extrabold transition sm:text-sm ${
                      difficulty === d
                        ? 'bg-[#111827] text-white'
                        : 'bg-white text-[#111827] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    {DIFFICULTY_LABEL[d]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => void newGame(difficulty, selectedBiomeId)}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-b-4 border-[#111827] bg-[#E30613] px-7 py-3 font-display text-base font-extrabold text-white transition hover:brightness-110 active:translate-y-0.5 active:border-b-2 disabled:opacity-50"
              >
                {loading ? 'Generando…' : 'Jugar →'}
                <PokeballMini size="sm" />
              </button>
              {hasSave && (
                <button
                  type="button"
                  onClick={() => {
                    const saved = loadGame()
                    if (saved) {
                      setDifficulty(saved.difficulty)
                      if (saved.biomeId) setSelectedBiomeId(saved.biomeId)
                      setGame(saved)
                    }
                  }}
                  className="inline-flex items-center justify-center rounded-xl border-2 border-b-4 border-[#111827] bg-white px-5 py-3 font-display text-sm font-extrabold text-[#111827] transition hover:bg-[#F3F4F6] active:translate-y-0.5 active:border-b-2"
                >
                  Continuar partida guardada
                </button>
              )}
            </div>
          </section>

          {/* Historial colapsable */}
          <details className="rounded-2xl border-2 border-[#111827] bg-white/95 p-3 shadow-sm">
            <summary className="cursor-pointer font-display text-xs font-extrabold uppercase tracking-wider text-[#111827]">
              Historial de partidas ({history.length})
            </summary>
            <div className="mt-2">
              <HistoryPanel history={history} />
            </div>
          </details>

          <footer className="mt-auto pb-4 pt-2 text-center text-xs font-medium text-white/90 drop-shadow">
            Poké-Crucigrama es un fangame no oficial, sin lucro y sin publicidad. Pokémon y sus personajes son marcas registradas de Nintendo, Game Freak y The Pokémon Company.
          </footer>
        </div>
      )}

      {/* VISTA 2: TABLERO DE JUEGO (SOLO) */}
      {game && (
        <div className="relative z-10 flex min-h-screen flex-col">
          {/* Barra superior sticky minimalista */}
          <header className="sticky top-0 z-30 border-b-2 border-[#111827] bg-white">
            <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
              <button
                type="button"
                onClick={handleExit}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#111827] bg-white px-3 py-1.5 font-display text-xs font-extrabold text-[#111827] hover:bg-[#F3F4F6] sm:text-sm"
              >
                ← Volver
              </button>

              <div className="inline-flex items-center gap-2 rounded-full bg-[#111827] px-3.5 py-1 text-white">
                <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#E5E7EB]">
                  {activeBiome.name}
                </span>
                <span className="text-[#6B7280]" aria-hidden>·</span>
                <span className="font-mono text-xs font-bold tabular-nums sm:text-sm">
                  Puntos: {game.score}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPokedexOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#111827] bg-white px-2.5 py-1.5 font-display text-xs font-extrabold text-[#111827] hover:bg-[#F3F4F6] sm:px-3"
                  aria-label="Abrir Pokédex"
                >
                  <PokeballMini size="sm" />
                  <span className="hidden sm:inline">Pokédex</span>
                  <span className="font-mono text-[11px]">{caughtTotal}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen((v) => !v)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#111827] bg-white text-[#111827] hover:bg-[#F3F4F6]"
                  aria-label="Ajustes"
                >
                  <GearIcon />
                </button>
              </div>
            </div>
          </header>

          <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center gap-3 px-2 py-4 sm:px-6 sm:py-5">
            {settingsOpen && (
              <section className="w-full max-w-[680px] rounded-2xl border-2 border-[#111827] bg-white p-4 shadow-lg">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-extrabold">Ajustes de partida</h2>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    className="rounded-lg border border-[#111827] px-2.5 py-1 font-display text-xs font-bold hover:bg-[#F3F4F6]"
                  >
                    Cerrar
                  </button>
                </div>
                <div className="mt-3">
                  <DifficultySelector difficulty={difficulty} onSelect={setDifficulty} disabled={loading} />
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => void newGame(difficulty, selectedBiomeId)}
                    disabled={loading}
                    className="rounded-xl border-2 border-b-4 border-[#111827] bg-[#E30613] px-4 py-2 font-display text-sm font-extrabold text-white hover:brightness-110 disabled:opacity-50"
                  >
                    Nueva partida
                  </button>
                </div>
              </section>
            )}

            {/* Tablero protagonista */}
            <div className="w-full max-w-[680px]">
              <CrosswordBoard
                game={game}
                puzzle={game.puzzle}
                onSelectCell={handleSelectCell}
                onSelectWord={(id) => setGame({ ...game, selectedWordId: id })}
                dropTarget={dropTarget}
                targetPokemon={game.targetPokemon}
                targetVisibility={
                  game.targetPokemon ? getTargetVisibility(pokedex, game.targetPokemon.id) : undefined
                }
                onClickTarget={handleClickTarget}
              />
            </div>

            {/* Panel inferior de mazo y 4 acciones (sin Oponente ni Pasar) */}
            <div className="w-full max-w-[680px] space-y-3 rounded-2xl border-2 border-[#111827] bg-white/95 p-3.5 shadow-lg backdrop-blur-xs sm:p-4">
              <LetterDeck
                deck={game.deck}
                onPick={(letter, index) => handlePickLetter(letter, index)}
                onDragStart={(letter, index, event) => handleDragStart(letter, index, event)}
                selectedIndex={selectedDeckIndex}
                draggingIndex={drag ? drag.index : null}
                disabled={game.finished || loading}
                plusUses={game.plusUses ?? 1}
                onAddLetter={() => setGame((prev) => (prev ? addLetterToDeck(prev) : prev))}
              />

              <p role="status" className="rounded-xl bg-[#F3F4F6] px-3 py-2 text-center text-xs font-medium text-[#111827] sm:text-sm">
                {game.message}
              </p>

              {/* 4 acciones limpias: Cambiar · Validar · Palabra · Pista */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setGame((prev) => (prev ? swapDeck(prev) : prev))}
                  disabled={game.finished || (game.swapUses ?? 1) <= 0}
                  className="relative flex flex-col items-center justify-center rounded-xl border-2 border-b-4 border-[#111827] bg-white px-3 py-2 font-display text-xs font-extrabold text-[#111827] hover:bg-[#F3F4F6] active:translate-y-0.5 active:border-b-2 disabled:opacity-40 sm:px-4"
                >
                  Cambiar
                  <span className="absolute -right-1.5 -top-2 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-[#111827] font-mono text-[10px] font-bold text-white">
                    {game.swapUses ?? 1}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleValidate}
                  disabled={game.finished || Object.keys(game.pending ?? {}).length === 0}
                  className="relative flex-1 rounded-xl border-2 border-b-4 border-[#111827] bg-[#E30613] px-4 py-2.5 font-display text-base font-extrabold text-white transition hover:brightness-110 active:translate-y-0.5 active:border-b-2 disabled:opacity-45 sm:text-lg"
                >
                  Validar
                  {Object.keys(game.pending ?? {}).length > 0 && (
                    <span className="absolute -right-1.5 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#111827] bg-[#F59E0B] font-mono text-xs font-extrabold text-[#111827]">
                      {Object.keys(game.pending ?? {}).length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setGame((prev) => (prev ? useWordHint(prev) : prev))}
                  disabled={game.finished || (game.wordHintUses ?? 1) <= 0}
                  className="relative flex flex-col items-center justify-center rounded-xl border-2 border-b-4 border-[#111827] bg-white px-3 py-2 font-display text-xs font-extrabold text-[#111827] hover:bg-[#F3F4F6] active:translate-y-0.5 active:border-b-2 disabled:opacity-40 sm:px-4"
                >
                  Palabra
                  <span className="absolute -right-1.5 -top-2 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-[#2563EB] font-mono text-[10px] font-bold text-white">
                    {game.wordHintUses ?? 1}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleUseHint}
                  disabled={game.finished || (game.hintUses ?? 1) <= 0}
                  className="relative flex flex-col items-center justify-center rounded-xl border-2 border-b-4 border-[#111827] bg-white px-3 py-2 font-display text-xs font-extrabold text-[#111827] hover:bg-[#F3F4F6] active:translate-y-0.5 active:border-b-2 disabled:opacity-40 sm:px-4"
                >
                  Pista
                  <span className="absolute -right-1.5 -top-2 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-[#2563EB] font-mono text-[10px] font-bold text-white">
                    {game.hintUses ?? 1}
                  </span>
                </button>
              </div>

              {game.finished && (
                <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-[#111827] bg-[#EEF0FF] p-3 text-center">
                  <p className="font-display text-base font-extrabold text-[#111827]">
                    ¡Crucigrama completo! Puntaje final: <span className="font-mono text-[#2563EB]">{game.score}</span>
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {game.targetPokemon && !game.captureDone && (
                      <button
                        type="button"
                        onClick={() => setCaptureOpen(true)}
                        className="rounded-xl border-2 border-b-4 border-[#111827] bg-[#E30613] px-4 py-2 font-display text-sm font-extrabold text-white hover:brightness-110"
                      >
                        ¡Atrapar Pokémon salvaje!
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void newGame(difficulty, selectedBiomeId)}
                      className="rounded-xl border-2 border-[#111827] bg-white px-4 py-2 font-display text-sm font-extrabold text-[#111827] hover:bg-[#F3F4F6]"
                    >
                      Nueva partida
                    </button>
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      )}

      {/* Fantasma de carta al arrastrar */}
      {drag && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl border-2 border-[#111827] bg-white font-display text-2xl font-extrabold text-[#111827] shadow-xl sm:h-14 sm:w-14 sm:text-3xl"
          style={{ left: drag.x, top: drag.y }}
        >
          {drag.letter}
        </div>
      )}

      {/* Modal de captura rediseñado */}
      {captureOpen && game?.targetPokemon && (
        <CaptureModal
          target={game.targetPokemon}
          ball={chooseBallForGame(game.score, game.hintsUsed, game.puzzle.words.length)}
          score={game.score}
          totalWords={game.puzzle.words.length}
          biomeId={game.biomeId ?? selectedBiomeId}
          isEventEncounter={game.isEventEncounter}
          alreadyCaught={!!pokedex[game.targetPokemon.id]?.caught}
          onSeen={() => {
            if (!game.targetPokemon) return
            setPokedex((prev) => markPokemonSeen(prev, game.targetPokemon!))
          }}
          onCaught={(usedBall: BallType) => {
            if (!game.targetPokemon) return
            setPokedex((prev) => markPokemonCaught(prev, game.targetPokemon!, usedBall, game.biomeId ?? selectedBiomeId))
            setGame((prev) => (prev ? { ...prev, captureDone: true } : prev))
          }}
          onClose={() => {
            setCaptureOpen(false)
            setGame((prev) => (prev ? { ...prev, captureDone: true } : prev))
          }}
          onNewGame={() => {
            setCaptureOpen(false)
            void newGame(difficulty, selectedBiomeId)
          }}
          onOpenPokedex={() => {
            setCaptureOpen(false)
            setGame((prev) => (prev ? { ...prev, captureDone: true } : prev))
            setPokedexOpen(true)
          }}
        />
      )}

      {/* Modal de Pokédex */}
      {pokedexOpen && <PokedexModal pokedex={pokedex} onClose={() => setPokedexOpen(false)} />}
    </div>
  )
}
