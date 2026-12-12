import { DIFFICULTY_LABEL, type Difficulty } from '../lib/crossword'

const OPTIONS: Difficulty[] = ['facil', 'medio', 'dificil']

/**
 * Selector de dificultad por tamaño de tablero: Fácil 7x7, Medio
 * 10x10, Difícil 12x12 (regla de Wilson, 2026-12-12). Todas las
 * dificultades usan las mismas reglas de huecos (5-9 letras, sin
 * huecos de 3 ni 4, máx 4 de 1 y 3 de 2).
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
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Dificultad</p>
      <div className="mt-1 flex gap-2">
        {OPTIONS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => onSelect(d)}
            disabled={disabled}
            className={
              difficulty === d
                ? 'flex-1 rounded-lg bg-[#2a75bb] px-2 py-2 text-sm font-bold text-white'
                : 'flex-1 rounded-lg bg-slate-100 px-2 py-2 text-sm font-bold text-slate-600'
            }
          >
            {DIFFICULTY_LABEL[d]}
          </button>
        ))}
      </div>
      {difficulty === 'dificil' && (
        <p className="mt-1 text-xs text-slate-500">
          El tablero de 12x12 no tiene plantillas fijas: se genera por
          cruces, como el respaldo.
        </p>
      )}
    </div>
  )
}
