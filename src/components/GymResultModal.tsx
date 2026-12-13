import { formatTime } from '../lib/battle'

interface Props {
  won: boolean
  leaderName: string
  badgeName: string
  badgeUrl?: string | null
  score: number
  timeLeft: number
  onRetry: () => void
  onOpenMedals: () => void
  onExit: () => void
}

export default function GymResultModal({
  won,
  leaderName,
  badgeName,
  badgeUrl,
  score,
  timeLeft,
  onRetry,
  onOpenMedals,
  onExit,
}: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={won ? `Victoria contra ${leaderName}` : `Derrota contra ${leaderName}`}
    >
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border-2 border-[#111827] bg-white text-center shadow-2xl">
        <div
          className={`px-5 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-white ${
            won ? 'bg-[#111827]' : 'bg-[#E30613]'
          }`}
        >
          {won ? '¡Victoria de Gimnasio!' : '¡Tiempo agotado!'}
        </div>

        <div className="p-6">
          <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-2xl border-2 border-[#111827] bg-[#F3F4F6] shadow-inner">
            {won ? (
              badgeUrl ? (
                <img src={badgeUrl} alt={badgeName} className="h-20 w-20 object-contain drop-shadow" />
              ) : (
                <span className="text-6xl" aria-hidden>🏆</span>
              )
            ) : (
              <span className="text-5xl" aria-hidden>⏱️</span>
            )}
          </div>

          <h2 className="mt-4 font-display text-2xl font-extrabold text-[#111827]">
            {won ? badgeName : `${leaderName} ganó`}
          </h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            {won
              ? `Derrotaste a ${leaderName} en tablero Difícil contrarreloj y ganaste su medalla oficial.`
              : `Se acabó el reloj antes de completar el crucigrama del gimnasio de ${leaderName}.`}
          </p>

          <div className="mt-4 flex justify-center gap-3 font-mono text-xs">
            <span className="rounded-lg border border-[#111827] bg-[#F3F4F6] px-3 py-1 font-bold">
              Puntaje: {score}
            </span>
            {won && (
              <span className="rounded-lg border border-[#111827] bg-[#EEF0FF] px-3 py-1 font-bold text-[#2563EB]">
                Sobraron {formatTime(timeLeft)}
              </span>
            )}
          </div>

          <div className="mt-5 flex flex-col gap-2">
            {won ? (
              <>
                <button
                  type="button"
                  onClick={onOpenMedals}
                  className="w-full rounded-xl border-2 border-b-4 border-[#111827] bg-[#F59E0B] px-5 py-3 font-display text-base font-extrabold text-[#111827] hover:brightness-105 active:translate-y-0.5 active:border-b-2"
                >
                  Ver Estuche de Medallas
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="w-full rounded-xl border-2 border-[#111827] bg-white px-4 py-2.5 font-display text-sm font-extrabold text-[#111827] hover:bg-[#F3F4F6]"
                >
                  Volver al mapa
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onRetry}
                  className="w-full rounded-xl border-2 border-b-4 border-[#111827] bg-[#E30613] px-5 py-3 font-display text-base font-extrabold text-white hover:brightness-110 active:translate-y-0.5 active:border-b-2"
                >
                  Reintentar Gimnasio
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="w-full rounded-xl border-2 border-[#111827] bg-white px-4 py-2.5 font-display text-sm font-extrabold text-[#111827] hover:bg-[#F3F4F6]"
                >
                  Volver al mapa
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
