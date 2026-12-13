import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import CrosswordBoard from './components/CrosswordBoard'
import LetterDeck, { type DeckCardLock } from './components/LetterDeck'
import HistoryPanel from './components/HistoryPanel'
import DifficultySelector from './components/DifficultySelector'
import CaptureModal from './components/CaptureModal'
import PokedexModal from './components/PokedexModal'
import MedalCaseModal from './components/MedalCaseModal'
import GymResultModal from './components/GymResultModal'
import BagModal from './components/BagModal'
import ZoneDetailModal from './components/ZoneDetailModal'
import { ITEM_SPRITES, consumeBagItem, loadBag, rewardBagForWin, type BagItems } from './lib/bag'
import { downloadProgressBackup, importProgressBackupText } from './lib/backup'
import { REGIONAL_DEX_SET } from './lib/regional-dex'
import {
  ATTACK_SPECS,
  BUDDY_STATUS_LABEL,
  autoAttackIntervalSec,
  formatTime,
  pickAttackForTarget,
  pickBuddyRivalEffect,
  pickBuddyStatusInflicted,
  wildHpPercent,
  type BuddyStatus,
} from './lib/battle'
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
  getTargetPokemonByDexNumber,
  getTargetVisibility,
  loadBuddyId,
  loadPokedex,
  markPokemonCaught,
  markPokemonSeen,
  pokemonDexNumber,
  saveBuddyId,
  selectTargetPokemon,
  type BallType,
  type PokedexMap,
} from './lib/pokedex'
import {
  REGIONS,
  earnBadge,
  getActiveDailyEvent,
  getRegionById,
  getZoneById,
  getZoneStatuses,
  incrementGymStreak,
  incrementStreak,
  loadBadges,
  loadGymStreak,
  loadStreak,
  resetGymStreak,
  type BadgeMap,
  type RegionId,
  type ZoneId,
} from './lib/world'
import {
  clearSave,
  createGame,
  loadGame,
  loadHistory,
  placePending,
  recordHistory,
  removePending,
  returnPending,
  saveGame,
  swapDeck,
  useHint,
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
  const [badges, setBadges] = useState<BadgeMap>(() => loadBadges())
  const [bag, setBag] = useState<BagItems>(() => loadBag())
  const [lastRewardSummary, setLastRewardSummary] = useState<string>('')
  const [buddyId, setBuddyId] = useState<string>(() => loadBuddyId())
  const [streak, setStreak] = useState<number>(() => loadStreak())
  const [gymStreak, setGymStreak] = useState<number>(() => loadGymStreak())
  const [loading, setLoading] = useState(false)
  const [difficulty, setDifficulty] = useState<Difficulty>(() => loadGame()?.difficulty ?? 'facil')
  const [selectedRegionId, setSelectedRegionId] = useState<RegionId>(() => loadGame()?.regionId ?? 'kanto')
  const [selectedBiomeId, setSelectedBiomeId] = useState<ZoneId>(() => loadGame()?.biomeId ?? 'z1')
  const [zonePopupId, setZonePopupId] = useState<ZoneId | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [pokedexOpen, setPokedexOpen] = useState(false)
  const [medalsOpen, setMedalsOpen] = useState(false)
  const [bagOpen, setBagOpen] = useState(false)
  const [captureOpen, setCaptureOpen] = useState(false)
  const [gymResultOpen, setGymResultOpen] = useState(false)
  const [hasSave, setHasSave] = useState(() => loadGame() !== null)
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const backupFileInputRef = useRef<HTMLInputElement | null>(null)

  function showBackupNotice(ok: boolean, text: string) {
    setBackupNotice({ ok, text })
    window.setTimeout(() => {
      setBackupNotice((prev) => (prev?.text === text ? null : prev))
    }, 5000)
  }

  function handleDownloadProgress() {
    const filename = downloadProgressBackup()
    showBackupNotice(true, `Progreso descargado (${filename}). Guardalo para cargarlo en otro dispositivo.`)
  }

  async function handleImportBackupFile(file: File | null) {
    if (!file) return
    try {
      const text = await file.text()
      const res = importProgressBackupText(text)
      if (!res.ok) {
        showBackupNotice(false, res.error)
        return
      }
      setPokedex(loadPokedex())
      setBadges(loadBadges())
      setBag(loadBag())
      setBuddyId(loadBuddyId())
      setStreak(loadStreak())
      setGymStreak(loadGymStreak())
      setHistory(loadHistory())
      const saved = loadGame()
      setHasSave(saved !== null)
      if (saved) {
        setDifficulty(saved.difficulty)
        if (saved.regionId) setSelectedRegionId(saved.regionId)
        if (saved.biomeId) setSelectedBiomeId(saved.biomeId)
      }
      showBackupNotice(true, '¡Partida cargada! Se restauraron tu Pokédex, Medallas, Mochila y rachas.')
    } catch {
      showBackupNotice(false, 'No se pudo leer el archivo seleccionado.')
    }
  }

  const [drag, setDrag] = useState<{ letter: string; index: number; x: number; y: number } | null>(null)
  const [dropTarget, setDropTarget] = useState<{ row: number; col: number } | null>(null)
  const [selectedDeckIndex, setSelectedDeckIndex] = useState<number | null>(null)
  const dragMovedRef = useRef(false)
  const dragStartRef = useRef<{ x: number; y: number } | null>(null)
  const dropTargetRef = useRef<{ row: number; col: number } | null>(null)

  // Estados de batalla del Pokémon salvaje (ataques, curación por combo y PS)
  const [battleBanner, setBattleBanner] = useState<{ text: string; colorClass: string } | null>(null)
  const [smokeCells, setSmokeCells] = useState<Set<string>>(() => new Set())
  const [rockCells, setRockCells] = useState<Set<string>>(() => new Set())
  const [lockedCards, setLockedCards] = useState<Record<number, DeckCardLock>>({})
  const [confused, setConfused] = useState(false)
  const [burned, setBurned] = useState(false)
  const [paralyzed, setParalyzed] = useState(false)
  const [sleepTapsLeft, setSleepTapsLeft] = useState(0)
  const [wildStunned, setWildStunned] = useState(false)
  const [targetHit, setTargetHit] = useState(false)
  const [buddyStatus, setBuddyStatus] = useState<BuddyStatus>('ok')
  const [buddyRecoveryTurns, setBuddyRecoveryTurns] = useState(0)
  const [buddyAttacking, setBuddyAttacking] = useState(false)
  const lastAutoAttackSecRef = useRef(0)

  function clearAllStatuses() {
    setSmokeCells(new Set())
    setRockCells(new Set())
    setLockedCards({})
    setConfused(false)
    setBurned(false)
    setParalyzed(false)
    setSleepTapsLeft(0)
  }

  function flashBanner(text: string, colorClass: string, durationMs = 3400) {
    setBattleBanner({ text, colorClass })
    window.setTimeout(() => {
      setBattleBanner((prev) => (prev?.text === text ? null : prev))
    }, durationMs)
  }

  function triggerWildAttack(currentGame: GameState) {
    if (currentGame.finished) return
    if (wildStunned) {
      setWildStunned(false)
      flashBanner('💫 ¡El Pokémon salvaje estaba aturdido y no pudo atacar!', 'bg-[#2563EB] text-white')
      return
    }
    const wildName =
      currentGame.targetPokemon && getTargetVisibility(pokedex, currentGame.targetPokemon.id) !== 'unseen'
        ? currentGame.targetPokemon.displayName
        : 'Pokémon salvaje'

    // Si tu Compañero está sano, tiene 55% de interceptar el golpe para salvarte,
    // pero queda Aturdido, Dormido o Envenenado (y ya no te protege hasta recuperarse).
    if (buddyStatus === 'ok' && Math.random() < 0.55) {
      const inflicted = pickBuddyStatusInflicted()
      setBuddyStatus(inflicted)
      setBuddyRecoveryTurns(2)
      const label = BUDDY_STATUS_LABEL[inflicted].label
      flashBanner(
        `🛡️ ¡${buddyEntry?.displayName ?? 'Tu compañero'} interceptó el ataque de ${wildName}, pero quedó ${label}!`,
        'bg-[#111827] text-white',
        4200,
      )
      return
    }

    const kind = pickAttackForTarget(currentGame.targetPokemon)
    const spec = ATTACK_SPECS[kind]
    flashBanner(`⚡ ¡${wildName} usó ${spec.name}! ${spec.description}`, spec.colorClass, 4200)

    if (kind === 'smoke') {
      const candidates: string[] = []
      for (let r = 0; r < currentGame.puzzle.size; r++) {
        for (let c = 0; c < (currentGame.puzzle.cols ?? currentGame.puzzle.size); c++) {
          if (currentGame.puzzle.cells[r]?.[c]?.type === 'letter') candidates.push(`${r},${c}`)
        }
      }
      setSmokeCells(new Set(shuffle(candidates).slice(0, 12)))
    } else if (kind === 'freeze' || kind === 'web') {
      const indices = shuffle(currentGame.deck.map((_, i) => i)).slice(0, Math.min(2, currentGame.deck.length))
      const next: Record<number, DeckCardLock> = {}
      for (const idx of indices) next[idx] = { kind, hitsLeft: 2 }
      setLockedCards(next)
      setSelectedDeckIndex(null)
    } else if (kind === 'confusion') {
      setConfused(true)
      window.setTimeout(() => setConfused(false), 10000)
    } else if (kind === 'burn') {
      setBurned(true)
    } else if (kind === 'paralysis') {
      setParalyzed(true)
      setSelectedDeckIndex(null)
      window.setTimeout(() => setParalyzed(false), 2000)
    } else if (kind === 'sleep') {
      setSleepTapsLeft(3)
    } else if (kind === 'rockslide') {
      const empties: string[] = []
      for (let r = 0; r < currentGame.puzzle.size; r++) {
        for (let c = 0; c < (currentGame.puzzle.cols ?? currentGame.puzzle.size); c++) {
          const key = `${r},${c}`
          if (currentGame.puzzle.cells[r]?.[c]?.type === 'letter' && !currentGame.filled[key]) {
            empties.push(key)
          }
        }
      }
      setRockCells(new Set(shuffle(empties).slice(0, 3)))
    } else if (kind === 'whirlpool') {
      setGame((prev) => (prev ? returnPending(prev) : prev))
    } else if (kind === 'roar') {
      setGame((prev) => (prev ? { ...prev, elapsedSeconds: (prev.elapsedSeconds ?? 0) + 15 } : prev))
    }
  }

  const dailyEvent = useMemo(() => getActiveDailyEvent(), [])
  const activeRegion = getRegionById(game?.regionId ?? selectedRegionId)
  const zoneStatuses = useMemo(
    () => getZoneStatuses(pokedex, badges, activeRegion.id),
    [pokedex, badges, activeRegion.id],
  )
  const unlockedCount = useMemo(() => zoneStatuses.filter((z) => z.unlocked).length, [zoneStatuses])
  const activeBiome = getZoneById(activeRegion.id, game?.biomeId ?? selectedBiomeId)
  const selectedGym = getZoneById(selectedRegionId, selectedBiomeId)
  const selectedZoneStatus = useMemo(
    () => zoneStatuses.find((z) => z.zone.id === selectedBiomeId) ?? zoneStatuses[0],
    [zoneStatuses, selectedBiomeId],
  )
  const regionBadgesEarned = useMemo(
    () => zoneStatuses.filter((z) => z.hasBadge).length,
    [zoneStatuses],
  )

  const allPokemonEntries = useMemo(
    () =>
      getFullWords()
        .filter((w) => w.category === 'pokemon')
        .sort((a, b) => pokemonDexNumber(a.id) - pokemonDexNumber(b.id)),
    [],
  )

  const buddyEntry = useMemo(
    () =>
      allPokemonEntries.find((p) => p.id === buddyId) ??
      allPokemonEntries.find((p) => p.id === 'pokemon-25') ??
      allPokemonEntries[0],
    [allPokemonEntries, buddyId],
  )

  // Pokédex regional completa según la REGIÓN elegida (Kanto 151, Johto 251, Hoenn 202)
  const regionDexSet = REGIONAL_DEX_SET[activeRegion.id]
  const dexTotalForRegion = useMemo(
    () => allPokemonEntries.filter((p) => regionDexSet.has(pokemonDexNumber(p.id))).length,
    [allPokemonEntries, regionDexSet],
  )
  const caughtForRegion = useMemo(
    () =>
      allPokemonEntries.filter((p) => regionDexSet.has(pokemonDexNumber(p.id)) && pokedex[p.id]?.caught).length,
    [allPokemonEntries, regionDexSet, pokedex],
  )
  const caughtTotal = useMemo(() => Object.values(pokedex).filter((r) => r.caught).length, [pokedex])
  const dexPct = dexTotalForRegion > 0 ? Math.round((caughtForRegion / dexTotalForRegion) * 100) : 0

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

  // Cronómetro de batalla (normal sube; Gimnasio es CONTRARRELOJ — si llega a 0 perdés!)
  useEffect(() => {
    if (!game || game.finished || game.gymFailed || captureOpen || gymResultOpen || pokedexOpen || medalsOpen || settingsOpen) return
    const timer = window.setInterval(() => {
      setGame((prev) => {
        if (!prev || prev.finished || prev.gymFailed) return prev
        const step = burned ? 2 : 1
        const nextSec = (prev.elapsedSeconds ?? 0) + step
        if (prev.isGymBattle) {
          const left = Math.max(0, (prev.gymTimeLeft ?? 0) - step)
          if (left <= 0) {
            clearSave()
            setHasSave(false)
            setGymStreak(resetGymStreak())
            setGymResultOpen(true)
            return { ...prev, elapsedSeconds: nextSec, gymTimeLeft: 0, gymFailed: true, finished: true }
          }
          return { ...prev, elapsedSeconds: nextSec, gymTimeLeft: left }
        }
        return { ...prev, elapsedSeconds: nextSec }
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [game?.finished, game?.gymFailed, Boolean(game), burned, captureOpen, gymResultOpen, pokedexOpen, medalsOpen, settingsOpen])

  // Ataque automático por tiempo en Medio (50s) y Difícil / Gimnasios (35s)
  useEffect(() => {
    if (!game || game.finished || game.gymFailed || captureOpen || gymResultOpen || pokedexOpen || medalsOpen || settingsOpen) return
    const interval = autoAttackIntervalSec(game.difficulty)
    if (!interval) return
    const sec = game.elapsedSeconds ?? 0
    if (sec > 0 && sec - lastAutoAttackSecRef.current >= interval) {
      lastAutoAttackSecRef.current = sec
      triggerWildAttack(game)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.elapsedSeconds])

  // Confusión: baraja el mazo cada 2.5 segundos mientras esté activa
  useEffect(() => {
    if (!confused || !game || game.finished) return
    const t = window.setInterval(() => {
      setGame((prev) => (prev ? { ...prev, deck: shuffle(prev.deck) } : prev))
    }, 2500)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confused, game?.finished])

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
    const nextStreak = incrementStreak()
    setStreak(nextStreak)
    let nextGymStreak = gymStreak
    if (completed.isGymBattle) {
      nextGymStreak = incrementGymStreak()
      setGymStreak(nextGymStreak)
    }
    const reward = rewardBagForWin(bag, {
      isGym: Boolean(completed.isGymBattle),
      wrongCount: completed.wrongCount ?? 0,
      newGymStreak: nextGymStreak,
    })
    setBag(reward.bag)
    setLastRewardSummary(reward.summary)
    clearSave()
    setHasSave(false)
    if (completed.isGymBattle) {
      if (completed.regionId && completed.biomeId) {
        setBadges((prev) => earnBadge(prev, completed.regionId!, completed.biomeId!))
      }
      setGymResultOpen(true)
      return
    }
    if (completed.targetPokemon && !completed.captureDone) {
      setCaptureOpen(true)
    }
  }

  function newGame(
    diff: Difficulty = difficulty,
    zoneId: ZoneId = selectedBiomeId,
    regionId: RegionId = selectedRegionId,
    gymMode = false,
  ) {
    setLoading(true)
    try {
      // Los Gimnasios SIEMPRE se juegan en Difícil (13x13, todas las generaciones, contrarreloj).
      const effectiveDiff: Difficulty = gymMode ? 'dificil' : diff
      const region = getRegionById(regionId)
      const zone = getZoneById(region.id, zoneId)
      // En Fácil usamos la Pokédex regional completa de la región activa (Kanto 151 / Johto 251 / Hoenn 202);
      // Medio (Gen 1–3) y Difícil (Gen 1–9) se mantienen iguales en todas las regiones.
      const regionalDexForFacil = effectiveDiff === 'facil' ? REGIONAL_DEX_SET[region.id] : null
      const pool = shuffle(getWordPoolForDifficulty(effectiveDiff, regionalDexForFacil))
      const puzzle: Puzzle = generatePuzzle(pool, effectiveDiff, 10)
      const excludeIds = new Set(puzzle.words.map((w) => w.entry.id))

      let target
      let isEventEncounter = false
      let gymInfo: { leaderName: string; badgeName: string; badgeUrl: string | null } | undefined

      if (gymMode) {
        target =
          getTargetPokemonByDexNumber(zone.aceDexNumber, false) ??
          selectTargetPokemon(effectiveDiff, pokedex, excludeIds, zone, dailyEvent, streak).target
        gymInfo = { leaderName: zone.leaderName, badgeName: zone.badgeName, badgeUrl: zone.badgeUrl }
      } else {
        const picked = selectTargetPokemon(effectiveDiff, pokedex, excludeIds, zone, dailyEvent, streak)
        target = picked.target
        isEventEncounter = picked.isEventEncounter
      }

      setGame(
        createGame(
          puzzle,
          DIFFICULTY_MAX_GEN[effectiveDiff],
          effectiveDiff,
          target,
          zone.id,
          isEventEncounter,
          region.id,
          gymInfo,
        ),
      )
      setSelectedDeckIndex(null)
      setDrag(null)
      setDropTarget(null)
      clearAllStatuses()
      setWildStunned(false)
      setBuddyStatus('ok')
      setBuddyRecoveryTurns(0)
      setBattleBanner(null)
      lastAutoAttackSecRef.current = 0
      if (!gymMode) setDifficulty(diff)
      setSelectedRegionId(region.id)
      setSelectedBiomeId(zone.id)
      setHasSave(true)
      setSettingsOpen(false)
      setCaptureOpen(false)
      setGymResultOpen(false)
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
    if (!game || paralyzed) return
    const result = validatePending(game)
    let nextState = result.state
    setSelectedDeckIndex(null)

    const buddyName = buddyEntry?.displayName ?? 'Tu compañero'
    const rivalEffect = pickBuddyRivalEffect(buddyEntry?.types ?? [])
    let addedGymSeconds = 0

    if (result.fullDeckCombo) {
      clearAllStatuses()
      setBuddyStatus('ok')
      setBuddyRecoveryTurns(0)
      setWildStunned(true)
      setBuddyAttacking(true)
      setTargetHit(true)
      window.setTimeout(() => {
        setBuddyAttacking(false)
        setTargetHit(false)
      }, 600)
      if (nextState.isGymBattle) {
        addedGymSeconds += 35
        flashBanner(
          `${rivalEffect.emoji} ¡COMBO 5 CARTAS! ${buddyName} ${rivalEffect.verb} al rival · +35 s extra al reloj.`,
          'bg-[#2563EB] text-white',
          4200,
        )
      } else {
        flashBanner(
          `🔥 ¡COMBO 5 CARTAS! ${buddyName} curó los estados y aturdió al salvaje.`,
          'bg-[#2563EB] text-white',
          4200,
        )
      }
    } else if (result.correct > 0) {
      if (burned) setBurned(false)
      if (confused) setConfused(false)
      if (buddyStatus !== 'ok' && buddyRecoveryTurns > 0) {
        const left = buddyRecoveryTurns - 1
        setBuddyRecoveryTurns(left)
        if (left <= 0) setBuddyStatus('ok')
      }
    }

    if (result.completedWords.length > 0) {
      setBuddyStatus('ok')
      setBuddyRecoveryTurns(0)
      setBuddyAttacking(true)
      setTargetHit(true)
      window.setTimeout(() => {
        setBuddyAttacking(false)
        setTargetHit(false)
      }, 600)
      if (nextState.isGymBattle && !result.fullDeckCombo) {
        const bonusSec = result.completedWords.length * 20
        addedGymSeconds += bonusSec
        flashBanner(
          `${rivalEffect.emoji} ¡${buddyName} ${rivalEffect.verb} al Pokémon del Líder! +${bonusSec} s extra.`,
          'bg-[#111827] text-white',
          3400,
        )
      } else if (!result.fullDeckCombo) {
        flashBanner(
          `💥 ¡${buddyName} atacó! El Pokémon salvaje perdió PS.`,
          'bg-[#111827] text-white',
          3000,
        )
      }
    }

    if (addedGymSeconds > 0 && nextState.isGymBattle) {
      nextState = { ...nextState, gymTimeLeft: (nextState.gymTimeLeft ?? 0) + addedGymSeconds }
    }

    setGame(nextState)

    if (nextState.finished && !game.finished) {
      clearAllStatuses()
      onGameCompleted(nextState)
      return
    }

    if (result.wrong > 0) {
      triggerWildAttack(nextState)
    }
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
          <header className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#111827] bg-white px-4 py-2.5 shadow-md">
            <div className="flex items-center gap-2.5">
              <PokeballMini />
              <div>
                <h1 className="font-display text-lg font-extrabold leading-tight text-[#111827] sm:text-xl">
                  PokéGrama
                </h1>
                <p className="text-[11px] font-medium text-[#4B5563]">Crucigramas de Pokémon</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setBagOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-[#111827] bg-white px-2.5 py-1.5 font-display text-xs font-extrabold text-[#111827] transition hover:bg-[#F3F4F6] sm:text-sm"
              >
                <img
                  src={ITEM_SPRITES.bagPouch}
                  alt=""
                  className="h-5 w-5 object-contain [image-rendering:pixelated]"
                />
                <span className="hidden sm:inline">Mochila</span>
              </button>
              <button
                type="button"
                onClick={() => setMedalsOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111827] bg-[#FFEEDE] px-2.5 py-1.5 font-display text-xs font-extrabold text-[#2A1700] transition hover:brightness-95 sm:px-3 sm:text-sm"
              >
                <span>🏅</span>
                <span className="font-mono">
                  {regionBadgesEarned}/9
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPokedexOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111827] bg-white px-2.5 py-1.5 font-display text-xs font-bold text-[#111827] transition hover:bg-[#F3F4F6] sm:px-3 sm:text-sm"
              >
                <PokeballMini size="sm" />
                <span className="font-mono">
                  {caughtForRegion}/{dexTotalForRegion}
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
              <div className="mt-4 border-t border-[#E5E7EB] pt-3">
                <p className="font-display text-xs font-extrabold uppercase tracking-wider text-[#4B5563]">
                  Guardar o cambiar de dispositivo
                </p>
                <p className="mt-0.5 text-xs text-[#4B5563]">
                  Descargá tu progreso en un archivo <code className="font-mono">.json</code> para llevar tu Pokédex, Medallas y Mochila a otro teléfono o PC.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadProgress}
                    className="rounded-xl border-2 border-b-4 border-[#111827] bg-[#111827] px-3.5 py-2 font-display text-xs font-extrabold text-white transition hover:bg-[#1F2937] active:translate-y-0.5 active:border-b-2"
                  >
                    Descargar progreso
                  </button>
                  <button
                    type="button"
                    onClick={() => backupFileInputRef.current?.click()}
                    className="rounded-xl border-2 border-b-4 border-[#111827] bg-white px-3.5 py-2 font-display text-xs font-extrabold text-[#111827] transition hover:bg-[#F3F4F6] active:translate-y-0.5 active:border-b-2"
                  >
                    Cargar partida
                  </button>
                </div>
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
                    <span>Pokédex de {activeRegion.name}</span>
                    <span className="font-mono font-bold text-[#111827]">
                      {caughtForRegion} / {dexTotalForRegion} ({dexPct}%)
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
                  Próximamente
                </span>
              </div>
            </section>
          </div>

          {/* Regiones + Ruta progresiva de 9 zonas (8 Gimnasios + Liga) */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#111827] bg-white px-4 py-2.5 shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-extrabold text-[#111827]">Región y Ruta</h2>
                <div className="flex flex-wrap gap-1">
                  {REGIONS.map((reg) => (
                    <button
                      key={reg.id}
                      type="button"
                      onClick={() => {
                        setSelectedRegionId(reg.id)
                        setSelectedBiomeId('z1')
                      }}
                      className={`rounded-full border border-[#111827] px-2.5 py-0.5 font-display text-[11px] font-extrabold transition ${
                        selectedRegionId === reg.id
                          ? 'bg-[#111827] text-white'
                          : 'bg-[#F3F4F6] text-[#111827] hover:bg-[#E5E7EB]'
                      }`}
                    >
                      {reg.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMedalsOpen(true)}
                  className="rounded-full border border-[#111827] bg-[#FFEEDE] px-2.5 py-0.5 font-mono text-xs font-bold text-[#2A1700] hover:brightness-95"
                >
                  🏅 {regionBadgesEarned}/9 Medallas
                </button>
                <span className="rounded-full border border-[#111827] bg-[#F3F4F6] px-2.5 py-0.5 font-mono text-xs font-bold text-[#111827]">
                  {unlockedCount}/9 Zonas
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-3">
              {zoneStatuses.map(
                ({ zone, unlocked, seenInZone, caughtInZone, totalInZone, prevSeen, prevRequiredSeen, prevName, hasBadge }) => {
                  const isSelected = selectedBiomeId === zone.id
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        setSelectedBiomeId(zone.id)
                        setZonePopupId(zone.id)
                      }}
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
                          src={zone.bgImage}
                          alt=""
                          aria-hidden
                          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
                        />
                      )}
                      <div className="relative z-10 flex items-start justify-between gap-2">
                        <span
                          className={`font-display text-lg font-extrabold ${
                            isSelected ? 'text-[#2563EB]' : unlocked ? 'text-[#111827]' : 'text-[#6B7280]'
                          }`}
                        >
                          {zone.code}
                        </span>
                        {!unlocked ? (
                          <span className="text-[#4B5563]">
                            <LockIcon />
                          </span>
                        ) : zone.badgeUrl ? (
                          <img
                            src={zone.badgeUrl}
                            alt={zone.badgeName}
                            title={hasBadge ? `${zone.badgeName} obtenida` : `${zone.badgeName} pendiente`}
                            className={`h-6 w-6 object-contain ${hasBadge ? 'drop-shadow' : 'brightness-0 opacity-20'}`}
                          />
                        ) : (
                          <span className={`text-base ${hasBadge ? '' : 'opacity-25 grayscale'}`} title={zone.badgeName}>
                            🏆
                          </span>
                        )}
                      </div>
                      <div className="relative z-10 mt-1.5">
                        <p className="font-display text-sm font-extrabold leading-tight text-[#111827]">
                          {zone.name}
                        </p>
                        <p className="mt-0.5 text-[10px] font-medium text-[#4B5563]">
                          {unlocked
                            ? `${zone.isLeague ? 'Campeón' : 'Gimnasio'}: ${zone.leaderName}`
                            : `Ver ${prevSeen}/${prevRequiredSeen} en ${prevName}`}
                        </p>
                        {unlocked && (
                          <p className="mt-0.5 font-mono text-[10px] font-bold text-[#111827]">
                            Vistos {seenInZone}/{totalInZone} · Atrap. {caughtInZone}/{totalInZone}
                          </p>
                        )}
                      </div>
                      <div className="relative z-10 mt-2 flex items-center justify-between">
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
                        {hasBadge && (
                          <span className="font-display text-[10px] font-extrabold text-[#B45309]">
                            Medalla ✓
                          </span>
                        )}
                      </div>
                    </button>
                  )
                },
              )}
            </div>
          </section>

          {/* Barra inferior de control: Dificultad + Jugar / Continuar */}
          <section className="flex flex-col items-stretch justify-between gap-4 rounded-2xl border-2 border-[#111827] bg-white p-4 shadow-md lg:flex-row lg:items-center">
            <div>
              <p className="font-display text-xs font-extrabold uppercase tracking-wider text-[#4B5563]">
                Dificultad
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
                onClick={() => void newGame(difficulty, selectedBiomeId, selectedRegionId, false)}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-b-4 border-[#111827] bg-[#E30613] px-6 py-3 font-display text-base font-extrabold text-white transition hover:brightness-110 active:translate-y-0.5 active:border-b-2 disabled:opacity-50"
              >
                {loading ? 'Generando…' : 'Jugar →'}
                <PokeballMini size="sm" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedZoneStatus.gymUnlocked) return
                  void newGame(difficulty, selectedBiomeId, selectedRegionId, true)
                }}
                disabled={loading || !selectedZoneStatus.gymUnlocked}
                title={
                  selectedZoneStatus.gymUnlocked
                    ? `Desafío sin pistas contra ${selectedGym.leaderName} por la ${selectedGym.badgeName}`
                    : `Bloqueado: ve al menos ${selectedZoneStatus.requiredSeenInZone} Pokémon de ${selectedGym.name} (llevás ${selectedZoneStatus.seenInZone}/${selectedZoneStatus.requiredSeenInZone}) para desafiar a ${selectedGym.leaderName}`
                }
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-b-4 border-[#111827] px-4 py-3 font-display text-sm font-extrabold transition ${
                  selectedZoneStatus.gymUnlocked
                    ? 'bg-[#111827] text-[#F59E0B] hover:brightness-125 active:translate-y-0.5 active:border-b-2'
                    : 'cursor-not-allowed bg-[#E5E7EB] text-[#4B5563] opacity-80'
                }`}
              >
                {selectedZoneStatus.gymUnlocked
                  ? `⚔️ Gimnasio · ${selectedGym.leaderName}`
                  : `🔒 Gimnasio · ${selectedGym.leaderName} (${selectedZoneStatus.seenInZone}/${selectedZoneStatus.requiredSeenInZone})`}
              </button>
              {hasSave && (
                <button
                  type="button"
                  onClick={() => {
                    const saved = loadGame()
                    if (saved) {
                      setDifficulty(saved.difficulty)
                      if (saved.regionId) setSelectedRegionId(saved.regionId)
                      if (saved.biomeId) setSelectedBiomeId(saved.biomeId)
                      setGame(saved)
                    }
                  }}
                  className="inline-flex items-center justify-center rounded-xl border-2 border-b-4 border-[#111827] bg-white px-4 py-3 font-display text-sm font-extrabold text-[#111827] transition hover:bg-[#F3F4F6] active:translate-y-0.5 active:border-b-2"
                >
                  Continuar
                </button>
              )}
            </div>
          </section>

          {/* Respaldo local para cambiar de dispositivo (sin base de datos) */}
          <section className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border-2 border-[#111827] bg-white/95 p-3.5 shadow-sm sm:flex-row sm:items-center">
            <div>
              <p className="font-display text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                Respaldo de progreso
              </p>
              <p className="text-xs text-[#4B5563]">
                Guardá tu Pokédex, Medallas y Mochila en un archivo para jugar en otro dispositivo.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadProgress}
                className="rounded-xl border-2 border-b-4 border-[#111827] bg-[#111827] px-4 py-2 font-display text-xs font-extrabold text-white transition hover:bg-[#1F2937] active:translate-y-0.5 active:border-b-2"
              >
                Descargar progreso
              </button>
              <button
                type="button"
                onClick={() => backupFileInputRef.current?.click()}
                className="rounded-xl border-2 border-b-4 border-[#111827] bg-white px-4 py-2 font-display text-xs font-extrabold text-[#111827] transition hover:bg-[#F3F4F6] active:translate-y-0.5 active:border-b-2"
              >
                Cargar partida
              </button>
            </div>
          </section>

          {backupNotice && (
            <div
              role="status"
              className={`rounded-xl border-2 border-[#111827] px-4 py-2.5 text-center font-display text-xs font-extrabold shadow-sm ${
                backupNotice.ok ? 'bg-[#EEF0FF] text-[#2563EB]' : 'bg-[#FFEDEA] text-[#E30613]'
              }`}
            >
              {backupNotice.text}
            </div>
          )}

          <input
            ref={backupFileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null
              e.currentTarget.value = ''
              void handleImportBackupFile(file)
            }}
          />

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
            PokéGrama es un fangame no oficial, sin lucro y sin publicidad. Pokémon y sus personajes son marcas registradas de Nintendo, Game Freak y The Pokémon Company.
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
                <span className="hidden font-display text-[11px] font-bold uppercase tracking-wider text-[#E5E7EB] sm:inline">
                  {game.isGymBattle ? `⚔️ Gym ${game.gymLeaderName}` : activeBiome.name}
                </span>
                <span className="hidden text-[#6B7280] sm:inline" aria-hidden>·</span>
                <span
                  className={`font-mono text-xs font-bold tabular-nums sm:text-sm ${
                    game.isGymBattle && (game.gymTimeLeft ?? 0) <= 60
                      ? 'text-[#E30613] animate-pulse'
                      : burned
                        ? 'text-[#F59E0B] animate-pulse'
                        : 'text-white'
                  }`}
                >
                  {game.isGymBattle ? '⏱️ ' : burned ? '🔥 ' : ''}
                  {formatTime(game.isGymBattle ? (game.gymTimeLeft ?? 0) : (game.elapsedSeconds ?? 0))}
                </span>
                <span className="text-[#6B7280]" aria-hidden>·</span>
                <span className="font-mono text-xs font-bold tabular-nums sm:text-sm">
                  {game.score} pts
                </span>
                {(game.wrongCount ?? 0) > 0 && (
                  <>
                    <span className="text-[#6B7280]" aria-hidden>·</span>
                    <span className="font-mono text-xs font-bold text-red-400">
                      {game.wrongCount} err
                    </span>
                  </>
                )}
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

            {/* Barra de batalla: Tu Compañero VS Pokémon Salvaje + aviso de ataque/combo */}
            {(() => {
              const hpPct = wildHpPercent(game.completedWordIds.length, game.puzzle.words.length)
              const hpColor = hpPct > 50 ? 'bg-emerald-500' : hpPct > 20 ? 'bg-[#F59E0B]' : 'bg-[#E30613]'
              const isUnseen =
                !game.targetPokemon || getTargetVisibility(pokedex, game.targetPokemon.id) === 'unseen'
              const wildLabel = isUnseen ? 'Pokémon salvaje' : game.targetPokemon!.displayName
              const buddyBadge = BUDDY_STATUS_LABEL[buddyStatus]
              return (
                <div className="w-full max-w-[680px] space-y-2">
                  <div className="grid grid-cols-2 items-center gap-2 rounded-2xl border-2 border-[#111827] bg-white px-3 py-2 shadow-sm">
                    {/* Izquierda: Tu Compañero */}
                    <div className="flex items-center gap-2">
                      {buddyEntry && (
                        <img
                          src={buddyEntry.spriteUrl}
                          alt={buddyEntry.displayName}
                          className={`h-11 w-11 shrink-0 object-contain transition-transform duration-150 ${
                            buddyAttacking ? 'translate-x-2 scale-110' : ''
                          } ${buddyStatus !== 'ok' ? 'opacity-70' : ''}`}
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-display text-xs font-extrabold text-[#111827] sm:text-sm">
                          {buddyEntry?.displayName ?? 'Compañero'}
                        </p>
                        <span
                          className={`mt-0.5 inline-block rounded-full border px-2 py-0.5 font-display text-[10px] font-bold ${buddyBadge.badgeClass}`}
                        >
                          {buddyBadge.label}
                        </span>
                      </div>
                    </div>

                    {/* Derecha: Pokémon Salvaje + Barra de PS */}
                    <div className="flex items-center justify-end gap-2 text-right">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-end gap-1.5">
                          {wildStunned && (
                            <span className="rounded-full bg-[#2563EB] px-1.5 py-0.5 font-display text-[9px] font-extrabold text-white">
                              💫 Aturdido
                            </span>
                          )}
                          <p className="truncate font-display text-xs font-extrabold text-[#111827] sm:text-sm">
                            {wildLabel}
                          </p>
                        </div>
                        <div className="mt-1 flex items-center justify-end gap-1.5">
                          <span className="font-mono text-[10px] font-bold text-[#4B5563]">PS {hpPct}%</span>
                          <div className="h-2.5 w-20 overflow-hidden rounded-full border-2 border-[#111827] bg-[#F3F4F6] sm:w-28">
                            <div
                              className={`h-full transition-all duration-300 ${hpColor}`}
                              style={{ width: `${hpPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      {game.targetPokemon && (
                        <img
                          src={game.targetPokemon.spriteUrl}
                          alt={wildLabel}
                          className={`h-11 w-11 shrink-0 object-contain transition-transform duration-150 ${
                            targetHit ? '-translate-x-1 scale-110 brightness-125' : ''
                          } ${isUnseen ? 'brightness-0 opacity-75' : ''}`}
                        />
                      )}
                    </div>
                  </div>
                  {battleBanner && (
                    <div
                      role="alert"
                      className={`rounded-xl border-2 border-[#111827] px-3.5 py-2 text-center font-display text-xs font-extrabold shadow-md sm:text-sm ${battleBanner.colorClass}`}
                    >
                      {battleBanner.text}
                    </div>
                  )}
                </div>
              )
            })()}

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
                targetHpPct={wildHpPercent(game.completedWordIds.length, game.puzzle.words.length)}
                targetHit={targetHit}
                smokeCells={smokeCells}
                onWipeSmoke={(key) => {
                  setSmokeCells((prev) => {
                    if (!prev.has(key)) return prev
                    const next = new Set(prev)
                    next.delete(key)
                    return next
                  })
                }}
                rockCells={rockCells}
                onClearRock={(key) => {
                  setRockCells((prev) => {
                    if (!prev.has(key)) return prev
                    const next = new Set(prev)
                    next.delete(key)
                    return next
                  })
                }}
                sleepTapsLeft={sleepTapsLeft}
                onWakeTap={() => setSleepTapsLeft((n) => Math.max(0, n - 1))}
              />
            </div>

            {/* Panel inferior de mazo (5 cartas limpias) y acciones */}
            <div className="w-full max-w-[680px] space-y-3 rounded-2xl border-2 border-[#111827] bg-white/95 p-3.5 shadow-lg backdrop-blur-xs sm:p-4">
              <LetterDeck
                deck={game.deck}
                onPick={(letter, index) => handlePickLetter(letter, index)}
                onDragStart={(letter, index, event) => handleDragStart(letter, index, event)}
                selectedIndex={selectedDeckIndex}
                draggingIndex={drag ? drag.index : null}
                disabled={game.finished || loading}
                lockedCards={lockedCards}
                onTapLockedCard={(idx) => {
                  setLockedCards((prev) => {
                    const cur = prev[idx]
                    if (!cur) return prev
                    const nextHits = cur.hitsLeft - 1
                    const copy = { ...prev }
                    if (nextHits <= 0) delete copy[idx]
                    else copy[idx] = { ...cur, hitsLeft: nextHits }
                    return copy
                  })
                }}
                confused={confused}
                paralyzed={paralyzed}
              />

              {/* Botón rápido de Cura Total (Mochila) cuando hay algún estado alterado activo */}
              {!game.finished &&
                bag.fullHeal > 0 &&
                (smokeCells.size > 0 ||
                  rockCells.size > 0 ||
                  Object.keys(lockedCards).length > 0 ||
                  confused ||
                  burned ||
                  paralyzed ||
                  sleepTapsLeft > 0 ||
                  buddyStatus !== 'ok') && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        setBag((prev) => consumeBagItem(prev, 'fullHeal'))
                        clearAllStatuses()
                        setBuddyStatus('ok')
                        setBuddyRecoveryTurns(0)
                        flashBanner('¡Usaste Cura Total! Todos los estados fueron curados.', 'bg-[#2563EB] text-white', 3000)
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#111827] bg-[#EEF0FF] px-4 py-1 font-display text-xs font-extrabold text-[#2563EB] shadow-xs hover:bg-[#DBEAFE]"
                    >
                      <img
                        src={ITEM_SPRITES.fullHeal}
                        alt=""
                        className="h-5 w-5 object-contain [image-rendering:pixelated]"
                      />
                      <span>Usar Cura Total (×{bag.fullHeal})</span>
                    </button>
                  </div>
                )}

              <p role="status" className="rounded-xl bg-[#F3F4F6] px-3 py-2 text-center text-xs font-medium text-[#111827] sm:text-sm">
                {game.message}
              </p>

              {/* 3 acciones limpias: Cambiar · Validar · Pista (−8% captura) */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setGame((prev) => (prev ? swapDeck(prev) : prev))}
                  disabled={game.finished || (game.swapUses ?? 1) <= 0}
                  className="relative flex flex-col items-center justify-center rounded-xl border-2 border-b-4 border-[#111827] bg-white px-4 py-2.5 font-display text-xs font-extrabold text-[#111827] hover:bg-[#F3F4F6] active:translate-y-0.5 active:border-b-2 disabled:opacity-40 sm:px-5"
                >
                  Cambiar
                  <span className="absolute -right-1.5 -top-2 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-[#111827] font-mono text-[10px] font-bold text-white">
                    {game.swapUses ?? 1}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleValidate}
                  disabled={game.finished || paralyzed || Object.keys(game.pending ?? {}).length === 0}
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
                  onClick={handleUseHint}
                  disabled={game.finished || (game.hintUses ?? 1) <= 0}
                  title="Revela 1 letra (cuesta −8% de captura y +30 s)"
                  className="relative flex flex-col items-center justify-center rounded-xl border-2 border-b-4 border-[#111827] bg-white px-4 py-2.5 font-display text-xs font-extrabold text-[#111827] hover:bg-[#F3F4F6] active:translate-y-0.5 active:border-b-2 disabled:opacity-40 sm:px-5"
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

      {/* Modal de captura (solo partidas normales, NO en Gimnasios) */}
      {captureOpen && game?.targetPokemon && !game.isGymBattle && (
        <CaptureModal
          target={game.targetPokemon}
          ball={chooseBallForGame(
            game.score,
            game.wrongCount ?? 0,
            game.hintsUsed,
            game.elapsedSeconds ?? 0,
            game.difficulty,
          )}
          wrongCount={game.wrongCount ?? 0}
          hintsUsed={game.hintsUsed}
          elapsedSeconds={game.elapsedSeconds ?? 0}
          difficulty={game.difficulty}
          regionId={game.regionId ?? selectedRegionId}
          biomeId={game.biomeId ?? selectedBiomeId}
          isEventEncounter={game.isEventEncounter}
          alreadyCaught={!!pokedex[game.targetPokemon.id]?.caught}
          bag={bag}
          rewardSummary={lastRewardSummary}
          onUseRazzBerry={() => setBag((prev) => consumeBagItem(prev, 'razzBerry'))}
          onUseMasterBall={() => setBag((prev) => consumeBagItem(prev, 'masterBall'))}
          onSeen={() => {
            if (!game.targetPokemon) return
            setPokedex((prev) => markPokemonSeen(prev, game.targetPokemon!))
          }}
          onCaught={(usedBall: BallType) => {
            if (!game.targetPokemon) return
            const zk = `${game.regionId ?? selectedRegionId}:${game.biomeId ?? selectedBiomeId}`
            setPokedex((prev) => markPokemonCaught(prev, game.targetPokemon!, usedBall, zk))
            setGame((prev) => (prev ? { ...prev, captureDone: true } : prev))
          }}
          onClose={() => {
            setCaptureOpen(false)
            setGame((prev) => (prev ? { ...prev, captureDone: true } : prev))
          }}
          onNewGame={() => {
            setCaptureOpen(false)
            void newGame(difficulty, selectedBiomeId, selectedRegionId, false)
          }}
          onGoHome={() => {
            setCaptureOpen(false)
            setGame((prev) => (prev ? { ...prev, captureDone: true } : prev))
            handleExit()
          }}
          onOpenPokedex={() => {
            setCaptureOpen(false)
            setGame((prev) => (prev ? { ...prev, captureDone: true } : prev))
            setPokedexOpen(true)
          }}
        />
      )}

      {/* Modal de resultado de Batalla de Gimnasio (Medalla o Tiempo agotado, sin captura) */}
      {gymResultOpen && game?.isGymBattle && (
        <GymResultModal
          won={!game.gymFailed}
          leaderName={game.gymLeaderName ?? 'Líder'}
          badgeName={game.gymBadgeName ?? 'Medalla'}
          badgeUrl={game.gymBadgeUrl}
          score={game.score}
          timeLeft={game.gymTimeLeft ?? 0}
          onRetry={() => {
            setGymResultOpen(false)
            void newGame(difficulty, game.biomeId ?? selectedBiomeId, game.regionId ?? selectedRegionId, true)
          }}
          onOpenMedals={() => {
            setGymResultOpen(false)
            setMedalsOpen(true)
          }}
          onExit={() => {
            setGymResultOpen(false)
            handleExit()
          }}
        />
      )}

      {/* Modal de Estuche de Medallas oficiales por región */}
      {medalsOpen && (
        <MedalCaseModal
          badges={badges}
          initialRegionId={selectedRegionId}
          onClose={() => setMedalsOpen(false)}
        />
      )}

      {/* Modal de Mochila */}
      {bagOpen && <BagModal bag={bag} onClose={() => setBagOpen(false)} />}

      {/* Popup de tarjeta de zona: Pokémon atrapables por dificultad (siluetas si no vistos) + Ingresar / Salir */}
      {zonePopupId && !game && (() => {
        const zStatus = zoneStatuses.find((z) => z.zone.id === zonePopupId)
        if (!zStatus || !zStatus.unlocked) return null
        return (
          <ZoneDetailModal
            status={zStatus}
            difficulty={difficulty}
            pokedex={pokedex}
            loading={loading}
            onChangeDifficulty={setDifficulty}
            onEnter={() => {
              const targetZone = zStatus.zone.id
              setZonePopupId(null)
              void newGame(difficulty, targetZone, selectedRegionId, false)
            }}
            onClose={() => setZonePopupId(null)}
          />
        )
      })()}

      {/* Modal de Pokédex */}
      {pokedexOpen && (
        <PokedexModal
          pokedex={pokedex}
          buddyId={buddyId}
          initialDex={selectedRegionId}
          onSelectBuddy={(id) => {
            setBuddyId(id)
            saveBuddyId(id)
          }}
          onClose={() => setPokedexOpen(false)}
        />
      )}
    </div>
  )
}
