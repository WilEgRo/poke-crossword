import { DIFFICULTY_DESC, DIFFICULTY_LABEL, type Difficulty } from '../lib/crossword'

const OPTIONS: Difficulty[] = ['facil', 'medio', 'dificil']

/**
 * Selector de dificultad por generaciones mezcladas:
 * - Fácil: solo Gen 1 (Kanto)
 * - Medio: Gen 1–3 (Kanto, Johto y Hoenn)
 * - Difícil: Gen 1–9 (todas las generaciones)
 */
export default function DifficultySelector({
  difficulty,
  onSelect,
  disabled,
}: {
  difficulty: Difficulty
  onSelect: (difficulty: Difficulty) => void
  disabled?: boolean
}) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
        Dificultad (Generaciones)
      </p>
      <div className="mt-1.5 flex gap-2">
        {OPTIONS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => onSelect(d)}
            disabled={disabled}
            className={
              difficulty === d
                ? 'flex-1 rounded-lg bg-[#2a75bb] px-2 py-2 text-xs font-bold text-white shadow-sm sm:text-sm'
                : 'flex-1 rounded-lg bg-slate-100 px-2 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 sm:text-sm'
            }
          >
            {DIFFICULTY_LABEL[d]}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-slate-500">{DIFFICULTY_DESC[difficulty]}</p>
    </div>
  )
}
