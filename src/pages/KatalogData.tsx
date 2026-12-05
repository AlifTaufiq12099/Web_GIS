import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { PhotoLightbox } from '../components/map/PhotoLightbox'
import { Icon } from '../components/ui/Icon'
import { deleteSite } from '../data/api'
import {
  CATEGORY_KEYS,
  CATEGORY_META,
  CONDITION_KEYS,
  CONDITION_META,
  KAWASAN_KEYS,
  KAWASAN_META,
  WI_CLASS_KEYS,
  WI_CLASS_META,
  assetUrl,
  formatCoordinateDetail,
  formatDateTime,
  formatDay,
  useSurveyData,
  type CategoryKey,
  type ConditionKey,
  type KawasanKey,
  type SurveyFeature,
  type WalkabilityClass,
} from '../data/survey'

const PAGE_SIZE = 10

type CategoryFilter = 'all' | CategoryKey
type PhotoFilter = 'all' | 'with' | 'without'
type ConditionFilter = 'all' | ConditionKey
type ClassFilter = 'all' | WalkabilityClass
type KawasanFilter = 'all' | 'LUAR' | KawasanKey

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

function csvCell(value: string | number) {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number) {
  const radius = 6371000
  const toRad = (value: number) => (value * Math.PI) / 180
  const phi1 = toRad(lat1)
  const phi2 = toRad(lat2)
  const deltaPhi = toRad(lat2 - lat1)
  const deltaLambda = toRad(lng2 - lng1)
  const a =
    Math.sin(deltaPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) ** 2
  return 2 * radius * Math.asin(Math.sqrt(a))
}

function uniqueBridgeCount(features: SurveyFeature[]) {
  const bridges = features.filter((feature) => feature.properties.category === 'jembatan')
  const unique: SurveyFeature[] = []
  for (const bridge of bridges) {
    const [lng, lat] = bridge.geometry.coordinates
    const duplicate = unique.some((existing) => {
      const [existingLng, existingLat] = existing.geometry.coordinates
      return distanceMeters(lat, lng, existingLat, existingLng) < 60
    })
    if (!duplicate) unique.push(bridge)
  }
  return unique.length
}

function formatLengthMeters(value: number) {
  if (value >= 1000) return `${(value / 1000).toFixed(2).replace('.', ',')} km`
  return `${Math.round(value)} m`
}

