import { useState } from 'react'
import { REGIONS, badgeKey, type BadgeMap, type RegionId } from '../lib/world'

interface Props {
  badges: BadgeMap
  initialRegionId: RegionId
  onClose: () => void
}

export default function MedalCaseModal({ badges, initialRegionId, onClose }: Props) {
  const [regionId, setRegionId] = useState<RegionId>(initialRegionId)
  const region = REGIONS.find((r) => r.id === regionId) ?? REGIONS[0]
  const earnedCount = region.zones.filter((z) => Boolean(badges[badgeKey(region.id, z.id)])).length

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/75 p-3 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Estuche de Medallas"
    >
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border-2 border-[#111827] bg-white shadow-2xl">
        {/* Encabezado negro editorial */}
        <div className="flex items-center justify-between bg-[#111827] px-5 py-3.5 text-white">
          <div>
            <h2 className="font-display text-xl font-extrabold">Estuche de Medallas</h2>
            <p className="font-mono text-xs text-[#E5E7EB]">
              {region.name}: <b>{earnedCount}</b> / {region.zones.length} obtenidas
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border-2 border-white/20 bg-white/10 px-3 py-1.5 font-display text-xs font-bold text-white hover:bg-white/20"
          >
            Cerrar
          </button>
        </div>

        {/* Selector de región */}
        <div className="flex gap-2 border-b-2 border-[#111827] bg-[#F3F4F6] px-4 py-3">
          {REGIONS.map((r) => {
            const count = r.zones.filter((z) => Boolean(badges[badgeKey(r.id, z.id)])).length
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setRegionId(r.id)}
                className={`flex-1 rounded-full border-2 border-[#111827] px-3 py-1.5 font-display text-xs font-extrabold transition ${
                  regionId === r.id
                    ? 'bg-[#111827] text-white'
                    : 'bg-white text-[#111827] hover:bg-[#E5E7EB]'
                }`}
              >
                {r.name} ({count}/9)
              </button>
            )
          })}
        </div>

        {/* Grilla de las 8 Medallas oficiales de PokéAPI + Copa de Liga */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-3 gap-3">
            {region.zones.map((zone) => {
              const earned = Boolean(badges[badgeKey(region.id, zone.id)])
              return (
                <div
                  key={zone.id}
                  className={`flex flex-col items-center rounded-2xl border-2 p-3 text-center transition ${
                    earned
                      ? 'border-[#111827] bg-white shadow-sm'
                      : 'border-[#E5E7EB] bg-[#F9FAFB]'
                  }`}
                >
                  <span className="self-start font-mono text-[10px] font-bold text-[#6B7280]">
                    {zone.code}
                  </span>
                  <div className="my-1.5 flex h-14 w-14 items-center justify-center">
                    {zone.badgeUrl ? (
                      <img
                        src={zone.badgeUrl}
                        alt={zone.badgeName}
                        className={`h-12 w-12 object-contain transition ${
                          earned ? 'drop-shadow' : 'brightness-0 opacity-20'
                        }`}
                      />
                    ) : (
                      <span
                        className={`text-4xl transition ${earned ? '' : 'opacity-20 grayscale'}`}
                        aria-hidden
                      >
                        🏆
                      </span>
                    )}
                  </div>
                  <p className="font-display text-xs font-extrabold leading-tight text-[#111827]">
                    {zone.badgeName}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-[#4B5563]">
                    {zone.isLeague ? `Campeón ${zone.leaderName}` : `Líder ${zone.leaderName}`}
                  </p>
                  <span
                    className={`mt-2 rounded-full px-2 py-0.5 font-display text-[9px] font-extrabold ${
                      earned
                        ? 'bg-[#F59E0B] text-[#111827]'
                        : 'bg-[#E5E7EB] text-[#6B7280]'
                    }`}
                  >
                    {earned ? 'Obtenida' : 'Pendiente'}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
