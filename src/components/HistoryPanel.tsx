import type { HistoryEntry } from '../lib/game'

interface Props {
  history: HistoryEntry[]
}

export default function HistoryPanel({ history }: Props) {
  if (history.length === 0) {
    return (
      <div className="rounded-xl bg-white p-4 shadow">
        <h2 className="mb-1 text-sm font-bold uppercase tracking-wide text-slate-500">
          Historial
        </h2>
        <p className="text-sm text-slate-600">
          Todavía no hay partidas terminadas. Tu historial se guarda en este
          dispositivo, sin cuenta y sin publicidad.
        </p>
      </div>
    )
  }
  return (
    <div className="rounded-xl bg-white p-4 shadow">
      <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">
        Historial
      </h2>
      <ul className="space-y-1 text-sm">
        {history.map((entry) => (
          <li key={entry.id} className="flex justify-between gap-2 border-b border-slate-100 pb-1">
            <span>
              {new Date(entry.date).toLocaleDateString('es-ES')} · Gen {entry.generation} ·{' '}
              {entry.wordsCompleted}/{entry.totalWords} palabras · {entry.hintsUsed} pistas
            </span>
            <span className="font-bold">{entry.score} pts</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
