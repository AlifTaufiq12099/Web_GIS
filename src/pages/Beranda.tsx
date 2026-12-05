import { Link } from 'react-router-dom'
import { Icon } from '../components/ui/Icon'
import { formatDay, useSurveyData } from '../data/survey'

export function Beranda() {
  const { stats, loading, error } = useSurveyData()
  const penyeberangan = stats.counts.zebra + stats.counts.jembatan

  return (
    <>
      <div className="w-full border-b border-surface-container-high/40 bg-surface-container-low/60 px-margin py-space-xs backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-space-sm font-label-telemetry text-[11px] text-on-surface-variant">
          <div className="flex flex-wrap items-center gap-space-sm">
            <span className="flex h-2 w-2 relative">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-secondary opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-secondary" />
            </span>
            <span className="font-medium uppercase tracking-wide text-on-surface">Audit Fasilitas 2026</span>
            <span className="text-outline-variant">•</span>
            <span>EPSG:4326 (WGS 84)</span>
            <span className="text-outline-variant">•</span>
            <span>Kota Pekanbaru</span>
          </div>
          <div className="flex flex-wrap items-center gap-space-md">
            <span className="font-medium text-secondary">{error ? 'Data offline' : '100% In Sync'}</span>
            <span className="text-outline-variant">•</span>
            <span>{stats.total} Titik Terverifikasi</span>
          </div>
        </div>
      </div>

      <section className="w-full bg-surface px-margin py-space-xl lg:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-space-xl lg:grid-cols-12">
          <div className="flex flex-col items-start lg:col-span-7">
            <div className="mb-space-md inline-flex items-center gap-space-xs rounded bg-surface-container px-space-sm py-space-xs text-on-surface">
              <Icon name="location_city" className="text-[15px] text-secondary" />
              <span className="font-label-badge text-label-badge uppercase tracking-wider">GeoSurvei Platform</span>
            </div>
            <h1 className="max-w-2xl font-headline-xl text-headline-xl leading-tight tracking-tight text-on-surface text-balance">
              Pemetaan Walkability &amp; Keselamatan Pejalan Kaki Kota Pekanbaru
            </h1>
            <p className="mt-space-md max-w-xl font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
              Sistem Informasi Geografis interaktif untuk membaca sebaran fasilitas pejalan kaki,
              segmen pedestrian, dan Walkability Index lima kawasan prioritas di Kota Pekanbaru.
            </p>
            <div className="mt-space-lg flex flex-wrap items-center gap-space-md">
              <Link
                to="/peta"
                className="inline-flex items-center gap-space-sm rounded bg-primary px-space-lg py-space-md font-headline-sm text-headline-sm text-on-primary shadow-sm transition-all hover:bg-primary-container"
              >
                <Icon name="map" className="text-[18px]" />
                <span>Buka Peta Interaktif</span>
              </Link>
              <Link
                to="/katalog"
                className="inline-flex items-center gap-space-sm rounded bg-surface-container px-space-lg py-space-md font-headline-sm text-headline-sm text-on-surface transition-all hover:bg-surface-container-high"
              >
                <Icon name="folder_open" className="text-[18px] text-secondary" />
                <span>Lihat Katalog Data</span>
              </Link>
            </div>
            <div className="mt-space-xl flex w-full flex-wrap items-center gap-space-lg border-t border-surface-container-high/60 pt-space-md font-label-telemetry text-label-telemetry text-on-surface-variant">
              <div className="flex items-center gap-space-xs">
                <Icon name="check_circle" className="text-[15px] text-secondary" />
                <span>Standar Permen PUPR</span>
              </div>
              <div className="flex items-center gap-space-xs">
                <Icon name="route" className="text-[15px] text-secondary" />
                <span>Audit Jangkauan Spasial</span>
              </div>
              <div className="flex items-center gap-space-xs">
                <Icon name="accessible" className="text-[15px] text-secondary" />
                <span>Aksesibilitas Difabel</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:col-span-5">
            <div className="flex flex-col gap-space-md rounded-xl border border-surface-container-high/50 bg-surface-container-low p-space-lg shadow-sm">
              <div className="flex items-center justify-between font-label-spatial text-label-spatial text-on-surface-variant">
                <span className="font-semibold uppercase tracking-wider text-on-surface">Radar Spasial Kota</span>
                <span className="flex items-center gap-1 font-medium text-secondary">
                  <span className="h-1.5 w-1.5 rounded-full bg-secondary" /> Live Telemetry
                </span>
              </div>
              <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-surface-container-high/40 bg-surface-container-lowest p-1.5">
                <img
                  src="public/images/halte-bsi-cempedak-kencana.webp"
                  alt="Preview lokasi survei"
                  className="h-full w-full rounded object-cover"
                />
                <div className="pointer-events-none absolute bottom-3 left-3 rounded border border-surface-container-high bg-surface px-space-xs py-0.5 font-label-telemetry text-[10px] text-on-surface">
                  LAT: 0.5075 | LNG: 101.4480
                </div>
                <div className="pointer-events-none absolute bottom-3 right-3 rounded bg-surface/80 px-1 py-0.5 font-label-telemetry text-[8px] text-on-surface-variant backdrop-blur">
                  Dokumentasi Lapangan
                </div>
              </div>
              <div className="grid grid-cols-3 gap-space-xs font-label-telemetry text-label-telemetry">
                <div className="flex flex-col justify-between gap-1 rounded bg-surface-container p-space-xs">
                  <span className="text-[10px] text-on-surface-variant">Titik</span>
                  <span className="font-semibold text-on-surface">{loading ? '…' : stats.total}</span>
                </div>
                <div className="flex flex-col justify-between gap-1 rounded bg-surface-container p-space-xs">
                  <span className="text-[10px] text-on-surface-variant">Segmen</span>
                  <span className="font-semibold text-secondary">{loading ? '…' : stats.lineCount}</span>
                </div>
                <div className="flex flex-col justify-between gap-1 rounded bg-surface-container p-space-xs">
                  <span className="text-[10px] text-on-surface-variant">Kawasan</span>
                  <span className="font-semibold text-on-surface">{loading ? '…' : stats.areaCount}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full border-y border-surface-container-high/40 bg-surface-container-low/40 px-margin py-space-xl">
        <div className="mx-auto max-w-7xl">
          <div className="mb-space-lg flex flex-col justify-between gap-space-sm md:flex-row md:items-end">
            <div>
              <span className="block font-label-badge text-label-badge uppercase tracking-widest text-secondary">
                Kerangka Spasial
              </span>
              <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">3 Pilar Inventarisasi &amp; Evaluasi</h2>
            </div>
            <p className="max-w-md font-body-sm text-body-sm text-on-surface-variant">
              Struktur data standar untuk mengevaluasi konektivitas antartitik transit dan jalur pejalan kaki kota.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-space-md md:grid-cols-3">
            <div className="flex flex-col justify-between rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg shadow-xs transition-shadow hover:shadow-md">
              <div>
                <div className="mb-space-md flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded bg-surface-container text-primary">
                    <Icon name="location_on" className="text-[20px]" filled />
                  </div>
                  <span className="rounded bg-surface-container px-2 py-0.5 font-label-telemetry text-[11px] font-semibold text-secondary">
                    POINT
                  </span>
                </div>
                <h3 className="mb-space-xs font-headline-sm text-headline-sm text-on-surface">Titik Fasilitas Pejalan Kaki</h3>
                <p className="mb-space-md font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
                  Inventarisasi halte, trotoar, zebra cross, jembatan penyeberangan, dan temuan lain
                  lengkap dengan kondisi serta dokumentasi foto lapangan.
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-surface-container-high/40 pt-space-sm font-label-telemetry text-[11px]">
                <span className="text-on-surface-variant">Titik terdata</span>
                <span className="font-semibold text-on-surface">{loading ? '…' : `${stats.total} titik`}</span>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg shadow-xs transition-shadow hover:shadow-md">
              <div>
                <div className="mb-space-md flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded bg-surface-container text-primary">
                    <Icon name="route" className="text-[20px]" filled />
                  </div>
                  <span className="rounded bg-surface-container px-2 py-0.5 font-label-telemetry text-[11px] font-semibold text-secondary">
                    LINE
                  </span>
                </div>
                <h3 className="mb-space-xs font-headline-sm text-headline-sm text-on-surface">Jalur Pedestrian</h3>
                <p className="mb-space-md font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
                  Delineasi segmen trotoar dan jalur pejalan kaki per kawasan, diwarnai menurut
                  kelas Walkability Index kawasan.
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-surface-container-high/40 pt-space-sm font-label-telemetry text-[11px]">
                <span className="text-on-surface-variant">Total segmen</span>
                <span className="font-semibold text-on-surface">{loading ? '…' : `${stats.lineCount} segmen`}</span>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg shadow-xs transition-shadow hover:shadow-md">
              <div>
                <div className="mb-space-md flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded bg-surface-container text-primary">
                    <Icon name="layers" className="text-[20px]" filled />
                  </div>
                  <span className="rounded bg-surface-container px-2 py-0.5 font-label-telemetry text-[11px] font-semibold text-secondary">
                    AREA
                  </span>
                </div>
                <h3 className="mb-space-xs font-headline-sm text-headline-sm text-on-surface">Kawasan Walkability</h3>
                <p className="mb-space-md font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
                  Deliniasi lima kawasan prioritas dengan skor Walkability Index dari sembilan
                  parameter keselamatan dan kenyamanan pejalan kaki.
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-surface-container-high/40 pt-space-sm font-label-telemetry text-[11px]">
                <span className="text-on-surface-variant">Zebra &amp; jembatan</span>
                <span className="font-semibold text-secondary">{loading ? '…' : `${stats.areaCount} kawasan · ${penyeberangan} crossing`}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full bg-surface px-margin py-space-xl">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-space-lg rounded-xl border border-surface-container-high/60 bg-surface-container-low p-space-lg md:flex-row">
          <div className="flex items-center gap-space-md">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-surface-container-high/40 bg-surface-container-lowest">
              <Icon name="layers" className="text-[22px] text-secondary" />
            </div>
            <div>
              <h4 className="font-headline-sm text-headline-sm text-on-surface">Integrasi Data Terbuka WGS 84</h4>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Kompatibel dengan QGIS, Leaflet 1.9, dan format standar GeoJSON RFC 7946.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-space-sm">
            <Link
              to="/peta"
              className="inline-flex items-center gap-space-xs rounded bg-primary px-space-md py-space-xs font-headline-sm text-body-sm text-on-primary transition-all hover:bg-primary-container"
            >
              <span>Buka Peta</span>
              <Icon name="arrow_forward" className="text-[16px]" />
            </Link>
            <Link
              to="/tentang"
              className="inline-flex items-center gap-space-xs rounded border border-surface-container-high px-space-md py-space-xs text-body-sm text-on-surface transition-all hover:bg-surface-container"
            >
              Metodologi
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-space-md flex max-w-7xl flex-wrap items-center justify-between gap-2 font-label-telemetry text-[10px] text-on-surface-variant">
          <span>
            Survei terakhir: <span className="text-on-surface">{formatDay(stats.latestSurvey)}</span>
          </span>
          <span>
            {stats.areaCount} kawasan · {stats.lineCount} segmen · {stats.photoCount} foto lapangan
          </span>
        </div>
      </section>
    </>
  )
}
