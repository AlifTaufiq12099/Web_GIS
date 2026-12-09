import { Link } from 'react-router-dom'
import { WI_CLASS_META, type SurveyAreaFeature } from '../../data/survey'
import { Icon } from './Icon'

interface WalkabilitySummaryTableProps {
  areas: SurveyAreaFeature[]
  loading?: boolean
  compact?: boolean
}

export function WalkabilitySummaryTable({
  areas,
  loading = false,
  compact = false,
}: WalkabilitySummaryTableProps) {
  const sortedAreas = [...areas].sort((a, b) => a.properties.kode.localeCompare(b.properties.kode))
  const totalFacilities = sortedAreas.reduce((sum, area) => sum + (area.properties.jumlahFas || 0), 0)
  const totalBad = sortedAreas.reduce((sum, area) => sum + (area.properties.jmlTidak || 0), 0)
  const avgWi = sortedAreas.length
    ? Math.round(sortedAreas.reduce((sum, area) => sum + (area.properties.nilaiWi || 0), 0) / sortedAreas.length)
    : 0

  return (
    <div className="overflow-hidden rounded-xl border border-surface-container-high/60 bg-surface-container-lowest shadow-xs">
      <div className="flex flex-col justify-between gap-space-xs border-b border-surface-container-high/60 bg-surface-container-low/50 px-space-lg py-space-md sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-1.5">
            <Icon name="table_chart" className="text-[18px] text-secondary" />
            <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
              Ringkasan Walkability Index (WI) per Kawasan
            </h3>
          </div>
          <p className="mt-0.5 font-body-sm text-[12px] text-on-surface-variant">
            Rekapitulasi jumlah fasilitas, kondisi tidak layak, skor WI, dan klasifikasi 5 kawasan survei.
          </p>
        </div>
        {!compact && (
          <Link
            to="/peta"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-surface-container-high bg-surface-container-lowest px-space-sm py-1.5 font-body-sm text-[12px] font-medium text-on-surface transition-colors hover:bg-surface-container"
          >
            <Icon name="map" className="text-[15px] text-secondary" />
            <span>Lihat di Peta</span>
          </Link>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-surface-container bg-surface-container-low/70 font-label-telemetry text-[10px] uppercase tracking-wider text-on-surface-variant">
              <th className="px-space-md py-space-sm">Kode</th>
              <th className="px-space-md py-space-sm">Kawasan</th>
              <th className="px-space-md py-space-sm text-right">Jumlah Fasilitas</th>
              <th className="px-space-md py-space-sm text-right">Tidak Layak</th>
              <th className="px-space-md py-space-sm text-right">Nilai WI</th>
              <th className="px-space-md py-space-sm text-right">Kelas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container/70 font-body-sm text-body-sm text-on-surface">
            {loading && (
              <tr>
                <td colSpan={6} className="px-space-md py-8 text-center text-on-surface-variant">
                  Memuat ringkasan kawasan…
                </td>
              </tr>
            )}
            {!loading && sortedAreas.length === 0 && (
              <tr>
                <td colSpan={6} className="px-space-md py-8 text-center text-on-surface-variant">
                  Belum ada data kawasan walkability.
                </td>
              </tr>
            )}
            {sortedAreas.map((area) => {
              const props = area.properties
              const wiMeta = WI_CLASS_META[props.kelas]
              return (
                <tr key={props.kode} className="transition-colors hover:bg-surface-container-low/50">
                  <td className="px-space-md py-space-sm">
                    <span
                      className="inline-flex min-w-[2.25rem] items-center justify-center rounded px-1.5 py-0.5 font-label-telemetry text-[11px] font-semibold"
                      style={{ color: wiMeta.color, backgroundColor: wiMeta.tint }}
                    >
                      {props.kode}
                    </span>
                  </td>
                  <td className="px-space-md py-space-sm font-medium text-on-surface">
                    {props.name}
                  </td>
                  <td className="px-space-md py-space-sm text-right font-label-telemetry text-on-surface">
                    {props.jumlahFas} <span className="text-on-surface-variant">fasilitas</span>
                  </td>
                  <td className="px-space-md py-space-sm text-right font-label-telemetry">
                    {props.jmlTidak > 0 ? (
                      <span className="inline-flex items-center rounded bg-error-container px-1.5 py-0.5 text-[11px] font-semibold text-on-error-container">
                        {props.jmlTidak} tidak layak
                      </span>
                    ) : (
                      <span className="text-on-surface-variant">0</span>
                    )}
                  </td>
                  <td className="px-space-md py-space-sm text-right font-label-telemetry font-semibold text-on-surface">
                    <div className="inline-flex items-center gap-2">
                      <div className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-surface-container sm:block">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, Math.max(0, props.nilaiWi))}%`,
                            backgroundColor: wiMeta.color,
                          }}
                        />
                      </div>
                      <span>{props.nilaiWi}</span>
                    </div>
                  </td>
                  <td className="px-space-md py-space-sm text-right">
                    <span
                      className="inline-flex items-center rounded border px-2 py-0.5 font-label-telemetry text-[10px] font-semibold"
                      style={{
                        color: wiMeta.color,
                        backgroundColor: wiMeta.tint,
                        borderColor: wiMeta.border,
                      }}
                    >
                      {props.kelas}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
          {!loading && sortedAreas.length > 0 && (
            <tfoot>
              <tr className="border-t border-surface-container-high/60 bg-surface-container-low/60 font-label-telemetry text-[11px] font-semibold text-on-surface">
                <td className="px-space-md py-space-sm" colSpan={2}>
                  Total / Rata-rata ({sortedAreas.length} Kawasan)
                </td>
                <td className="px-space-md py-space-sm text-right">{totalFacilities} fasilitas</td>
                <td className="px-space-md py-space-sm text-right text-error">{totalBad} tidak layak</td>
                <td className="px-space-md py-space-sm text-right">Rata-rata {avgWi}</td>
                <td className="px-space-md py-space-sm text-right text-on-surface-variant">Skala 0–100</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <div className="border-t border-surface-container bg-surface-container-low/40 px-space-lg py-space-xs font-body-sm text-[11px] text-on-surface-variant">
        <strong className="font-medium text-on-surface">Catatan:</strong> Jembatan berada di batas K1/K5 sehingga
        dihitung di kedua kawasan pada tabel ({totalFacilities} fasilitas), sedangkan pada filter titik peta jembatan
        tercatat pada K1 sehingga K5 menampilkan 1 titik.
      </div>
    </div>
  )
}
