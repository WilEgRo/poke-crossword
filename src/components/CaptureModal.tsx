import { useEffect, useState } from 'react'
import {
  BALL_INFO,
  CAPTURE_ATTEMPTS,
  computeCaptureOdds,
  type BallType,
  type TargetPokemon,
} from '../lib/pokedex'
import { formatTime } from '../lib/battle'
import type { Difficulty } from '../lib/crossword'
import { getZoneById, type RegionId, type ZoneId } from '../lib/world'
import { ITEM_SPRITES, type BagItems } from '../lib/bag'

interface Props {
  target: TargetPokemon
  ball: BallType
  wrongCount: number
  hintsUsed: number
  elapsedSeconds: number
  difficulty: Difficulty
  regionId: RegionId
  biomeId: ZoneId
  isEventEncounter?: boolean
  alreadyCaught: boolean
  bag: BagItems
  rewardSummary?: string
  onUseRazzBerry: () => void
  onUseMasterBall: () => void
  onSeen: () => void
  onCaught: (ball: BallType) => void
  onClose: () => void
  onNewGame: () => void
  onGoHome: () => void
  onOpenPokedex: () => void
}

function BallIcon({
  ball,
  used = false,
  shaking = false,
  master = false,
}: {
  ball: BallType
  used?: boolean
  shaking?: boolean
  master?: boolean
}) {
  const spriteUrl = master
    ? ITEM_SPRITES.masterBall
    : ball === 'ultraball'
      ? ITEM_SPRITES.ultraBall
      : ball === 'superball'
        ? ITEM_SPRITES.greatBall
        : ITEM_SPRITES.pokeBall
  return (
    <span
      className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#111827] bg-white shadow-sm transition ${
        used ? 'scale-90 opacity-25 grayscale' : ''
      } ${shaking ? 'animate-pokeball-shake' : ''}`}
      aria-hidden
    >
      <img
        src={spriteUrl}
        alt=""
        className="h-8 w-8 object-contain [image-rendering:pixelated]"
      />
    </span>
  )
}

type Phase = 'ready' | 'shaking' | 'caught' | 'fled'

export default function CaptureModal({
  target,
  ball,
  wrongCount,
  hintsUsed,
  elapsedSeconds,
  difficulty,
  regionId,
  biomeId,
  isEventEncounter = false,
  alreadyCaught,
  bag,
  rewardSummary,
  onUseRazzBerry,
  onUseMasterBall,
  onSeen,
  onCaught,
  onClose,
  onNewGame,
  onGoHome,
  onOpenPokedex,
}: Props) {
  const [ballsLeft, setBallsLeft] = useState(CAPTURE_ATTEMPTS)
  const [phase, setPhase] = useState<Phase>('ready')
  const [shakeStep, setShakeStep] = useState(0)
  const [berryActive, setBerryActive] = useState(false)
  const [throwingMaster, setThrowingMaster] = useState(false)
  const [statusText, setStatusText] = useState(
    `¡Un ${target.displayName} salvaje apareció! Tenés ${CAPTURE_ATTEMPTS} intentos para atraparlo.`,
  )

  const odds = computeCaptureOdds(target, ball, wrongCount, elapsedSeconds, difficulty, hintsUsed)
  const ballInfo = BALL_INFO[ball]
  const biome = getZoneById(regionId, biomeId)
  const effectiveTotal = Math.min(0.95, odds.total + (berryActive ? 0.15 : 0))
  const totalPct = Math.round(effectiveTotal * 100)
  const timePct = Math.round(odds.timeDelta * 100)
  const errPct = Math.round(odds.errorPenalty * 100)
  const hintPct = Math.round(odds.hintPenalty * 100)

  useEffect(() => {
    onSeen()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.id])

  function runThrow(guaranteedMaster = false) {
    if (phase !== 'ready') return
    if (!guaranteedMaster && ballsLeft <= 0) return

    const nextLeft = guaranteedMaster ? ballsLeft : ballsLeft - 1
    if (guaranteedMaster) {
      onUseMasterBall()
    } else {
      setBallsLeft(nextLeft)
    }
    const usedBerryThisThrow = berryActive
    setBerryActive(false)
    setThrowingMaster(guaranteedMaster)
    setPhase('shaking')
    setShakeStep(1)
    setStatusText(guaranteedMaster ? '¡Lanzaste una Master Ball…!' : `Lanzaste una ${ballInfo.name}…`)

    const chance = guaranteedMaster ? 1 : Math.min(0.95, odds.total + (usedBerryThisThrow ? 0.15 : 0))
    const caughtRoll = guaranteedMaster || Math.random() < chance
    const maxShakes = caughtRoll ? 3 : Math.max(1, Math.floor(Math.random() * 3))

    const timers: number[] = []
    for (let s = 1; s <= maxShakes; s++) {
      timers.push(
        window.setTimeout(() => {
          setShakeStep(s)
          setStatusText(`Sacudida ${s} de 3…`)
        }, s * 420),
      )
    }

    timers.push(
      window.setTimeout(() => {
        if (caughtRoll) {
          setPhase('caught')
          setStatusText(`¡Atrapaste a ${target.displayName}! Quedó registrado en tu Pokédex.`)
          onCaught(ball)
        } else if (nextLeft > 0) {
          setPhase('ready')
          setShakeStep(0)
          setStatusText(
            `¡${target.displayName} se escapó! Te ${nextLeft === 1 ? 'queda 1 intento' : `quedan ${nextLeft} intentos`}.`,
          )
        } else {
          setPhase('fled')
          setStatusText(`¡${target.displayName} huyó! Quedó registrado como visto en tu Pokédex.`)
        }
      }, (maxShakes + 1) * 440),
    )

    return () => timers.forEach(clearTimeout)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Encuentro de captura con ${target.displayName}`}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#111827] bg-white shadow-2xl">
        {/* Encabezado negro editorial */}
        <div className="flex items-center justify-between bg-[#111827] px-5 py-3 text-white">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[#E5E7EB]">
              #{String(target.dexNumber).padStart(3, '0')} · Gen {target.generation}
            </span>
            <span className="text-xs text-[#9CA3AF]">· {biome.name}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {target.isShiny && (
              <span className="rounded-full bg-[#F59E0B] px-2 py-0.5 font-display text-[10px] font-extrabold text-[#111827]">
                ✨ Shiny
              </span>
            )}
            {isEventEncounter && (
              <span className="rounded-full bg-[#F59E0B] px-2 py-0.5 font-display text-[10px] font-extrabold text-[#111827]">
                ⚡ Evento
              </span>
            )}
            {target.isLegendary && (
              <span className="rounded-full bg-[#F59E0B] px-2 py-0.5 font-display text-[10px] font-extrabold text-[#111827]">
                ★ Legendario
              </span>
            )}
          </div>
        </div>

        <div className="p-5 text-center">
          {rewardSummary && (
            <div className="mb-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#111827] bg-[#EEF0FF] px-3 py-1 font-display text-[11px] font-extrabold text-[#2563EB]">
              <img src={ITEM_SPRITES.bagPouch} alt="" className="h-4 w-4 object-contain [image-rendering:pixelated]" />
              <span>Recompensa: {rewardSummary}</span>
            </div>
          )}
          <div className="flex items-center justify-center gap-2">
            <h2 className="font-display text-2xl font-extrabold text-[#111827]">
              {target.displayName}
            </h2>
            {alreadyCaught && phase !== 'caught' && (
              <span className="rounded-full border border-[#111827] bg-[#F3F4F6] px-2 py-0.5 font-display text-[10px] font-bold text-[#111827]">
                En Pokédex
              </span>
            )}
          </div>

          {/* Escenario de encuentro con fondo del bioma */}
          <div className="relative mx-auto mt-3 flex h-48 w-full items-center justify-center overflow-hidden rounded-xl border-2 border-[#111827] bg-[#111827]">
            <img
              src={biome.bgImage}
              alt=""
              aria-hidden
              className="absolute inset-0 h-full w-full object-cover opacity-55"
            />
            <div className="relative z-10 flex flex-col items-center justify-center">
              {phase === 'shaking' ? (
                <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-[#111827] bg-white/95 px-6 py-4 shadow-lg">
                  <BallIcon ball={ball} master={throwingMaster} shaking />
                  <span className="font-mono text-xs font-bold tracking-widest text-[#111827]">
                    {'● '.repeat(shakeStep).trim()}
                  </span>
                </div>
              ) : phase === 'caught' ? (
                <div className="flex flex-col items-center">
                  <img
                    src={target.artworkUrl}
                    onError={(e) => {
                      const img = e.currentTarget
                      if (img.src !== target.spriteUrl) img.src = target.spriteUrl
                    }}
                    alt={target.displayName}
                    className="h-32 w-32 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]"
                  />
                  <span className="mt-1 rounded-full border-2 border-[#111827] bg-[#E30613] px-3 py-0.5 font-display text-xs font-extrabold uppercase tracking-wider text-white shadow">
                    ¡Atrapado!
                  </span>
                </div>
              ) : (
                <img
                  src={target.artworkUrl}
                  onError={(e) => {
                    const img = e.currentTarget
                    if (img.src !== target.spriteUrl) img.src = target.spriteUrl
                  }}
                  alt={target.displayName}
                  className={`h-40 w-40 object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)] transition duration-200 ${
                    phase === 'fled' ? 'scale-75 opacity-25 grayscale' : ''
                  }`}
                />
              )}
            </div>
          </div>

          {/* 3 intentos de Poké Ball */}
          <div className="mt-3.5 flex items-center justify-center gap-3">
            {Array.from({ length: CAPTURE_ATTEMPTS }).map((_, idx) => (
              <BallIcon key={idx} ball={ball} used={idx >= ballsLeft} />
            ))}
          </div>

          {/* Tarjeta de desglose de probabilidad */}
          <div className="mt-3.5 rounded-xl border-2 border-[#111827] bg-[#F3F4F6] p-3 text-left text-xs">
            <div className="flex items-center justify-between font-display text-sm font-extrabold text-[#111827]">
              <span>Probabilidad de captura</span>
              <span className="font-mono text-base">{totalPct}%</span>
            </div>
            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full border border-[#111827] bg-white">
              <div
                className="h-full bg-[#2563EB] transition-all duration-200"
                style={{ width: `${totalPct}%` }}
              />
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1 text-center font-mono text-[11px]">
              <div className="rounded-lg bg-white px-1 py-1">
                <span className="block font-sans text-[10px] text-[#4B5563]">Base</span>
                <span className="font-bold text-[#111827]">{Math.round(odds.basePokemon * 100)}%</span>
              </div>
              <div className="rounded-lg bg-white px-1 py-1">
                <span className="block font-sans text-[10px] text-[#4B5563]">{ballInfo.name}</span>
                <span className="font-bold text-[#2563EB]">+{Math.round(odds.bonusBall * 100)}%</span>
              </div>
              <div className="rounded-lg bg-white px-1 py-1">
                <span className="block font-sans text-[10px] text-[#4B5563]">{formatTime(elapsedSeconds)}</span>
                <span className={`font-bold ${timePct >= 0 ? 'text-emerald-700' : 'text-[#E30613]'}`}>
                  {timePct >= 0 ? `+${timePct}%` : `${timePct}%`}
                </span>
              </div>
              <div className="rounded-lg bg-white px-1 py-1">
                <span className="block font-sans text-[10px] text-[#4B5563]">
                  {wrongCount} err.{hintsUsed > 0 ? ` · ${hintsUsed}p` : ''}
                </span>
                <span className="font-bold text-[#E30613]">
                  {errPct + hintPct > 0 ? `−${errPct + hintPct}%` : '0%'}
                </span>
              </div>
            </div>
          </div>

          <p className="mt-3 min-h-10 text-sm font-medium text-[#111827]">{statusText}</p>

          <div className="mt-2 flex flex-col gap-2">
            {phase === 'ready' && (
              <>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={berryActive || bag.razzBerry <= 0}
                    onClick={() => {
                      onUseRazzBerry()
                      setBerryActive(true)
                      setStatusText(`¡Usaste una Baya Frambu! +15% de probabilidad en este lanzamiento.`)
                    }}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#111827] px-2.5 py-2 font-display text-xs font-extrabold transition disabled:opacity-40 ${
                      berryActive
                        ? 'bg-[#FFEDEA] text-[#E30613]'
                        : 'bg-white text-[#111827] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    <img
                      src={ITEM_SPRITES.razzBerry}
                      alt=""
                      className="h-5 w-5 object-contain [image-rendering:pixelated]"
                    />
                    <span>{berryActive ? 'Baya activa (+15%)' : `Baya Frambu (×${bag.razzBerry})`}</span>
                  </button>
                  {bag.masterBall > 0 && (
                    <button
                      type="button"
                      onClick={() => runThrow(true)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#111827] bg-purple-700 px-2.5 py-2 font-display text-xs font-extrabold text-white hover:bg-purple-800"
                    >
                      <img
                        src={ITEM_SPRITES.masterBall}
                        alt=""
                        className="h-5 w-5 object-contain [image-rendering:pixelated]"
                      />
                      <span>Master Ball (×{bag.masterBall})</span>
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => runThrow(false)}
                  className="w-full rounded-xl border-2 border-b-4 border-[#111827] bg-[#E30613] px-5 py-3 font-display text-base font-extrabold text-white transition hover:brightness-110 active:translate-y-0.5 active:border-b-2"
                >
                  Lanzar {ballInfo.name} ({ballsLeft}/{CAPTURE_ATTEMPTS})
                </button>
              </>
            )}
            {phase === 'shaking' && (
              <button
                type="button"
                disabled
                className="w-full rounded-xl border-2 border-[#111827] bg-[#E5E7EB] px-5 py-3 font-display text-base font-bold text-[#4B5563]"
              >
                Capturando…
              </button>
            )}
            {(phase === 'caught' || phase === 'fled') && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onNewGame}
                    className="rounded-xl border-2 border-b-4 border-[#111827] bg-[#E30613] px-4 py-3 font-display text-sm font-extrabold text-white hover:brightness-110 active:translate-y-0.5 active:border-b-2"
                  >
                    Nueva partida
                  </button>
                  <button
                    type="button"
                    onClick={onGoHome}
                    className="rounded-xl border-2 border-b-4 border-[#111827] bg-[#111827] px-4 py-3 font-display text-sm font-extrabold text-white hover:bg-[#1F2937] active:translate-y-0.5 active:border-b-2"
                  >
                    Ir al menú
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onOpenPokedex}
                    className="rounded-xl border-2 border-[#111827] bg-white px-4 py-2 font-display text-sm font-bold text-[#111827] hover:bg-[#F3F4F6]"
                  >
                    Ver Pokédex
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border-2 border-[#111827] bg-[#F3F4F6] px-4 py-2 font-display text-sm font-bold text-[#111827] hover:bg-[#E5E7EB]"
                  >
                    Ver tablero
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
