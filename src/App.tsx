import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import CrosswordBoard from './components/CrosswordBoard'
import LetterDeck from './components/LetterDeck'
import HistoryPanel from './components/HistoryPanel'
import DifficultySelector from './components/DifficultySelector'
import CaptureModal from './components/CaptureModal'
import PokedexModal from './components/PokedexModal'
import { getWordPoolForDifficulty } from './lib/words'
import {
  DIFFICULTY_LABEL,
  DIFFICULTY_MAX_GEN,
  generatePuzzle,
  type Difficulty,
  type Puzzle,
} from './lib/crossword'
import {
  chooseBallForGame,
  getTargetVisibility,
  loadPokedex,
  markPokemonCaught,
  markPokemonSeen,
  selectTargetPokemon,
  type BallType,
  type PokedexMap,
} from './lib/pokedex'
import {
  addLetterToDeck,
  clearSave,
  createGame,
  loadGame,
  loadHistory,
  passTurn,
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

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M15 5 L8 12 L15 19" />
    </svg>
  )
}

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5 5l2.1 2.1M16.9 16.9L19 19M19 5l-2.1 2.1M7.1 16.9L5 19" />
    </svg>
  )
}

function SwapIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="6" y="10" width="20" height="20" rx="4" fill="#f7e8c3" stroke="#d9b380" />
      <rect x="22" y="20" width="20" height="20" rx="4" fill="#d1fae5" stroke="#6ee7b7" />
      <text x="16" y="25" fontSize="13" fontWeight="900" fill="#1f2937" stroke="none" textAnchor="middle">A</text>
      <text x="32" y="35" fontSize="13" fontWeight="900" fill="#065f46" stroke="none" textAnchor="middle">?</text>
    </svg>
  )
}

function WordHintIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="21" cy="21" r="13" fill="#dbeafe" stroke="#2a75bb" />
      <path d="M31 31 L42 42" stroke="#92400e" />
      <text x="21" y="27" fontSize="15" fontWeight="900" fill="#2a75bb" stroke="none" textAnchor="middle">W</text>
    </svg>
  )
}

function BulbIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M24 6a12 12 0 0 0-6.5 22c1.5 1.2 2.5 2.6 2.5 4.5h8c0-1.9 1-3.3 2.5-4.5A12 12 0 0 0 24 6z" fill="#fde047" stroke="#d97706" />
      <path d="M20 36h8M21 41h6" stroke="#92400e" />
    </svg>
  )
}

