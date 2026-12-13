import { ITEM_SPRITES, type BagItems } from '../lib/bag'

interface Props {
  bag: BagItems
  onClose: () => void
}

export default function BagModal({ bag, onClose }: Props) {
  const items = [
    {
      key: 'razzBerry',
      sprite: ITEM_SPRITES.razzBerry,
      name: 'Baya Frambu',
      qty: bag.razzBerry,
      effect: 'Usala antes de lanzar una Ball para sumar +15% de probabilidad de captura.',
      howToGet: 'Se gana al completar cualquier crucigrama (+1) o Gimnasio (+2).',
      accent: 'border-[#E30613] bg-[#FFEDEA]',
    },
    {
      key: 'fullHeal',
      sprite: ITEM_SPRITES.fullHeal,
      name: 'Cura Total',
      qty: bag.fullHeal,
      effect: 'Usala durante la batalla para limpiar humo, hielo, quemadura, sueño y curar a tu Compañero al instante.',
      howToGet: 'Se gana al terminar con ≤ 2 errores o al vencer un Gimnasio.',
      accent: 'border-[#2563EB] bg-[#EEF0FF]',
    },
    {
      key: 'masterBall',
      sprite: ITEM_SPRITES.masterBall,
      name: 'Master Ball',
      qty: bag.masterBall,
      effect: 'Captura garantizada al 100% sin fallar. Guardala para Legendarios o ✨ Shiny.',
      howToGet: 'Solo se gana cada 5 victorias seguidas en Gimnasios (contrarreloj en modo Difícil).',
      accent: 'border-purple-700 bg-purple-50',
    },
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/75 p-3 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Mochila de Entrenador"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#111827] bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#111827] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <img
              src={ITEM_SPRITES.bagPouch}
              alt="Mochila"
              className="h-9 w-9 object-contain [image-rendering:pixelated]"
            />
            <div>
              <h2 className="font-display text-xl font-extrabold">Mochila</h2>
              <p className="text-xs text-[#E5E7EB]">Objetos de apoyo para batalla y captura</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border-2 border-white/20 bg-white/10 px-3 py-1.5 font-display text-xs font-bold text-white hover:bg-white/20"
          >
            Cerrar
          </button>
        </div>

        <div className="space-y-3 p-4">
          {items.map((item) => (
            <div
              key={item.key}
              className="flex items-start gap-3 rounded-2xl border-2 border-[#111827] bg-white p-3.5 shadow-xs"
            >
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 ${item.accent}`}
              >
                <img
                  src={item.sprite}
                  alt={item.name}
                  className="h-9 w-9 object-contain [image-rendering:pixelated]"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-extrabold text-[#111827]">{item.name}</h3>
                  <span className="rounded-full bg-[#111827] px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                    ×{item.qty}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-[#111827]">{item.effect}</p>
                <p className="mt-1 text-[11px] text-[#4B5563]">{item.howToGet}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
