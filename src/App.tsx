import { useEffect, useMemo, useState } from 'react'
import CrosswordBoard from './components/CrosswordBoard'
import LetterDeck from './components/LetterDeck'
import CluesPanel from './components/CluesPanel'
import HistoryPanel from './components/HistoryPanel'
import GenerationSelector from './components/GenerationSelector'
import { getPokemonByGeneration } from './lib/pokemon-data'
import { generatePuzzle, wordCells, type Puzzle } from './lib/crossword'
import {
  clearSave,
  createGame,
  loadGame,
  loadHistory,
  placeLetter,
  recordHistory,
  saveGame,
  useHint,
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

export default function App() {
  const [game, setGame] = useState<GameState | null>(() => loadGame())
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory())
  const [loading, setLoading] = useState(false)
  const [dataSource, setDataSource] = useState<'local' | ''>('local')
  const [generation, setGeneration] = useState(1)

  useEffect(() => {
    if (game) saveGame(game)
  }, [game])

  const selectedWord = useMemo(() => {
    if (!game) return null
    return game.puzzle.words.find((w) => w.id === game.selectedWordId) ?? game.puzzle.words[0] ?? null
  }, [game])

  function newGame(gen: number) {
    setLoading(true)
    try {
      // MVP: solo Gen 1, con datos 100% locales (src/data/gen1.json).
      // Cero llamadas a PokéAPI al jugar: no hay red ni bloqueos.
      // Los datos se leen SOLO a través de la capa pokemon-data.ts.
      const pool = shuffle(getPokemonByGeneration(1)).filter((p) => p.name.length >= 4)
      const puzzle: Puzzle = generatePuzzle(pool, 6)
      setGame(createGame(puzzle, gen))
      setGeneration(gen)
      setDataSource('local')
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
    }
  }

  function handleHint() {
    if (!game) return
    setGame(useHint(game))
  }

  function handleCheck() {
    if (!game) return
    const remaining = game.puzzle.words.filter((w) => !game.completedWordIds.includes(w.id))
    setGame({
      ...game,
      message:
        remaining.length === 0
          ? `¡Partida completa! Puntaje final: ${game.score}.`
          : `Te faltan ${remaining.length} palabra(s). Seguí con el mazo o pedí una pista.`,
    })
  }

  function handleNewGame() {
    clearSave()
    void newGame(generation)
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="bg-poke-red text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4">
          <div>
            <h1 className="text-2xl font-extrabold">Poke-Crucigrama</h1>
            <p className="text-sm text-red-100">
              Crucigrama por turnos con Pokémon · Gen 1 · Sin publicidad
            </p>
          </div>
          <div className="rounded-lg bg-white px-3 py-2 text-center text-slate-800">
            <div className="text-xs font-bold uppercase text-slate-500">Puntaje</div>
            <div className="text-2xl font-extrabold">{game?.score ?? 0}</div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 py-6">
        <p className="rounded-lg bg-yellow-100 px-3 py-2 text-sm text-yellow-900">
          Fangame no oficial, hecho por fans y sin fines de lucro. No está
          afiliado a Nintendo, Game Freak ni The Pokémon Company.
        </p>

        {!game && (
          <section className="rounded-xl bg-white p-6 text-center shadow">
            <h2 className="text-xl font-bold">¿Cómo se juega?</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
              Completá el crucigrama con nombres de Pokémon de la Generación
              1. Tocá una casilla, usá las letras del mazo de 5 y sumá 1 punto
              por letra correcta. Al completar una palabra, ganás puntos extra
              iguales a su longitud. Sin límite de tiempo y sin publicidad.
            </p>
            <div className="mx-auto mt-4 max-w-xs">
              <GenerationSelector generation={generation} onSelect={setGeneration} disabled={loading} />
            </div>
            <button
              type="button"
              onClick={() => void newGame(generation)}
              disabled={loading}
              className="mt-4 rounded-lg bg-poke-red px-6 py-3 font-bold text-white shadow hover:bg-red-700 disabled:opacity-50"
            >
              {loading ? 'Generando crucigrama…' : 'Empezar partida'}
            </button>
          </section>
        )}

        {game && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white px-3 py-1 text-sm shadow">
                Palabras: {game.completedWordIds.length}/{game.puzzle.words.length}
              </span>
              <span className="rounded-full bg-white px-3 py-1 text-sm shadow">
                Pistas usadas: {game.hintsUsed}
              </span>
              <span className="rounded-full bg-white px-3 py-1 text-sm shadow">
                Datos: {dataSource === 'local' ? 'Locales (sin llamadas a PokéAPI)' : 'Guardado'}
              </span>
              {game.finished && (
                <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-bold text-green-800">
                  ¡Partida completa!
                </span>
              )}
            </div>

            <p role="status" className="rounded-lg bg-white px-3 py-2 text-sm shadow">
              {game.message}
            </p>

            <div className="grid gap-4 lg:grid-cols-[auto_1fr]">
              <div className="space-y-4">
                <CrosswordBoard game={game} puzzle={game.puzzle} onSelectCell={handleSelectCell} />
                <LetterDeck deck={game.deck} onPick={(letter) => handlePickLetter(letter)} disabled={game.finished || loading} />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleHint}
                    disabled={game.finished}
                    className="rounded-lg bg-poke-yellow px-4 py-2 font-bold text-slate-900 shadow hover:bg-yellow-400 disabled:opacity-50"
                  >
                    Pista
                  </button>
                  <button
                    type="button"
                    onClick={handleCheck}
                    className="rounded-lg bg-poke-blue px-4 py-2 font-bold text-white shadow hover:bg-blue-700"
                  >
                    Comprobar
                  </button>
                  <button
                    type="button"
                    onClick={handleNewGame}
                    disabled={loading}
                    className="rounded-lg bg-white px-4 py-2 font-bold shadow hover:bg-slate-200 disabled:opacity-50"
                  >
                    Nueva partida
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {selectedWord && (
                  <div className="flex items-center gap-3 rounded-xl bg-white p-4 shadow">
                    <img
                      src={selectedWord.pokemon.spriteUrl}
                      alt={`Sprite de ${selectedWord.pokemon.displayName}`}
                      width={96}
                      height={96}
                      loading="lazy"
                      className="h-24 w-24 object-contain"
                    />
                    <div>
                      <p className="text-sm font-bold text-slate-500">
                        Palabra {selectedWord.number} · {selectedWord.direction === 'across' ? 'Horizontal' : 'Vertical'}
                      </p>
                      <p className="font-bold">
                        {game.completedWordIds.includes(selectedWord.id)
                          ? selectedWord.pokemon.displayName
                          : '¿Quién es este Pokémon?'}
                      </p>
                      <p className="text-sm text-slate-600">{selectedWord.pokemon.description}</p>
                    </div>
                  </div>
                )}
                <CluesPanel
                  words={game.puzzle.words}
                  completedWordIds={game.completedWordIds}
                  selectedWordId={game.selectedWordId}
                  onSelectWord={(id) => setGame({ ...game, selectedWordId: id })}
                />
                <HistoryPanel history={history} />
              </div>
            </div>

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
              <p className="mt-2 text-xs text-slate-500">
                Las respuestas se muestran acá solo para verificar el MVP; en
                una versión futura se pueden ocultar hasta terminar.
              </p>
            </details>
          </>
        )}

        {!game && <HistoryPanel history={history} />}
      </main>

      <footer className="mx-auto max-w-5xl px-4 pb-6 text-center text-xs text-slate-500">
        Poke-Crucigrama es un fangame no oficial, sin lucro y sin publicidad.
        Pokémon y sus personajes son marcas de Nintendo, Game Freak y The
        Pokémon Company. Los datos son locales (generados una vez desde la
        API pública PokéAPI, sin llamadas en vivo al jugar); los sprites se
        cargan desde la URL pública de sprites de PokéAPI. La dinámica está
        inspirada en Crossword Master, sin copiar su código, sus assets ni
        su interfaz.
      </footer>
    </div>
  )
}
