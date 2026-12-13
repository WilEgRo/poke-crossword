import { useEffect, useState } from 'react'
import {
  BALL_INFO,
  CAPTURE_ATTEMPTS,
  computeCaptureOdds,
  type BallType,
  type TargetPokemon,
} from '../lib/pokedex'

interface Props {
  target: TargetPokemon
  ball: BallType
  score: number
  opponentScore: number
  totalWords: number
  alreadyCaught: boolean
  onSeen: () => void
  onCaught: (ball: BallType) => void
  onClose: () => void
  onNewGame: () => void
  onOpenPokedex: () => void
}

function BallIcon({ ball, used = false, shaking = false }: { ball: BallType; used?: boolean; shaking?: boolean }) {
  const info = BALL_INFO[ball]
  return (
    <span
      className={`relative inline-block h-8 w-8 overflow-hidden rounded-full border-2 border-slate-900 bg-white shadow transition ${
        used ? 'opacity-25 grayscale' : ''
      } ${shaking ? 'animate-bounce' : ''}`}
      aria-hidden
    >
      <span className="absolute inset-x-0 top-0 h-1/2" style={{ backgroundColor: info.topColor }} />
      {ball !== 'pokeball' && (
        <span
          className="absolute inset-x-1 top-1 h-1.5 rounded-full opacity-90"
          style={{ backgroundColor: info.accentColor }}
        />
      )}
      <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-slate-900" />
      <span className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-900 bg-white" />
    </span>
  )
}

type Phase = 'ready' | 'shaking' | 'caught' | 'fled'

export default function CaptureModal({
  target,
  ball,
  score,
  opponentScore,
  totalWords,
  alreadyCaught,
  onSeen,
  onCaught,
  onClose,
  onNewGame,
  onOpenPokedex,
}: Props) {
  const [ballsLeft, setBallsLeft] = useState(CAPTURE_ATTEMPTS)
  const [phase, setPhase] = useState<Phase>('ready')
  const [shakeStep, setShakeStep] = useState(0)
  const [statusText, setStatusText] = useState(
    `¡Un ${target.displayName} salvaje apareció! Tenés ${CAPTURE_ATTEMPTS} intentos para atraparlo.`,
  )

  const odds = computeCaptureOdds(target, ball, score, opponentScore, totalWords)
  const ballInfo = BALL_INFO[ball]

  // Al revelarse el Pokémon en la pantalla de captura queda registrado como visto.
  useEffect(() => {
    onSeen()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.id])

  function handleThrow() {
    if (phase !== 'ready' || ballsLeft <= 0) return
    const nextLeft = ballsLeft - 1
    setBallsLeft(nextLeft)
    setPhase('shaking')
    setShakeStep(1)
    setStatusText(`Lanzaste una ${ballInfo.name}…`)

    const caughtRoll = Math.random() < odds.total
    const maxShakes = caughtRoll ? 3 : Math.max(1, Math.floor(Math.random() * 3))

    const timers: number[] = []
    for (let s = 1; s <= maxShakes; s++) {
      timers.push(
        window.setTimeout(() => {
          setShakeStep(s)
          setStatusText(`Sacudida ${s}…`)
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Encuentro de captura con ${target.displayName}`}
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-2xl">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500">
          <span>#{String(target.dexNumber).padStart(3, '0')} · Gen {target.generation}</span>
          <span className={`rounded-full border px-2 py-0.5 ${ballInfo.badgeClass}`}>
            {ballInfo.name}
          </span>
        </div>

        <h2 className="mt-1 text-2xl font-black text-slate-900">
          {target.displayName}
          {target.isLegendary ? ' ★' : ''}
        </h2>
        {alreadyCaught && phase !== 'caught' && (
          <p className="text-xs font-semibold text-emerald-700">Ya está en tu Pokédex</p>
        )}

        {/* Escenario del encuentro */}
        <div className="relative mx-auto mt-3 flex h-44 w-44 items-center justify-center rounded-2xl bg-gradient-to-b from-sky-100 via-emerald-50 to-emerald-100 p-3 shadow-inner">
          {phase === 'shaking' ? (
            <div className="flex flex-col items-center gap-2">
              <BallIcon ball={ball} shaking />
              <span className="text-xs font-bold text-slate-600">
                {'• '.repeat(shakeStep).trim()}
              </span>
            </div>
          ) : phase === 'caught' ? (
            <div className="relative flex h-full w-full flex-col items-center justify-center">
              <img
                src={target.artworkUrl}
                onError={(e) => {
                  const img = e.currentTarget
                  if (img.src !== target.spriteUrl) img.src = target.spriteUrl
                }}
                alt={target.displayName}
                className="h-32 w-32 object-contain drop-shadow-md"
              />
              <span className="mt-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-black text-white shadow">
                ¡ATRAPADO!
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
              className={`h-36 w-36 object-contain drop-shadow-md transition ${
                phase === 'fled' ? 'scale-75 opacity-30 grayscale' : ''
              }`}
            />
          )}
        </div>

        {/* 3 intentos de Poké Ball */}
        <div className="mt-3 flex items-center justify-center gap-3" aria-label={`Te quedan ${ballsLeft} de ${CAPTURE_ATTEMPTS} Poké Balls`}>
          {Array.from({ length: CAPTURE_ATTEMPTS }).map((_, idx) => (
            <BallIcon key={idx} ball={ball} used={idx >= ballsLeft} />
          ))}
        </div>

        {/* Desglose transparente de probabilidad */}
        <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <div className="flex justify-between">
            <span>Base del Pokémon</span>
            <span className="font-bold">{Math.round(odds.basePokemon * 100)}%</span>
          </div>
          <div className="flex justify-between">
            <span>Bono {ballInfo.name}</span>
            <span className="font-bold text-blue-700">+{Math.round(odds.bonusBall * 100)}%</span>
          </div>
          <div className="flex justify-between">
            <span>Extra por puntaje ({score} pts)</span>
            <span className="font-bold text-emerald-700">+{Math.round(odds.bonusScore * 100)}%</span>
          </div>
          <div className="mt-1 flex justify-between border-t border-slate-200 pt-1 text-sm font-black text-slate-900">
            <span>Probabilidad de captura</span>
            <span>{Math.round(odds.total * 100)}%</span>
          </div>
        </div>

        <p className="mt-3 min-h-10 text-sm font-semibold text-slate-700">{statusText}</p>

        <div className="mt-3 flex flex-col gap-2">
          {phase === 'ready' && (
            <button
              type="button"
              onClick={handleThrow}
              className="w-full rounded-xl bg-[#e30613] px-5 py-3 text-base font-black text-white shadow-[0_4px_0_#991b1b] hover:bg-red-600 active:translate-y-0.5 active:shadow-none"
            >
              Lanzar {ballInfo.name} ({ballsLeft}/{CAPTURE_ATTEMPTS})
            </button>
          )}
          {phase === 'shaking' && (
            <button
              type="button"
              disabled
              className="w-full rounded-xl bg-slate-300 px-5 py-3 text-base font-bold text-slate-600"
            >
              Capturando…
            </button>
          )}
          {(phase === 'caught' || phase === 'fled') && (
            <>
              <button
                type="button"
                onClick={onNewGame}
                className="w-full rounded-xl bg-[#2a75bb] px-5 py-3 text-base font-black text-white shadow hover:bg-blue-700"
              >
                Nueva partida
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onOpenPokedex}
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Ver Pokédex
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200"
                >
                  Ver tablero
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
