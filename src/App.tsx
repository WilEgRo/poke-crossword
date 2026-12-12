import { useEffect, useMemo, useState } from 'react'
import CrosswordBoard from './components/CrosswordBoard'
import LetterDeck from './components/LetterDeck'
import CluesPanel from './components/CluesPanel'
import HistoryPanel from './components/HistoryPanel'
import GenerationSelector from './components/GenerationSelector'
import { getPokemonByGeneration } from './lib/pokemon-data'
import { generatePuzzle, makeClue, type Puzzle } from './lib/crossword'
import {
  addLetterToDeck,
  clearSave,
  createGame,
  loadGame,
  loadHistory,
  passTurn,
  placeLetter,
  recordHistory,
  saveGame,
  swapDeck,
  useHint,
  useWordHint,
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
  const [loading, setLoading] = useState(false)
  const [generation, setGeneration] = useState(1)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [hasSave, setHasSave] = useState(() => loadGame() !== null)

  useEffect(() => {
    if (game) saveGame(game)
  }, [game])

  const selectedWord = useMemo(() => {
    if (!game) return null
    return game.puzzle.words.find((w) => w.id === game.selectedWordId) ?? game.puzzle.words[0] ?? null
  }, [game])

  // Defensa: si una partida vieja guardada trae una palabra sin
  // `clue`, se reconstruye desde su Pokémon en vez de romper al
  // leer `selectedWord.clue.kind` (App.tsx:359).
  const selectedClue = useMemo(() => {
    if (!selectedWord) return null
    return selectedWord.clue ?? makeClue(selectedWord.pokemon, selectedWord.id)
  }, [selectedWord])

  // Nivel del tablero: cantidad de palabras - 1 (en la referencia es Nivel 4).
  const level = game ? Math.max(1, Math.min(9, game.puzzle.words.length - 1)) : 4

  function newGame(gen: number) {
    setLoading(true)
    try {
      // MVP: solo Gen 1, con datos 100% locales (src/data/gen1.json).
      // Cero llamadas a PokéAPI al jugar: no hay red ni bloqueos.
      const pool = shuffle(getPokemonByGeneration(1)).filter((p) => p.name.length >= 4)
      const puzzle: Puzzle = generatePuzzle(pool, 6)
      setGame(createGame(puzzle, gen))
      setGeneration(gen)
      setHasSave(true)
      setSettingsOpen(false)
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
    const words = wordsAt(game.puzzle, row, col)
    if (words.length === 0) return
    const current = words.find((w) => w.id === game.selectedWordId)
    const next = current ?? words[0]
    setGame({ ...game, selectedCell: { row, col }, selectedWordId: next.id })
  }

  function handlePickLetter(letter: string) {
    if (!game || !game.selectedCell) {
      setGame((prev) => (prev ? { ...prev, message: 'Primero tocá una casilla del tablero.' } : prev))
      return
    }
    const result = placeLetter(game, game.selectedCell.row, game.selectedCell.col, letter)
    setGame(result.state)
    if (result.state.finished && !game.finished) {
      setHistory(recordHistory(result.state))
      clearSave()
      setHasSave(false)
    }
  }

  function handleExit() {
    // Volver al inicio sin borrar el guardado: se puede continuar.
    setGame(null)
    setHasSave(loadGame() !== null)
    setSettingsOpen(false)
  }

  return (
    <div className="relative min-h-screen bg-white text-slate-800">
      <div className="mx-auto max-w-md px-3 pb-10 pt-2">
        {/* Barra superior: atrás y ajustes. Sin monedas. */}
        <header className="flex items-center justify-between py-2">
          <button
            type="button"
            onClick={handleExit}
            className="text-[#2a75bb] hover:text-blue-700"
            aria-label="Volver al inicio"
          >
            <BackIcon />
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen((v) => !v)}
            className="text-[#2a75bb] hover:text-blue-700"
            aria-label="Ajustes"
          >
            <GearIcon />
          </button>
        </header>

        {settingsOpen && (
          <section className="mb-3 rounded-xl border border-slate-200 bg-white p-4 shadow">
            <h2 className="text-sm font-bold">Ajustes</h2>
            <div className="mt-2">
              <GenerationSelector generation={generation} onSelect={setGeneration} disabled={loading} />
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => void newGame(generation)}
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
              Crucigrama por turnos con Pokémon · Gen 1 · Sin publicidad.
              Tocá una casilla, usá las letras del mazo de 5 y sumá 1 punto
              por letra correcta. Al completar una palabra, ganás puntos
              extra iguales a su longitud.
            </p>
            <div className="mx-auto max-w-xs text-left">
              <GenerationSelector generation={generation} onSelect={setGeneration} disabled={loading} />
            </div>
            {hasSave && (
              <button
                type="button"
                onClick={() => setGame(loadGame())}
                className="w-full max-w-xs rounded-xl border-2 border-[#2a75bb] px-6 py-3 font-bold text-[#2a75bb]"
              >
                Continuar partida guardada
              </button>
            )}
            <button
              type="button"
              onClick={() => void newGame(generation)}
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
            <CrosswordBoard game={game} puzzle={game.puzzle} onSelectCell={handleSelectCell} />

            {/* Mazo de letras + botón +. */}
            <LetterDeck
              deck={game.deck}
              onPick={(letter) => handlePickLetter(letter)}
              disabled={game.finished || loading}
              plusUses={game.plusUses ?? 1}
              onAddLetter={() => setGame((prev) => (prev ? addLetterToDeck(prev) : prev))}
            />

            <p role="status" className="rounded-lg bg-slate-50 px-3 py-2 text-center text-sm text-slate-700">
              {game.message}
            </p>

            {/* Barra de acciones: Cambiar / Pasar / Palabra / Pista. */}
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
                onClick={() => setGame((prev) => (prev ? useHint(prev) : prev))}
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

            {/* Palabra seleccionada: LA MISMA pista que su casilla
                del tablero (una sola fuente de verdad). La casilla
                nunca muestra el nombre, así que el panel tampoco:
                si la pista es el sprite, el panel muestra ese mismo
                sprite y pregunta el nombre; si es texto, muestra
                ese mismo texto. El nombre solo aparece cuando la
                palabra está completa. */}
            {selectedWord && selectedClue && (
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                {selectedClue.kind === 'sprite' && selectedClue.spriteUrl && (
                  <img
                    src={selectedClue.spriteUrl}
                    alt="Pista: sprite del Pokémon"
                    width={72}
                    height={72}
                    loading="lazy"
                    className="h-16 w-16 object-contain"
                  />
                )}
                <div>
                  <p className="text-xs font-bold text-slate-500">
                    Palabra {selectedWord.number} ·{' '}
                    {selectedWord.direction === 'across' ? 'Horizontal' : 'Vertical'} ·{' '}
                    {selectedWord.word.length} letras
                  </p>
                  {game.completedWordIds.includes(selectedWord.id) ? (
                    <p className="font-bold">{selectedWord.pokemon.displayName} ¡Completada!</p>
                  ) : selectedClue.kind === 'sprite' ? (
                    <p className="font-bold">Adiviná el nombre de este Pokémon</p>
                  ) : (
                    <p className="whitespace-pre-line font-bold">{selectedClue.text}</p>
                  )}
                  {selectedClue.kind === 'text' && (
                    <p className="text-sm text-slate-600">
                      Esa es la pista de la casilla azul. Escribí el nombre con las letras del mazo.
                    </p>
                  )}
                </div>
              </div>
            )}

            {game.finished && (
              <p className="rounded-xl bg-green-100 px-3 py-2 text-center font-bold text-green-800">
                ¡Partida completa! {game.score} vs {game.opponentScore ?? 0}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-white px-3 py-1 shadow">
                Palabras: {game.completedWordIds.length}/{game.puzzle.words.length}
              </span>
              <span className="rounded-full bg-white px-3 py-1 shadow">
                Datos locales (sin llamadas a PokéAPI)
              </span>
              <button
                type="button"
                onClick={() => void newGame(generation)}
                disabled={loading}
                className="rounded-full bg-white px-3 py-1 font-bold shadow disabled:opacity-50"
              >
                Nueva partida
              </button>
            </div>

            <CluesPanel
              words={game.puzzle.words}
              completedWordIds={game.completedWordIds}
              selectedWordId={game.selectedWordId}
              onSelectWord={(id) => setGame({ ...game, selectedWordId: id })}
            />
            <HistoryPanel history={history} />

            <details className="rounded-xl bg-white p-4 text-sm shadow">
              <summary className="cursor-pointer font-bold">Palabras de esta partida (para verificar)</summary>
              <ul className="mt-2 list-disc pl-5">
                {game.puzzle.words.map((w) => (
                  <li key={w.id}>
                    {w.number}. {w.pokemon.displayName} ({w.word.length} letras,{' '}
                    {w.direction === 'across' ? 'horizontal' : 'vertical'})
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

      <footer className="mx-auto max-w-md px-4 pb-8 pt-2 text-center text-xs text-slate-500">
        Poke-Crucigrama es un fangame no oficial, sin lucro y sin publicidad.
        Pokémon y sus personajes son marcas de Nintendo, Game Freak y The
        Pokémon Company. Interfaz propia inspirada en la de Crossword
        Master, sin copiar su código ni sus assets.
      </footer>
    </div>
  )
}
