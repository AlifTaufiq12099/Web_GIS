import { useEffect, useState } from 'react'
import {
  CATEGORY_KEYS,
  CATEGORY_META,
  WI_CLASS_KEYS,
  WI_CLASS_META,
  type SurveyStats,
  type WalkabilityClass,
} from '../../data/survey'
import { Icon } from '../ui/Icon'
import { CategoryIcon } from '../ui/CategoryIcon'

const WI_CLASS_RANGE: Record<WalkabilityClass, string> = {
  Tinggi: '>70',
  Sedang: '50–70',
  Rendah: '<50',
}

interface MapLegendProps {
  stats: SurveyStats
  open: boolean
  onToggle: () => void
  onClose: () => void
}

export function MapLegend({ stats, open, onToggle, onClose }: MapLegendProps) {
  const [rendered, setRendered] = useState(open)

  useEffect(() => {
    if (open) setRendered(true)
  }, [open])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  return (
    <div className="pointer-events-none flex flex-col items-end gap-2">
      {rendered && (
        <div
          id="map-legend-popup"
          role="dialog"
          aria-label="Legenda Simbologi"
          onAnimationEnd={() => {
            if (!open) setRendered(false)
          }}
          className={`gs-legend-popup pointer-events-auto w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-surface-container bg-surface-container-lowest/95 p-3.5 shadow-2xl backdrop-blur-xl ${
            open ? 'gs-legend-popup--open' : 'gs-legend-popup--closing'
          }`}
        >
          <div className="mb-2.5 flex items-center justify-between border-b border-surface-container pb-2">
            <div className="flex items-center gap-1.5">
              <Icon name="legend_toggle" className="text-[16px] text-secondary" />
              <span className="font-headline-sm text-[12px] font-semibold text-on-surface">Legenda Simbologi</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-label-telemetry text-[9px] text-on-surface-variant">WGS 84</span>
              <button
                type="button"
                onClick={onClose}
                className="flex h-6 w-6 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
                title="Tutup legenda"
                aria-label="Tutup legenda"
              >
                <Icon name="close" className="text-[15px]" />
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            {CATEGORY_KEYS.map((key) => {
              const meta = CATEGORY_META[key]
              return (
                <div key={key} className="flex items-center gap-2 font-body-sm text-[11px] text-on-surface">
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: meta.color }}
                  >
                    <CategoryIcon category={key} className="text-[10px]" filled />
                  </span>
                  <span className="truncate">{meta.label}</span>
                  <span className="ml-auto font-label-telemetry text-[9px] text-on-surface-variant">{stats.counts[key]}</span>
                </div>
              )
            })}

            <div className="border-t border-surface-container pt-1.5">
              <span className="mb-1 block font-label-telemetry text-[9px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Indeks Walkability
              </span>
              {WI_CLASS_KEYS.map((key) => {
                const meta = WI_CLASS_META[key]
                return (
                  <div key={key} className="flex items-center gap-2 font-body-sm text-[11px] text-on-surface">
                    <span className="h-3 w-4 shrink-0 rounded-sm border" style={{ backgroundColor: meta.tint, borderColor: meta.color }} />
                    <span>
                      {key}{' '}
                      <span className="font-label-telemetry text-[9px] text-on-surface-variant">
                        ({WI_CLASS_RANGE[key]})
                      </span>
                    </span>
                    <span className="ml-auto whitespace-nowrap font-label-telemetry text-[9px] text-on-surface-variant">
                      {stats.areaClassCounts[key]} kawasan · {stats.classCounts[key]} titik
                    </span>
                  </div>
                )
              })}
            </div>

            <div className="flex items-center gap-2 border-t border-surface-container pt-1.5 font-body-sm text-[11px] text-on-surface">
              <span className="mx-0.5 h-1 w-3 shrink-0 rounded-full bg-secondary" />
              <span className="truncate">Garis pedestrian</span>
              <span className="ml-auto font-label-telemetry text-[9px] text-on-surface-variant">{stats.lineCount}</span>
            </div>
            <div className="flex items-center gap-2 font-body-sm text-[11px] text-on-surface">
              <span className="h-3 w-3 shrink-0 rounded-sm border border-dashed border-outline" />
              <span className="truncate">Batas kawasan</span>
              <span className="ml-auto font-label-telemetry text-[9px] text-on-surface-variant">{stats.areaCount}</span>
            </div>
            <div className="flex items-center gap-2 font-body-sm text-[11px] text-on-surface">
              <span className="h-2 w-2 shrink-0 rounded-full bg-error" />
              <span className="truncate">Tidak layak</span>
              <span className="ml-auto font-label-telemetry text-[9px] text-on-surface-variant">{stats.conditionCounts['Tidak Layak']}</span>
            </div>
            <div className="flex items-center gap-2 font-body-sm text-[11px] text-on-surface">
              <span className="h-2 w-2 shrink-0 rounded-full bg-outline" />
              <span className="truncate">Belum dinilai</span>
              <span className="ml-auto font-label-telemetry text-[9px] text-on-surface-variant">{stats.conditionCounts['Belum dinilai']}</span>
            </div>
            <div className="border-t border-surface-container pt-1.5 font-label-telemetry text-[9px] text-on-surface-variant">
              Klik titik, garis, atau kawasan untuk melihat detail.
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls="map-legend-popup"
        className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 font-body-sm text-[11px] font-semibold shadow-md backdrop-blur-xl transition-all duration-200 active:scale-95 ${
          open
            ? 'border-secondary/40 bg-primary text-on-primary shadow-lg'
            : 'border-surface-container bg-surface-container-lowest/95 text-on-surface hover:border-outline-variant hover:bg-surface-container-lowest hover:shadow-lg'
        }`}
      >
        <Icon name="legend_toggle" className={`text-[16px] ${open ? 'text-secondary-container' : 'text-secondary'}`} />
        <span>Legenda</span>
        <Icon
          name="expand_less"
          className={`text-[16px] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
    </div>
  )
}