export default function App() {
  const [game, setGame] = useState<GameState | null>(() => loadGame())
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory())
  const [pokedex, setPokedex] = useState<PokedexMap>(() => loadPokedex())
  const [loading, setLoading] = useState(false)
  const [difficulty, setDifficulty] = useState<Difficulty>(() => loadGame()?.difficulty ?? 'facil')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [pokedexOpen, setPokedexOpen] = useState(false)
  const [captureOpen, setCaptureOpen] = useState(false)
  const [hasSave, setHasSave] = useState(() => loadGame() !== null)
  // Arrastre de cartas (puntero/táctil, no HTML5 drag): la carta que
  // se está arrastrando y dónde está el puntero.
  const [drag, setDrag] = useState<{ letter: string; index: number; x: number; y: number } | null>(null)
  const [dropTarget, setDropTarget] = useState<{ row: number; col: number } | null>(null)
  // Carta seleccionada por toque (alternativa al arrastre).
  const [selectedDeckIndex, setSelectedDeckIndex] = useState<number | null>(null)
  // Si el puntero se movió al soltar, fue un arrastre: el click que
  // sigue no debe tratarse como un toque.
  const dragMovedRef = useRef(false)
  const dragStartRef = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    if (game) saveGame(game)
  }, [game])

  // Mientras se arrastra, seguir el puntero y detectar la casilla
  // que está debajo. Al soltar, la carta cae en esa casilla.
  // El objetivo se guarda también en un ref porque el listener de
  // pointerup debe leerlo sin depender del render.
  const dropTargetRef = useRef<{ row: number; col: number } | null>(null)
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
    // placePendingAt se lee del cierre del render en que empezó el
    // arrastre; el game no cambia mientras se arrastra.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag !== null])

  // Nivel del tablero: cantidad de palabras - 1 (en la referencia es Nivel 4).
  const level = game ? Math.max(1, Math.min(9, game.puzzle.words.length - 1)) : 4

  function newGame(diff: Difficulty = difficulty) {
    setLoading(true)
    try {
      // Vocabulario filtrado por dificultad (Gen 1 en Fácil, Gen 1–3 en Medio,
      // Gen 1–9 en Difícil), 100% local y palabras completas.
      const pool = shuffle(getWordPoolForDifficulty(diff))
      const puzzle: Puzzle = generatePuzzle(pool, diff, 10)
      const excludeIds = new Set(puzzle.words.map((w) => w.entry.id))
      const target = selectTargetPokemon(diff, pokedex, excludeIds)
      setGame(createGame(puzzle, DIFFICULTY_MAX_GEN[diff], diff, target))
      setSelectedDeckIndex(null)
      setDrag(null)
      setDropTarget(null)
      setDifficulty(diff)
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
    // Tocar una letra provisoria la devuelve al mazo.
    if ((game.pending ?? {})[key]) {
      setGame(removePending(game, row, col))
      setSelectedDeckIndex(null)
      return
    }
    // Si hay una carta seleccionada por toque, se coloca provisoria.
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

  /** Coloca provisoria la carta `deckIndex` en (row, col). */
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

  /** Tocar una carta la selecciona (después se toca una casilla).
      Si fue un arrastre, el click que sigue se ignora. */
  function handlePickLetter(letter: string, index: number) {
    if (dragMovedRef.current) {
      dragMovedRef.current = false
      return
    }
    if (!game) return
    if (selectedDeckIndex === index) {
      setSelectedDeckIndex(null)
      setGame({ ...game, message: 'Arrastrá una carta a una casilla, o tocá una carta y después una casilla. Después apretá Validar.' })
    } else {
      setSelectedDeckIndex(index)
      setGame({ ...game, message: `Carta ${letter} seleccionada. Tocá una casilla blanca del tablero para colocarla.` })
    }
  }

  function handleValidate() {
    if (!game) return
    const result = validatePending(game)
    setGame(result.state)
    if (result.state.finished && !game.finished) {
      setHistory(recordHistory(result.state))
      clearSave()
      setHasSave(false)
      if (result.state.targetPokemon && !result.state.captureDone) {
        setCaptureOpen(true)
      }
    }
    setSelectedDeckIndex(null)
  }

  function handleUseHint() {
    if (!game) return
    const next = useHint(game)
    setGame(next)
    if (next.finished && !game.finished) {
      setHistory(recordHistory(next))
      clearSave()
      setHasSave(false)
      if (next.targetPokemon && !next.captureDone) {
        setCaptureOpen(true)
      }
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
          ? `Objetivo salvaje: ${game.targetPokemon.displayName} (ya atrapado en tu Pokédex). Completá el crucigrama para intentar atraparlo de nuevo.`
          : `Objetivo salvaje: ${game.targetPokemon.displayName} (todavía no lo atrapaste). Completá el crucigrama para intentar atraparlo.`
    setGame({ ...game, message: msg })
  }

  const caughtTotal = Object.values(pokedex).filter((r) => r.caught).length

  function handleExit() {
    // Volver al inicio sin borrar el guardado: se puede continuar.
    setGame(null)
    setHasSave(loadGame() !== null)
    setSettingsOpen(false)
  }

  return (
    <div className="relative min-h-screen bg-white text-slate-800">
      <div className="mx-auto max-w-md px-3 pb-10 pt-2">
        {/* Barra superior: atrás, Pokédex y ajustes. Sin monedas. */}
        <header className="flex items-center justify-between py-2">
          <button
            type="button"
            onClick={handleExit}
            className="text-[#2a75bb] hover:text-blue-700"
            aria-label="Volver al inicio"
          >
            <BackIcon />
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPokedexOpen(true)}
              className="flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-black text-slate-800 shadow-xs hover:bg-slate-50"
              aria-label="Abrir Pokédex"
            >
              <span
                aria-hidden
                className="relative block h-3.5 w-3.5 overflow-hidden rounded-full border border-slate-900 bg-white"
              >
                <span className="absolute inset-x-0 top-0 h-1/2 bg-[#e30613]" />
                <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-slate-900" />
              </span>
              Pokédex · {caughtTotal}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen((v) => !v)}
              className="text-[#2a75bb] hover:text-blue-700"
              aria-label="Ajustes"
            >
              <GearIcon />
            </button>
          </div>
        </header>

        {settingsOpen && (
          <section className="mb-3 rounded-xl border border-slate-200 bg-white p-4 shadow">
            <h2 className="text-sm font-bold">Ajustes</h2>
            <div className="mt-2">
              <DifficultySelector difficulty={difficulty} onSelect={setDifficulty} disabled={loading} />
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => void newGame(difficulty)}
                disabled={loading}
                className="rounded-lg bg-poke-blue px-4 py-2 font-bold text-white disabled:opacity-50"
              >
                Nueva partida
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg bg-slate-100 px-4 py-2 font-bold"
              >
                Cerrar
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Fangame no oficial, sin fines de lucro y sin publicidad.
            </p>
          </section>
        )}

        {!game && (
          <main className="space-y-4 py-6 text-center">
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#2a75bb]">
              Poké Cruci
            </p>
            <h1 className="text-3xl font-black">Poke-Crucigrama</h1>
            <p className="mx-auto max-w-xs text-sm text-slate-600">
              Autodefinido 100% Pokémon con palabras completas y encuentro de
              captura al terminar cada tablero. Elegí la dificultad según las
              generaciones (Gen 1 en Fácil, Gen 1–3 en Medio, Gen 1–9 en
              Difícil) y atrapá al Pokémon salvaje de la 4ª esquina para
              completar tu Pokédex.
            </p>
            <div className="mx-auto max-w-xs space-y-3 text-left">
              <DifficultySelector difficulty={difficulty} onSelect={setDifficulty} disabled={loading} />
            </div>
            {hasSave && (
              <button
                type="button"
                onClick={() => {
                  const saved = loadGame()
                  if (saved) setDifficulty(saved.difficulty)
                  setGame(saved)
                }}
                className="w-full max-w-xs rounded-xl border-2 border-[#2a75bb] px-6 py-3 font-bold text-[#2a75bb]"
              >
                Continuar partida guardada
              </button>
            )}
            <button
              type="button"
              onClick={() => void newGame(difficulty)}
              disabled={loading}
              className="w-full max-w-xs rounded-xl bg-[#2a75bb] px-6 py-3 font-bold text-white shadow disabled:opacity-50"
            >
              {loading ? 'Generando crucigrama…' : 'Empezar partida'}
            </button>
            <div className="text-left">
              <HistoryPanel history={history} />
            </div>
            <p className="text-xs text-slate-500">
              Fangame no oficial, hecho por fans y sin fines de lucro. No
              está afiliado a Nintendo, Game Freak ni The Pokémon Company.
            </p>
          </main>
        )}

        {game && (
          <main className="space-y-3">
            {/* Marcador Tú vs Oponente. */}
            <div className="flex items-center justify-center gap-3 text-lg">
              <span className="font-medium text-slate-700">Tú</span>
              <span className="min-w-16 rounded-xl border-2 border-[#2a75bb] bg-blue-50 px-3 py-1 text-center text-2xl font-black text-[#2a75bb]">
                {game.score}
              </span>
              <span className="font-bold text-slate-400">vs</span>
              <span className="min-w-16 rounded-xl border-2 border-slate-300 bg-slate-100 px-3 py-1 text-center text-2xl font-black text-slate-500">
                {game.opponentScore ?? 0}
              </span>
              <span className="font-medium text-slate-500">Oponente</span>
            </div>

            {/* Cinta de nivel en flujo normal, arriba del tablero:
                antes era absoluta y tapaba la casilla de pista. */}
            <div className="flex justify-start">
              <div className="-rotate-2 shadow">
                <div className="bg-[#2a75bb] px-2 py-0.5 text-xs font-extrabold text-white">
                  Poké Cruci
                </div>
                <div className="bg-[#ffcb05] px-2 py-0.5 text-sm font-black text-slate-900">
                  Nivel {level}
                </div>
              </div>
            </div>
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

            {/* Mazo de 5 cartas + botón +. */}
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

            <p role="status" className="rounded-lg bg-slate-50 px-3 py-2 text-center text-sm text-slate-700">
              {game.message}
            </p>

            {/* Barra de acciones: Cambiar / Validar / Pasar / Palabra / Pista.
                Validar y Pasar son los dos botones principales: Validar
                revisa las letras provisorias (+1 correcta, −1 incorrecta,
                sin bajar de 0) y Pasar cede el turno (oponente +2) y
                devuelve las provisorias al mazo. */}
            <div className="flex items-end justify-between gap-1 pt-1">
              <button
                type="button"
                onClick={() => setGame((prev) => (prev ? swapDeck(prev) : prev))}
                disabled={game.finished || (game.swapUses ?? 1) <= 0}
                className="relative flex flex-col items-center gap-1 disabled:opacity-40"
                aria-label="Cambiar letras del mazo"
              >
                <span className="relative">
                  <SwapIcon />
                  <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#2a75bb] text-[11px] font-bold text-white">
                    {game.swapUses ?? 1}
                  </span>
                </span>
                <span className="text-xs font-medium text-slate-600">Cambiar</span>
              </button>

              <button
                type="button"
                onClick={handleValidate}
                disabled={game.finished || Object.keys(game.pending ?? {}).length === 0}
                className="relative flex-1 rounded-full bg-[#16a34a] px-4 py-3 text-xl font-bold text-white shadow-[0_4px_0_#166534] hover:bg-green-600 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
              >
                Validar
                {Object.keys(game.pending ?? {}).length > 0 && (
                  <span className="absolute -right-1 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#ffcb05] text-sm font-black text-slate-900">
                    {Object.keys(game.pending ?? {}).length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setGame((prev) => (prev ? passTurn(prev) : prev))}
                disabled={game.finished}
                className="flex-1 rounded-full bg-[#2a75bb] px-6 py-3 text-xl font-bold text-white shadow-[0_4px_0_#1d4ed8] hover:bg-blue-600 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
              >
                Pasar
              </button>

              <button
                type="button"
                onClick={() => setGame((prev) => (prev ? useWordHint(prev) : prev))}
                disabled={game.finished || (game.wordHintUses ?? 1) <= 0}
                className="relative flex flex-col items-center gap-1 disabled:opacity-40"
                aria-label="Pista de palabra"
              >
                <span className="relative">
                  <WordHintIcon />
                  <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#2a75bb] text-[11px] font-bold text-white">
                    {game.wordHintUses ?? 1}
                  </span>
                </span>
                <span className="text-xs font-medium text-slate-600">Palabra</span>
              </button>

              <button
                type="button"
                onClick={handleUseHint}
                disabled={game.finished || (game.hintUses ?? 1) <= 0}
                className="relative flex flex-col items-center gap-1 disabled:opacity-40"
                aria-label="Pista: revelar una letra"
              >
                <span className="relative">
                  <BulbIcon />
                  <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#2a75bb] text-[11px] font-bold text-white">
                    {game.hintUses ?? 1}
                  </span>
                </span>
                <span className="text-xs font-medium text-slate-600">Pista</span>
              </button>
            </div>

            {/* Las preguntas ya no van abajo: están todas en el
                tablero, en las casillas azules (techo, izquierda
                e interior). Tocá una casilla de pista para
                seleccionar su palabra; el botón Palabra muestra
                su pista en el mensaje de arriba. */}

            {game.finished && (
              <div className="space-y-2 rounded-xl bg-green-100 px-3 py-2.5 text-center">
                <p className="font-bold text-green-800">
                  ¡Partida completa! {game.score} vs {game.opponentScore ?? 0}
                </p>
                {game.targetPokemon && !game.captureDone && (
                  <button
                    type="button"
                    onClick={() => setCaptureOpen(true)}
                    className="rounded-lg bg-[#e30613] px-4 py-2 text-sm font-black text-white shadow hover:bg-red-600"
                  >
                    ¡Atrapar Pokémon salvaje!
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-white px-3 py-1 shadow">
                Palabras: {game.completedWordIds.length}/{game.puzzle.words.length}
              </span>
              <span className="rounded-full bg-white px-3 py-1 shadow">
                Plantilla: {game.puzzle.templateName ?? 'Por cruces'}
              </span>
              <span className="rounded-full bg-white px-3 py-1 shadow">
                {DIFFICULTY_LABEL[game.difficulty ?? difficulty]} · {game.puzzle.size}x{game.puzzle.cols ?? game.puzzle.size}
              </span>
              <span className="rounded-full bg-white px-3 py-1 shadow">
                Datos locales (sin llamadas a PokéAPI)
              </span>
              <button
                type="button"
                onClick={() => void newGame(difficulty)}
                disabled={loading}
                className="rounded-full bg-white px-3 py-1 font-bold shadow disabled:opacity-50"
              >
                Nueva partida
              </button>
            </div>

            <details className="rounded-xl bg-white p-4 text-sm shadow">
              <summary className="cursor-pointer font-bold">Palabras de esta partida (para verificar)</summary>
              <ul className="mt-2 list-disc pl-5">
                {game.puzzle.words.map((w) => (
                  <li key={w.id}>
                    {w.number}. {w.entry.displayName} ({w.entry.category}, {w.word.length} letras,{' '}
                    {w.direction === 'across' ? 'horizontal' : 'vertical'}
                    {w.featured ? ', protagonista' : ''})
                  </li>
                ))}
              </ul>
            </details>
          </main>
        )}
      </div>

      {/* Salir (X roja), como en la referencia. */}
      {game && (
        <button
          type="button"
          onClick={handleExit}
          className="absolute bottom-0 left-0 rounded-tr-xl bg-red-500 px-3 py-2 text-lg font-black text-white"
          aria-label="Salir de la partida"
        >
          ✕
        </button>
      )}

      {/* Fantasma de la carta que se está arrastrando: sigue al puntero. */}
      {drag && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg border-2 border-[#d9b380] bg-[#f7e8c3] text-2xl font-black text-black opacity-90 shadow-lg sm:h-14 sm:w-14 sm:text-3xl"
          style={{ left: drag.x, top: drag.y }}
        >
          {drag.letter}
        </div>
      )}

      {/* Modal de captura al terminar el crucigrama */}
      {captureOpen && game?.targetPokemon && (
        <CaptureModal
          target={game.targetPokemon}
          ball={chooseBallForGame(
            game.score,
            game.opponentScore ?? 0,
            game.hintsUsed,
            game.puzzle.words.length,
          )}
          score={game.score}
          opponentScore={game.opponentScore ?? 0}
          totalWords={game.puzzle.words.length}
          alreadyCaught={!!pokedex[game.targetPokemon.id]?.caught}
          onSeen={() => {
            if (!game.targetPokemon) return
            setPokedex((prev) => markPokemonSeen(prev, game.targetPokemon!))
          }}
          onCaught={(usedBall: BallType) => {
            if (!game.targetPokemon) return
            setPokedex((prev) => markPokemonCaught(prev, game.targetPokemon!, usedBall))
            setGame((prev) => (prev ? { ...prev, captureDone: true } : prev))
          }}
          onClose={() => {
            setCaptureOpen(false)
            setGame((prev) => (prev ? { ...prev, captureDone: true } : prev))
          }}
          onNewGame={() => {
            setCaptureOpen(false)
            void newGame(difficulty)
          }}
          onOpenPokedex={() => {
            setCaptureOpen(false)
            setGame((prev) => (prev ? { ...prev, captureDone: true } : prev))
            setPokedexOpen(true)
          }}
        />
      )}

      {/* Modal de Pokédex personal */}
      {pokedexOpen && <PokedexModal pokedex={pokedex} onClose={() => setPokedexOpen(false)} />}

      <footer className="mx-auto max-w-md px-4 pb-8 pt-2 text-center text-xs text-slate-500">
        Poke-Crucigrama es un fangame no oficial, sin lucro y sin publicidad.
        Pokémon y sus personajes son marcas de Nintendo, Game Freak y The
        Pokémon Company. Interfaz propia inspirada en la de Crossword
        Master, sin copiar su código ni sus assets.
      </footer>
    </div>
  )
}