export function KatalogData() {
  const { features, stats, loading, error, refresh } = useSurveyData()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all')
  const [photoFilter, setPhotoFilter] = useState<PhotoFilter>('all')
  const [conditionFilter, setConditionFilter] = useState<ConditionFilter>('all')
  const [classFilter, setClassFilter] = useState<ClassFilter>('all')
  const [kawasanFilter, setKawasanFilter] = useState<KawasanFilter>('all')
  const [page, setPage] = useState(1)
  const [lightboxFeature, setLightboxFeature] = useState<SurveyFeature | null>(null)
  const [deletingCode, setDeletingCode] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const status = searchParams.get('added')
    ? 'added'
    : searchParams.get('updated')
      ? 'updated'
      : searchParams.get('deleted')
        ? 'deleted'
        : null
  const statusMessage =
    status === 'added'
      ? 'Data survei baru berhasil disimpan ke database.'
      : status === 'updated'
        ? 'Perubahan data survei berhasil disimpan.'
        : status === 'deleted'
          ? 'Data survei berhasil dihapus dari database.'
          : ''

  const dismissStatus = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('added')
    next.delete('updated')
    next.delete('deleted')
    setSearchParams(next, { replace: true })
  }

  const handleDelete = async (feature: SurveyFeature) => {
    const { id, name } = feature.properties
    if (!window.confirm(`Hapus ${id} — ${name}? Tindakan ini tidak dapat dibatalkan.`)) return
    setDeletingCode(id)
    setActionError(null)
    try {
      await deleteSite(id)
      if (lightboxFeature?.properties.id === id) setLightboxFeature(null)
      refresh()
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'Gagal menghapus data survei.')
    } finally {
      setDeletingCode(null)
    }
  }

  const filteredFeatures = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return features.filter((feature) => {
      const properties = feature.properties
      const photoCount = properties.photos?.length ?? 0
      if (categoryFilter !== 'all' && properties.category !== categoryFilter) return false
      if (photoFilter === 'with' && photoCount === 0) return false
      if (photoFilter === 'without' && photoCount > 0) return false
      if (conditionFilter !== 'all' && properties.kondisi !== conditionFilter) return false
      if (classFilter !== 'all' && properties.kelasWi !== classFilter) return false
      if (kawasanFilter !== 'all' && (properties.kawasanKode || 'LUAR') !== kawasanFilter) return false
      if (!normalized) return true
      return (
        properties.name.toLowerCase().includes(normalized) ||
        properties.id.toLowerCase().includes(normalized) ||
        properties.categoryLabel.toLowerCase().includes(normalized) ||
        properties.kawasan.toLowerCase().includes(normalized)
      )
    })
  }, [features, query, categoryFilter, photoFilter, conditionFilter, classFilter, kawasanFilter])

  const totalPages = Math.max(1, Math.ceil(filteredFeatures.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageFeatures = filteredFeatures.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const distribution = useMemo(() => {
    const bridgeCount = uniqueBridgeCount(features)
    const lengthLabel = formatLengthMeters(stats.lineLength)
    return CATEGORY_KEYS.map((key) => {
      if (key === 'trotoar') {
        return {
          key,
          label: 'Trotoar',
          count: stats.lineCount,
          detail: `${stats.lineCount} ruas / ${lengthLabel}`,
        }
      }
      if (key === 'jembatan') {
        return {
          key,
          label: 'Jembatan',
          count: bridgeCount,
          detail: `${bridgeCount}`,
        }
      }
      return {
        key,
        label: CATEGORY_META[key].short,
        count: stats.counts[key],
        detail: `${stats.counts[key]}`,
      }
    })
  }, [features, stats])

  const distributionTotal = distribution.reduce((total, item) => total + item.count, 0)
  const dominant = distribution.reduce(
    (best, item) => (item.count > best.count ? item : best),
    distribution[0],
  )
  const dominantPercent = distributionTotal
    ? Math.round((dominant.count / distributionTotal) * 100)
    : 0
  const dominantUnit = dominant.key === 'trotoar' ? 'ruas' : dominant.key === 'jembatan' ? 'objek' : 'titik'
  const penyeberangan = stats.counts.zebra + uniqueBridgeCount(features)
  const photoPercent = stats.total ? Math.round((stats.withPhoto / stats.total) * 100) : 0

  const resetFilters = () => {
    setQuery('')
    setCategoryFilter('all')
    setPhotoFilter('all')
    setConditionFilter('all')
    setClassFilter('all')
    setKawasanFilter('all')
    setPage(1)
  }

  const exportGeoJson = () => {
    const collection = {
      type: 'FeatureCollection',
      name: 'GeoSurvei Pekanbaru — hasil filter katalog',
      features: filteredFeatures,
    }
    downloadFile('geosurvei-pekanbaru.geojson', JSON.stringify(collection, null, 2), 'application/geo+json')
  }

  const exportCsv = () => {
    const header = [
      'id',
      'nama',
      'kategori',
      'kawasan',
      'kondisi',
      'nilai_wi',
      'kelas_wi',
      'latitude',
      'longitude',
      'elevasi_m',
      'waktu_survei',
      'jumlah_foto',
      'foto',
    ]
    const rows = filteredFeatures.map((feature) => {
      const [lng, lat] = feature.geometry.coordinates
      return [
        feature.properties.id,
        feature.properties.name,
        feature.properties.categoryLabel,
        feature.properties.kawasan,
        feature.properties.kondisi,
        feature.properties.nilaiWi,
        feature.properties.kelasWi,
        lat,
        lng,
        feature.properties.altitude,
        feature.properties.timestamp,
        feature.properties.photos?.length ?? 0,
        feature.properties.photo,
      ]
        .map(csvCell)
        .join(',')
    })
    downloadFile('geosurvei-pekanbaru.csv', `\uFEFF${[header.join(','), ...rows].join('\n')}`, 'text/csv;charset=utf-8')
  }

  return (
    <div className="w-full px-margin py-space-xl">
      <div className="flex flex-col gap-space-lg">
        <div className="flex flex-col justify-between gap-space-md rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg lg:flex-row lg:items-end">
          <div className="flex max-w-3xl flex-col gap-space-xs">
            <div className="flex items-center gap-space-xs font-label-telemetry text-label-telemetry text-on-surface-variant">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-secondary" />
              <span>AUDIT FASILITAS PEDESTRIAN &amp; TRANSIT // WGS 84 EPSG:4326</span>
            </div>
            <h1 className="font-headline-xl text-headline-xl font-bold tracking-tight text-on-surface">
              Katalog &amp; Analisis Spasial
            </h1>
            <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
              Data inventarisasi titik fasilitas pejalan kaki, segmen pedestrian, dan kawasan
              Walkability Index di Kota Pekanbaru, lengkap dengan kondisi, koordinat, dan foto lapangan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-space-xs">
            <Link
              to="/tambah"
              className="flex items-center gap-space-xs rounded-lg bg-primary px-space-md py-space-sm font-body-sm text-body-sm text-on-primary transition-colors hover:bg-primary-container"
            >
              <Icon name="add_location_alt" className="text-[16px]" />
              <span>Tambah Data</span>
            </Link>
            <button
              type="button"
              onClick={exportGeoJson}
              className="flex items-center gap-space-xs rounded-lg border border-surface-container-high/60 bg-surface-container px-space-md py-space-sm font-body-sm text-body-sm text-on-surface transition-colors hover:bg-surface-container-high"
            >
              <Icon name="download" className="text-[16px]" />
              <span>Unduh GeoJSON</span>
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="flex items-center gap-space-xs rounded-lg border border-surface-container-high/60 bg-surface-container px-space-md py-space-sm font-body-sm text-body-sm text-on-surface transition-colors hover:bg-surface-container-high"
            >
              <Icon name="table_chart" className="text-[16px]" />
              <span>Ekspor CSV</span>
            </button>
            <Link
              to="/peta"
              className="flex items-center gap-space-xs rounded-lg border border-surface-container-high/60 bg-surface-container px-space-md py-space-sm font-body-sm text-body-sm text-on-surface transition-colors hover:bg-surface-container-high"
            >
              <Icon name="map" className="text-[16px]" />
              <span>Buka Peta</span>
            </Link>
          </div>
        </div>

        {statusMessage && (
          <div className="flex items-center justify-between gap-space-sm rounded-lg border border-secondary/30 bg-secondary-container/40 px-space-md py-space-sm text-on-secondary-container">
            <div className="flex items-center gap-2">
              <Icon name="check_circle" className="text-[18px]" />
              <p className="font-body-sm text-body-sm">{statusMessage}</p>
            </div>
            <button
              type="button"
              onClick={dismissStatus}
              className="flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-secondary-container"
              aria-label="Tutup notifikasi"
            >
              <Icon name="close" className="text-[16px]" />
            </button>
          </div>
        )}

        {actionError && (
          <div className="flex items-center justify-between gap-space-sm rounded-lg border border-error/30 bg-error-container px-space-md py-space-sm text-on-error-container">
            <div className="flex items-center gap-2">
              <Icon name="error" className="text-[18px]" />
              <p className="font-body-sm text-body-sm">{actionError}</p>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-on-error-container/10"
              aria-label="Tutup pesan error"
            >
              <Icon name="close" className="text-[16px]" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-space-md md:grid-cols-3">
          <div className="flex flex-col justify-between gap-space-sm rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-md">
            <div className="flex items-center justify-between font-label-telemetry text-label-telemetry text-on-surface-variant">
              <span className="font-semibold uppercase tracking-wider">Distribusi Kategori</span>
              <Icon name="pie_chart" className="text-[16px]" />
            </div>
            <div className="flex flex-col gap-space-xs">
              <div className="flex items-baseline justify-between font-label-telemetry text-label-telemetry">
                <span className="font-headline-md font-bold text-on-surface">
                  {loading ? '…' : distributionTotal}{' '}
                  <span className="font-body-sm font-normal text-on-surface-variant">Objek Terinventaris</span>
                </span>
                <span className="font-semibold text-secondary">
                  {loading ? '…' : `${photoPercent}% Berfoto`}
                </span>
              </div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-container">
                {distribution.map((item) => (
                  <div
                    key={item.key}
                    className="h-full"
                    style={{
                      width: `${distributionTotal ? (item.count / distributionTotal) * 100 : 0}%`,
                      backgroundColor: CATEGORY_META[item.key].color,
                    }}
                    title={`${item.label}: ${item.detail}`}
                  />
                ))}
              </div>
              <div className="grid grid-cols-1 gap-1 pt-0.5 font-label-telemetry text-[10px] text-on-surface-variant sm:grid-cols-2">
                {distribution.map((item) => (
                  <span key={item.key} className="flex items-center gap-1" title={`${item.label}: ${item.detail}`}>
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: CATEGORY_META[item.key].color }}
                    />
                    {item.label} ({item.detail})
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-space-sm rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-md">
            <div className="flex items-center justify-between font-label-telemetry text-label-telemetry text-on-surface-variant">
              <span className="font-semibold uppercase tracking-wider">Kelengkapan Dokumentasi</span>
              <span className="inline-flex items-center gap-1 font-semibold text-secondary">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-secondary" /> AKTIF
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="font-headline-md font-bold text-on-surface">
                {loading ? '…' : `${stats.withPhoto}/${stats.total}`}
              </span>
              <span className="font-label-telemetry text-label-telemetry text-on-surface-variant">
                Metadata: <strong className="text-on-surface">WGS 84</strong>
              </span>
            </div>
            <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
              <div className="h-full bg-secondary" style={{ width: `${photoPercent}%` }} />
            </div>
            <div className="flex items-center justify-between border-t border-surface-container pt-space-xs font-label-telemetry text-label-telemetry text-on-surface-variant">
              <span>Titik dengan foto lapangan</span>
              <span className="font-medium text-secondary">{photoPercent}% Terdokumentasi</span>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-space-sm rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-md">
            <div className="flex items-center justify-between font-label-telemetry text-label-telemetry text-on-surface-variant">
              <span className="font-semibold uppercase tracking-wider">Inventaris Entitas Spasial</span>
              <Icon name="layers" className="text-[16px]" />
            </div>
            <div className="grid grid-cols-3 gap-space-xs text-center">
              <div className="rounded-lg bg-surface-container-low p-space-xs">
                <span className="block font-headline-sm font-bold text-on-surface">{stats.total}</span>
                <span className="font-label-telemetry text-[10px] text-on-surface-variant">Titik</span>
              </div>
              <div className="rounded-lg bg-surface-container-low p-space-xs">
                <span className="block font-headline-sm font-bold text-secondary">{stats.lineCount}</span>
                <span className="font-label-telemetry text-[10px] text-on-surface-variant">Segmen</span>
              </div>
              <div className="rounded-lg bg-surface-container-low p-space-xs">
                <span className="block font-headline-sm font-bold text-on-surface">{stats.areaCount}</span>
                <span className="font-label-telemetry text-[10px] text-on-surface-variant">Kawasan</span>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-surface-container pt-space-xs font-label-telemetry text-label-telemetry text-on-surface-variant">
              <span>Relasi data</span>
              <span className="font-medium text-on-surface">{CATEGORY_KEYS.length} Kategori · {penyeberangan} Crossing</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-space-md rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg">
          <div className="flex flex-col justify-between gap-space-sm border-b border-surface-container-high/60 pb-space-xs md:flex-row md:items-center">
            <div className="flex items-center gap-space-xs">
              <Icon name="insights" className="text-[20px] text-secondary" />
              <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                Ringkasan Analisis Geoprosesing &amp; Rekomendasi
              </h2>
            </div>
            <div className="flex items-center gap-space-sm">
              <span className="inline-flex items-center gap-1 rounded bg-surface-container-low px-space-xs py-0.5 font-label-telemetry text-label-telemetry text-on-surface-variant">
                <span className="h-1.5 w-1.5 rounded-full bg-secondary" /> Leaflet GeoJSON
              </span>
              <Link
                to="/tentang"
                className="inline-flex items-center gap-1 rounded-lg border border-surface-container-high/60 bg-surface-container px-space-sm py-1 font-body-sm text-body-sm text-on-surface transition-colors hover:bg-surface-container-high"
              >
                <Icon name="tune" className="text-[14px]" />
                <span>Metodologi</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-space-md md:grid-cols-2">
            <div className="flex flex-col justify-between gap-space-sm rounded-lg border border-surface-container bg-surface-container-low/60 p-space-md">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Icon name="radio_button_checked" className="text-[18px] text-secondary" />
                  <span className="font-label-badge text-label-badge font-semibold uppercase tracking-wider text-on-surface">
                    Kategori Dominan
                  </span>
                </div>
                <span className="rounded bg-secondary-container px-space-xs py-0.5 font-label-telemetry text-label-telemetry font-bold text-on-secondary-container">
                  {dominantPercent}% dari total
                </span>
              </div>
              <p className="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
                Sebanyak <strong className="text-on-surface">{dominant.count} {dominantUnit} {dominant.label.toLowerCase()}</strong>{' '}
                mendominasi inventaris. Fokus berikutnya adalah melengkapi atribut kondisi fasilitas
                dan menghubungkannya dengan segmen pedestrian sekitar.
              </p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
                <div
                  className="h-full"
                  style={{
                    width: `${dominantPercent}%`,
                    backgroundColor: CATEGORY_META[dominant.key].color,
                  }}
                />
              </div>
            </div>

            <div className="flex flex-col justify-between gap-space-sm rounded-lg border border-surface-container bg-surface-container-low/60 p-space-md">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Icon name="photo_camera" className="text-[18px] text-on-tertiary-container" />
                  <span className="font-label-badge text-label-badge font-semibold uppercase tracking-wider text-on-surface">
                    Kelengkapan Foto Lapangan
                  </span>
                </div>
                <span className="rounded bg-error-container px-space-xs py-0.5 font-label-telemetry text-label-telemetry font-bold text-on-error-container">
                  {stats.total - stats.withPhoto} Titik Tanpa Foto
                </span>
              </div>
              <p className="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
                Sebanyak <strong className="text-on-surface">{stats.withPhoto} titik</strong> memiliki
                dokumentasi foto, baik dari hasil survei walkability maupun unggahan manual. Klik
                thumbnail pada tabel untuk membuka galeri foto.
              </p>
              <div className="flex items-center gap-space-md font-label-telemetry text-label-telemetry text-[11px]">
                <span className="font-semibold text-secondary">{photoPercent}% Terdokumentasi</span>
                <span className="text-on-surface-variant">•</span>
                <span className="text-on-surface-variant">Rentang: {formatDay(stats.earliestSurvey)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-surface-container-high/60 bg-surface-container-lowest">
          <div className="grid grid-cols-1 items-center gap-space-sm p-space-md md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setPage(1)
                }}
                placeholder="Cari nama fasilitas, kawasan, kategori, atau ID…"
                className="w-full rounded-lg bg-surface-container-low py-space-xs pl-10 pr-4 font-body-sm text-body-sm text-on-surface outline-none transition-all placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:ring-1 focus:ring-outline"
              />
            </div>
            <div className="md:col-span-3">
              <div className="relative">
                <select
                  value={categoryFilter}
                  onChange={(event) => {
                    setCategoryFilter(event.target.value as CategoryFilter)
                    setPage(1)
                  }}
                  className="w-full cursor-pointer appearance-none rounded-lg bg-surface-container-low py-space-xs pl-3 pr-8 font-body-sm text-body-sm text-on-surface outline-none hover:bg-surface-container"
                  aria-label="Filter kategori"
                >
                  <option value="all">Semua Kategori</option>
                  {CATEGORY_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {CATEGORY_META[key].label}
                    </option>
                  ))}
                </select>
                <Icon
                  name="unfold_more"
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <div className="relative">
                <select
                  value={photoFilter}
                  onChange={(event) => {
                    setPhotoFilter(event.target.value as PhotoFilter)
                    setPage(1)
                  }}
                  className="w-full cursor-pointer appearance-none rounded-lg bg-surface-container-low py-space-xs pl-3 pr-8 font-body-sm text-body-sm text-on-surface outline-none hover:bg-surface-container"
                  aria-label="Filter foto"
                >
                  <option value="all">Semua Foto</option>
                  <option value="with">Dengan Foto</option>
                  <option value="without">Tanpa Foto</option>
                </select>
                <Icon
                  name="filter_alt"
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant"
                />
              </div>
            </div>
            <div className="flex justify-end md:col-span-2">
              <button
                type="button"
                onClick={resetFilters}
                className="flex w-full items-center justify-center gap-1 rounded-lg bg-surface-container-low px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
              >
                <Icon name="restart_alt" className="text-[16px]" />
                <span>Reset Filter</span>
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-space-sm border-t border-surface-container px-space-md pb-space-md pt-space-sm md:grid-cols-3">
            <div className="relative">
              <select
                value={conditionFilter}
                onChange={(event) => {
                  setConditionFilter(event.target.value as ConditionFilter)
                  setPage(1)
                }}
                className="w-full cursor-pointer appearance-none rounded-lg bg-surface-container-low py-space-xs pl-3 pr-8 font-body-sm text-body-sm text-on-surface outline-none hover:bg-surface-container"
                aria-label="Filter kondisi"
              >
                <option value="all">Semua Kondisi</option>
                {CONDITION_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {CONDITION_META[key].label}
                  </option>
                ))}
              </select>
              <Icon
                name="unfold_more"
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant"
              />
            </div>
            <div className="relative">
              <select
                value={classFilter}
                onChange={(event) => {
                  setClassFilter(event.target.value as ClassFilter)
                  setPage(1)
                }}
                className="w-full cursor-pointer appearance-none rounded-lg bg-surface-container-low py-space-xs pl-3 pr-8 font-body-sm text-body-sm text-on-surface outline-none hover:bg-surface-container"
                aria-label="Filter kelas walkability"
              >
                <option value="all">Semua Kelas WI</option>
                {WI_CLASS_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {WI_CLASS_META[key].label}
                  </option>
                ))}
              </select>
              <Icon
                name="unfold_more"
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant"
              />
            </div>
            <div className="relative">
              <select
                value={kawasanFilter}
                onChange={(event) => {
                  setKawasanFilter(event.target.value as KawasanFilter)
                  setPage(1)
                }}
                className="w-full cursor-pointer appearance-none rounded-lg bg-surface-container-low py-space-xs pl-3 pr-8 font-body-sm text-body-sm text-on-surface outline-none hover:bg-surface-container"
                aria-label="Filter kawasan"
              >
                <option value="all">Semua Kawasan</option>
                {KAWASAN_KEYS.filter((key) => key !== 'LUAR').map((key) => (
                  <option key={key} value={key}>
                    {KAWASAN_META[key].short}
                  </option>
                ))}
                <option value="LUAR">Di luar kawasan</option>
              </select>
              <Icon
                name="unfold_more"
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant"
              />
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-surface-container-high/60 bg-surface-container-lowest shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-surface-container-low font-label-telemetry text-label-telemetry text-on-surface-variant">
                  <th className="px-space-md py-space-md">ID &amp; NAMA ENTITAS</th>
                  <th className="px-space-md py-space-md">KATEGORI · KAWASAN · WI</th>
                  <th className="px-space-md py-space-md">KOORDINAT &amp; SRID</th>
                  <th className="px-space-md py-space-md">DOKUMENTASI FOTO</th>
                  <th className="px-space-md py-space-md">WAKTU SURVEI</th>
                  <th className="px-space-md py-space-md text-right">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container/70 font-body-sm text-body-sm text-on-surface">
                {loading && (
                  <tr>
                    <td colSpan={6} className="px-space-md py-10 text-center text-on-surface-variant">
                      <Icon name="progress_activity" className="animate-spin text-[22px]" />
                      <span className="mt-2 block font-body-sm">Memuat data survei…</span>
                    </td>
                  </tr>
                )}
                {!loading && error && (
                  <tr>
                    <td colSpan={6} className="px-space-md py-10 text-center text-error">
                      {error}
                    </td>
                  </tr>
                )}
                {!loading && !error && pageFeatures.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-space-md py-10 text-center text-on-surface-variant">
                      <Icon name="search_off" className="text-[24px]" />
                      <span className="mt-2 block font-body-sm">Tidak ada data yang cocok dengan filter.</span>
                    </td>
                  </tr>
                )}
                {pageFeatures.map((feature) => {
                  const [lng, lat] = feature.geometry.coordinates
                  const meta = CATEGORY_META[feature.properties.category]
                  return (
                    <tr key={feature.properties.id} className="group transition-colors hover:bg-surface-container-low/60">
                      <td className="px-space-md py-space-sm">
                        <div className="flex flex-col">
                          <span className="flex items-center gap-1.5 font-headline-sm text-[13px] font-semibold text-on-surface transition-colors group-hover:text-secondary">
                            {feature.properties.id}
                            {feature.properties.isCustom && (
                              <span className="rounded bg-secondary-container px-1 py-0.5 font-label-telemetry text-[8px] font-semibold uppercase tracking-wide text-on-secondary-container">
                                Manual
                              </span>
                            )}
                          </span>
                          <span className="max-w-[16rem] truncate font-body-sm text-body-sm text-on-surface-variant" title={feature.properties.name}>
                            {feature.properties.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-space-md py-space-sm">
                        <div className="flex flex-col items-start gap-0.5">
                          <span
                            className="inline-flex items-center gap-1.5 rounded px-space-xs py-0.5 font-label-telemetry text-[10px]"
                            style={{ color: meta.color, backgroundColor: meta.tint }}
                          >
                            <Icon name={meta.icon} className="text-[13px]" filled />
                            {meta.label}
                          </span>
                          <span className="max-w-[13rem] truncate font-label-telemetry text-[10px] text-on-surface-variant">
                            {feature.properties.kawasan}
                          </span>
                          <span className="flex flex-wrap items-center gap-1 font-label-telemetry text-[10px] text-on-surface-variant">
                            <span>{CONDITION_META[feature.properties.kondisi].label}</span>
                            {feature.properties.kelasWi && (
                              <span
                                className="rounded px-1 font-semibold"
                                style={{
                                  color: WI_CLASS_META[feature.properties.kelasWi].color,
                                  backgroundColor: WI_CLASS_META[feature.properties.kelasWi].tint,
                                }}
                              >
                                WI {feature.properties.nilaiWi} · {feature.properties.kelasWi}
                              </span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="px-space-md py-space-sm font-label-spatial text-label-spatial text-on-surface-variant">
                        <div>{formatCoordinateDetail(lat, lng)}</div>
                        <div className="font-label-telemetry text-[10px] font-medium text-secondary">
                          SRID: 4326 {feature.properties.altitude ? `· ${feature.properties.altitude.toFixed(1)} m` : ''}
                        </div>
                      </td>
                      <td className="px-space-md py-space-sm">
                        {feature.properties.photo ? (
                          <button
                            type="button"
                            onClick={() => setLightboxFeature(feature)}
                            className="group/photo flex items-center gap-2"
                            title="Buka foto lapangan"
                          >
                            <img
                              src={assetUrl(feature.properties.thumb || feature.properties.photo)}
                              alt={feature.properties.name}
                              className="h-10 w-14 rounded border border-surface-container object-cover transition-transform group-hover/photo:scale-105"
                              loading="lazy"
                            />
                            <span className="flex flex-col font-label-telemetry text-[10px] text-secondary">
                              <span>Lihat foto</span>
                              {(feature.properties.photos?.length ?? 0) > 1 && (
                                <span className="text-on-surface-variant">
                                  {feature.properties.photos.length} foto
                                </span>
                              )}
                            </span>
                          </button>
                        ) : (
                          <span className="font-label-telemetry text-[10px] text-on-surface-variant">Tidak tersedia</span>
                        )}
                      </td>
                      <td className="px-space-md py-space-sm font-label-telemetry text-label-telemetry text-on-surface-variant">
                        <div>{formatDateTime(feature.properties.timestamp).replace(' WIB', '')}</div>
                        <div className="font-medium text-on-surface">WIB</div>
                      </td>
                      <td className="px-space-md py-space-sm text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/peta?focus=${feature.properties.id}`)}
                            className="rounded-lg p-1.5 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
                            title="Fokuskan di peta"
                            aria-label={`Fokuskan ${feature.properties.name} di peta`}
                          >
                            <Icon name="my_location" className="text-[18px]" />
                          </button>
                          <Link
                            to={`/edit/${feature.properties.id}`}
                            className="rounded-lg p-1.5 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
                            title="Edit data"
                            aria-label={`Edit ${feature.properties.name}`}
                          >
                            <Icon name="edit" className="text-[18px]" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(feature)}
                            disabled={deletingCode === feature.properties.id}
                            className="rounded-lg p-1.5 text-error transition-colors hover:bg-error-container disabled:opacity-50"
                            title="Hapus data"
                            aria-label={`Hapus ${feature.properties.name}`}
                          >
                            <Icon
                              name={deletingCode === feature.properties.id ? 'progress_activity' : 'delete'}
                              className={`text-[18px] ${deletingCode === feature.properties.id ? 'animate-spin' : ''}`}
                            />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col items-center justify-between gap-space-sm bg-surface-container-low p-space-md font-label-telemetry text-label-telemetry text-on-surface-variant sm:flex-row">
            <div className="flex flex-wrap items-center gap-space-xs text-center sm:text-left">
              <span>
                Menampilkan{' '}
                <strong className="font-semibold text-on-surface">
                  {filteredFeatures.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, filteredFeatures.length)}
                </strong>{' '}
                dari <strong className="font-semibold text-on-surface">{filteredFeatures.length}</strong> catatan
              </span>
              <span className="hidden sm:inline">•</span>
              <span className="hidden sm:inline">{stats.total} titik total</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage(1)}
                disabled={currentPage === 1}
                className="rounded bg-surface-container-lowest px-space-xs py-1 text-on-surface-variant transition-colors hover:text-on-surface disabled:opacity-40"
                aria-label="Halaman pertama"
              >
                <Icon name="first_page" className="text-[16px] leading-none" />
              </button>
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={currentPage === 1}
                className="rounded bg-surface-container-lowest px-space-xs py-1 text-on-surface-variant transition-colors hover:text-on-surface disabled:opacity-40"
                aria-label="Halaman sebelumnya"
              >
                <Icon name="chevron_left" className="text-[16px] leading-none" />
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1)
                .filter((pageNumber) => {
                  if (totalPages <= 5) return true
                  return Math.abs(pageNumber - currentPage) <= 1 || pageNumber === 1 || pageNumber === totalPages
                })
                .map((pageNumber, index, array) => {
                  const previous = array[index - 1]
                  return (
                    <span key={pageNumber} className="flex items-center gap-1">
                      {previous && pageNumber - previous > 1 && (
                        <span className="px-1 text-on-surface-variant">…</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setPage(pageNumber)}
                        className={`rounded px-space-sm py-1 font-medium transition-colors ${
                          currentPage === pageNumber
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                        }`}
                      >
                        {pageNumber}
                      </button>
                    </span>
                  )
                })}
              <button
                type="button"
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                disabled={currentPage === totalPages}
                className="rounded bg-surface-container-lowest px-space-xs py-1 text-on-surface-variant transition-colors hover:text-on-surface disabled:opacity-40"
                aria-label="Halaman berikutnya"
              >
                <Icon name="chevron_right" className="text-[16px] leading-none" />
              </button>
              <button
                type="button"
                onClick={() => setPage(totalPages)}
                disabled={currentPage === totalPages}
                className="rounded bg-surface-container-lowest px-space-xs py-1 text-on-surface-variant transition-colors hover:text-on-surface disabled:opacity-40"
                aria-label="Halaman terakhir"
              >
                <Icon name="last_page" className="text-[16px] leading-none" />
              </button>
            </div>
          </div>
        </div>

        {/* <div className="grid grid-cols-1 gap-space-md md:grid-cols-2">
          <div className="flex items-start gap-space-sm rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-md shadow-sm">
            <Icon name="verified_user" className="mt-0.5 text-[24px] text-secondary" />
            <div className="flex flex-col gap-space-xs">
              <h4 className="font-headline-sm text-headline-sm text-on-surface">Standar Audit Permen PUPR No. 02/2018</h4>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Kriteria kelayakan jalur pejalan kaki, lebar efektif minimum, pemenuhan ubin pemandu
                disabilitas (guiding blocks), ramp kursi roda, dan kelayakan ruang henti halte transit perkotaan.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-space-sm rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-md shadow-sm">
            <Icon name="construction" className="mt-0.5 text-[24px] text-on-surface" />
            <div className="flex flex-col gap-space-xs">
              <h4 className="font-headline-sm text-headline-sm text-on-surface">Ekspor Data untuk Penanganan Lanjutan</h4>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Unduh laporan titik survei dalam format GeoJSON atau CSV untuk integrasi QGIS, perintah
                kerja pemeliharaan, dan pemantauan perbaikan fasilitas secara berkala.
              </p>
            </div>
          </div>
        </div> */}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-md font-label-telemetry text-label-telemetry">
          <div className="flex flex-wrap items-center gap-space-sm">
            <Icon name="database" className="text-[20px] text-secondary" />
            <div className="flex flex-wrap items-center gap-space-xs text-on-surface">
              <span className="font-semibold">GeoJSON RFC 7946 / WGS 84</span>
              <span className="text-on-surface-variant">•</span>
              <span className="text-on-surface-variant">SRID 4326</span>
              <span className="text-on-surface-variant">•</span>
              <span className="font-medium text-secondary">{stats.photoCount} foto lokal</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-space-xs text-[11px] text-on-surface-variant">
            {distribution.map((item) => (
              <span key={item.key} className="rounded bg-surface-container px-space-xs py-0.5">
                {item.label.toLowerCase()} ({item.count})
              </span>
            ))}
          </div>
        </div>
      </div>

      <PhotoLightbox feature={lightboxFeature} onClose={() => setLightboxFeature(null)} />
    </div>
  )
}
