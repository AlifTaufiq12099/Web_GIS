import {
  CATEGORY_KEYS,
  CATEGORY_META,
  WI_CLASS_KEYS,
  WI_CLASS_META,
  type SurveyStats,
} from '../../data/survey'
import { Icon } from '../ui/Icon'

interface MapLegendProps {
  stats: SurveyStats
}

export function MapLegend({ stats }: MapLegendProps) {
  return (
    <div className="pointer-events-auto w-64 rounded-xl border border-surface-container bg-surface-container-lowest/95 p-3 shadow-lg backdrop-blur-xl">
      <div className="mb-2 flex items-center justify-between border-b border-surface-container pb-1.5">
        <div className="flex items-center gap-1.5">
          <Icon name="legend_toggle" className="text-[15px] text-on-surface" />
          <span className="font-headline-sm text-[12px] font-semibold text-on-surface">Legenda Simbologi</span>
        </div>
        <span className="font-label-telemetry text-[9px] text-on-surface-variant">WGS 84</span>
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
                <Icon name={meta.icon} className="text-[10px]" filled />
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
                <span>{key}</span>
                <span className="ml-auto font-label-telemetry text-[9px] text-on-surface-variant">{stats.classCounts[key]}</span>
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
  )
}
