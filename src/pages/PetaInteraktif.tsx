import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Map as LeafletMap } from 'leaflet'
import { useSearchParams, Link } from 'react-router-dom'
import { MapLegend } from '../components/map/MapLegend'
import { MapView } from '../components/map/MapView'
import { PhotoLightbox } from '../components/map/PhotoLightbox'
import { SurveyInspector, type InspectorSelection } from '../components/map/SurveyInspector'
import { BASEMAPS, type BasemapKey } from '../components/map/basemaps'
import { Icon } from '../components/ui/Icon'
import { CategoryIcon } from '../components/ui/CategoryIcon'
import { useAuth } from '../data/auth'
import {
  CATEGORY_KEYS,
  CATEGORY_META,
  CONDITION_KEYS,
  CONDITION_META,
  KAWASAN_KEYS,
  KAWASAN_META,
  WI_CLASS_KEYS,
  WI_CLASS_META,
  combineBounds,
  assetUrl,
  getAreaBounds,
  getDataBounds,
  getFeatureLatLng,
  useSurveyData,
  type CategoryKey,
  type ConditionKey,
  type KawasanKey,
  type SurveyAreaFeature,
  type SurveyFeature,
  type SurveyLineFeature,
  type WalkabilityClass,
} from '../data/survey'

type Selection =
  | { kind: 'point'; id: string }
  | { kind: 'line'; id: string }
  | { kind: 'area'; id: string }

type LayerState = {
  points: boolean
  lines: boolean
  boundaries: boolean
  wi: boolean
}

const allCategoriesActive = () =>
  Object.fromEntries(CATEGORY_KEYS.map((key) => [key, true])) as Record<CategoryKey, boolean>

const defaultLayers: LayerState = { points: true, lines: true, boundaries: true, wi: true }

export function PetaInteraktif() {
  const { isAdmin } = useAuth()
  const { features, lines, areas, stats, loading, error } = useSurveyData()
  const [searchParams, setSearchParams] = useSearchParams()
  const focusId = searchParams.get('focus')

  const [manualSelection, setManualSelection] = useState<Selection | null>(null)
  const [dismissedFocusId, setDismissedFocusId] = useState<string | null>(null)
  const focusSelection = focusId && focusId !== dismissedFocusId ? { kind: 'point' as const, id: focusId } : null
  const selection = manualSelection ?? focusSelection
  const [query, setQuery] = useState('')
  const [activeCategories, setActiveCategories] = useState<Record<CategoryKey, boolean>>(allCategoriesActive)
  const [conditionFilter, setConditionFilter] = useState<'all' | ConditionKey>('all')
  const [classFilter, setClassFilter] = useState<'all' | WalkabilityClass>('all')
  const [kawasanFilter, setKawasanFilter] = useState<'all' | KawasanKey>('all')
  const [layers, setLayers] = useState<LayerState>(defaultLayers)
  const [basemap, setBasemap] = useState<BasemapKey>('light')
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 768,
  )
  const [legendOpen, setLegendOpen] = useState(false)
  const [map, setMap] = useState<LeafletMap | null>(null)
  const [lightboxFeature, setLightboxFeature] = useState<SurveyFeature | null>(null)

  const matchesKawasan = useCallback(
    (kawasanKode: string) => kawasanFilter === 'all' || (kawasanKode || 'LUAR') === kawasanFilter,
    [kawasanFilter],
  )

  const filteredFeatures = useMemo(() => {
    if (!layers.points) return []
    const normalized = query.trim().toLowerCase()
    return features.filter((feature) => {
      const properties = feature.properties
      if (!activeCategories[properties.category]) return false
      if (conditionFilter !== 'all' && properties.kondisi !== conditionFilter) return false
      if (classFilter !== 'all' && properties.kelasWi !== classFilter) return false
      if (!matchesKawasan(properties.kawasanKode)) return false
      if (!normalized) return true
      return (
        properties.name.toLowerCase().includes(normalized) ||
        properties.id.toLowerCase().includes(normalized) ||
        properties.categoryLabel.toLowerCase().includes(normalized) ||
        properties.kawasan.toLowerCase().includes(normalized)
      )
    })
  }, [features, activeCategories, conditionFilter, classFilter, matchesKawasan, query, layers.points])

  const visibleLines = useMemo(() => {
    if (!layers.lines) return []
    return lines.filter((line) => {
      if (classFilter !== 'all' && line.properties.kelasWi !== classFilter) return false
      if (!matchesKawasan(line.properties.kawasanKode)) return false
      return true
    })
  }, [lines, classFilter, matchesKawasan, layers.lines])

  const visibleAreas = useMemo(() => {
    if (!layers.boundaries && !layers.wi) return []
    return areas.filter((area) => {
      if (classFilter !== 'all' && area.properties.kelas !== classFilter) return false
      if (!matchesKawasan(area.properties.kode)) return false
      return true
    })
  }, [areas, classFilter, matchesKawasan, layers.boundaries, layers.wi])

  const selectedFeature = useMemo(
    () => (selection?.kind === 'point' ? features.find((feature) => feature.properties.id === selection.id) ?? null : null),
    [features, selection],
  )
  const selectedLine = useMemo(
    () => (selection?.kind === 'line' ? lines.find((line) => line.properties.id === selection.id) ?? null : null),
    [lines, selection],
  )
  const selectedArea = useMemo(
    () => (selection?.kind === 'area' ? areas.find((area) => area.properties.kode === selection.id) ?? null : null),
    [areas, selection],
  )
  const inspectorSelection: InspectorSelection | null = selectedFeature
    ? { kind: 'point', feature: selectedFeature }
    : selectedLine
      ? { kind: 'line', feature: selectedLine }
      : selectedArea
        ? { kind: 'area', feature: selectedArea }
        : null

  const handleMapReady = useCallback((instance: LeafletMap) => {
    setMap(instance)
  }, [])

  const handleSelectPoint = useCallback((feature: SurveyFeature) => {
    setManualSelection({ kind: 'point', id: feature.properties.id })
    setLegendOpen(false)
    if (window.innerWidth < 768) setSidebarOpen(false)
  }, [])

  const handleSelectLine = useCallback((line: SurveyLineFeature) => {
    setManualSelection({ kind: 'line', id: line.properties.id })
    setLegendOpen(false)
    if (window.innerWidth < 768) setSidebarOpen(false)
  }, [])

  const handleSelectArea = useCallback((area: SurveyAreaFeature) => {
    setManualSelection({ kind: 'area', id: area.properties.kode })
    setLegendOpen(false)
    if (window.innerWidth < 768) setSidebarOpen(false)
  }, [])

  const toggleCategory = (key: CategoryKey) => {
    setActiveCategories((current) => ({ ...current, [key]: !current[key] }))
  }

  const toggleLayer = (key: keyof LayerState) => {
    setLayers((current) => ({ ...current, [key]: !current[key] }))
  }

  const resetFilters = () => {
    setQuery('')
    setActiveCategories(allCategoriesActive())
    setConditionFilter('all')
    setClassFilter('all')
    setKawasanFilter('all')
    setLayers(defaultLayers)
    setManualSelection(null)
    setDismissedFocusId(focusId)
    if (focusId) setSearchParams({}, { replace: true })
    const bounds = getDataBounds(features, lines, areas)
    if (map && bounds) map.flyToBounds(bounds, { padding: [48, 48] })
  }

  const focusAll = () => {
    const bounds = getDataBounds(features, lines, areas)
    if (map && bounds) map.flyToBounds(bounds, { padding: [48, 48] })
  }

  const focusFeature = (feature: SurveyFeature) => {
    setManualSelection({ kind: 'point', id: feature.properties.id })
    setLegendOpen(false)
    map?.flyTo(getFeatureLatLng(feature), Math.max(map.getZoom(), 16), { duration: 0.9 })
    if (window.innerWidth < 768) setSidebarOpen(false)
  }

  const focusArea = (area: SurveyAreaFeature) => {
    setManualSelection({ kind: 'area', id: area.properties.kode })
    setLegendOpen(false)
    const bounds = getAreaBounds(area)
    if (map && bounds) map.flyToBounds(bounds, { padding: [48, 48], duration: 0.85 })
    if (window.innerWidth < 768) setSidebarOpen(false)
  }

  const closeInspector = () => {
    setManualSelection(null)
    setDismissedFocusId(focusId)
    if (focusId) setSearchParams({}, { replace: true })
  }

  useEffect(() => {
    if (!map || classFilter === 'all' && kawasanFilter === 'all') return
    let bounds = null
    for (const area of areas) {
      if (classFilter !== 'all' && area.properties.kelas !== classFilter) continue
      if (!matchesKawasan(area.properties.kode)) continue
      bounds = combineBounds(bounds, getAreaBounds(area))
    }
    if (bounds) map.flyToBounds(bounds, { padding: [48, 48], duration: 0.8 })
  }, [map, areas, classFilter, kawasanFilter, matchesKawasan])

  return (
    <div className="relative h-[calc(100vh-4rem)] w-full overflow-hidden bg-surface">
      <div className="relative flex h-full w-full">
        <aside
          className={`absolute left-4 top-20 z-[700] flex max-h-[calc(100vh-6.5rem)] w-80 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-surface-container bg-surface-container-lowest/95 shadow-xl backdrop-blur-xl transition-all duration-300 ${
            sidebarOpen ? '' : 'hidden'
          }`}
          id="sidebar-panel"
        >
          <div className="flex items-center justify-between border-b border-surface-container bg-surface-container-low/40 px-4 py-3">
            <div className="flex items-center gap-2">
              <Icon name="tune" className="text-[20px] text-secondary" />
              <div>
                <h2 className="font-headline-sm text-[13px] font-semibold leading-tight text-on-surface">
                  Filter &amp; Layer Peta
                </h2>
                <span className="block font-label-telemetry text-[10px] text-on-surface-variant">
                  Walkability &amp; Keselamatan Pejalan Kaki
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={resetFilters}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
                title="Reset filter"
                aria-label="Reset filter"
              >
                <Icon name="restart_alt" className="text-[16px]" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
                title="Ciutkan panel"
                aria-label="Ciutkan panel filter"
              >
                <Icon name="expand_less" className="text-[18px]" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            <div className="space-y-1.5">
              <label
                className="font-label-badge text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant"
                htmlFor="map-search"
              >
                Cari Titik / Kawasan
              </label>
              <div className="relative">
                <Icon
                  name="search"
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[16px] text-on-surface-variant"
                />
                <input
                  id="map-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Nama fasilitas, ID, atau kawasan…"
                  className="h-9 w-full rounded-lg border border-surface-container bg-surface-container-low pl-8 pr-2.5 font-body-sm text-[12px] text-on-surface outline-none transition-colors placeholder:text-on-surface-variant focus:border-outline focus:bg-surface-container-lowest"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="font-label-badge text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Layer Peta
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { key: 'points' as const, label: 'Titik', icon: 'location_on', count: stats.total },
                  { key: 'lines' as const, label: 'Jalur', icon: 'route', count: stats.lineCount },
                  { key: 'boundaries' as const, label: 'Batas', icon: 'crop_free', count: stats.areaCount },
                  { key: 'wi' as const, label: 'Indeks WI', icon: 'layers', count: stats.areaCount },
                ].map((layer) => (
                  <button
                    key={layer.key}
                    type="button"
                    aria-pressed={layers[layer.key]}
                    onClick={() => toggleLayer(layer.key)}
                    className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left font-body-sm text-[11px] transition-colors ${
                      layers[layer.key]
                        ? 'border-secondary/40 bg-secondary-container/30 text-on-surface'
                        : 'border-surface-container-high bg-surface-container-low text-on-surface-variant'
                    }`}
                  >
                    <Icon name={layer.icon} className="text-[15px] text-secondary" />
                    <span className="min-w-0 flex-1 truncate">{layer.label}</span>
                    <span className="font-label-telemetry text-[9px] text-on-surface-variant">{layer.count}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-label-badge text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  Kategori Titik
                </span>
                <span className="font-label-telemetry text-[10px] text-secondary">
                  {filteredFeatures.length} / {stats.total}
                </span>
              </div>
              <div className="space-y-1">
                {CATEGORY_KEYS.map((key) => {
                  const meta = CATEGORY_META[key]
                  return (
                    <label
                      key={key}
                      className="group flex cursor-pointer select-none items-center gap-2 rounded-lg border border-transparent px-1.5 py-1.5 transition-colors hover:border-surface-container hover:bg-surface-container-low"
                    >
                      <input
                        type="checkbox"
                        checked={activeCategories[key]}
                        onChange={() => toggleCategory(key)}
                        className="h-3.5 w-3.5 cursor-pointer rounded border-outline-variant accent-secondary"
                      />
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: meta.color }}
                      >
                        <CategoryIcon category={key} className="text-[12px]" filled />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-body-sm text-[12px] text-on-surface">
                        {meta.label}
                      </span>
                      <span className="rounded bg-surface-container px-1.5 py-0.5 font-label-telemetry text-[9px] text-on-surface-variant">
                        {stats.counts[key]}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 border-t border-surface-container-high/60 pt-3">
              <label className="flex flex-col gap-1">
                <span className="font-label-telemetry text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  Kondisi Fasilitas
                </span>
                <select
                  value={conditionFilter}
                  onChange={(event) => setConditionFilter(event.target.value as 'all' | ConditionKey)}
                  className="h-8 w-full rounded-lg border border-surface-container bg-surface-container-low px-2 font-body-sm text-[11px] text-on-surface outline-none"
                >
                  <option value="all">Semua kondisi</option>
                  {CONDITION_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {CONDITION_META[key].label} ({stats.conditionCounts[key]})
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="font-label-telemetry text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                    Kelas WI
                  </span>
                  <select
                    value={classFilter}
                    onChange={(event) => setClassFilter(event.target.value as 'all' | WalkabilityClass)}
                    className="h-8 w-full rounded-lg border border-surface-container bg-surface-container-low px-2 font-body-sm text-[11px] text-on-surface outline-none"
                  >
                    <option value="all">Semua</option>
                    {WI_CLASS_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {key} ({stats.classCounts[key]})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label-telemetry text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                    Kawasan
                  </span>
                  <select
                    value={kawasanFilter}
                    onChange={(event) => setKawasanFilter(event.target.value as 'all' | KawasanKey)}
                    className="h-8 w-full rounded-lg border border-surface-container bg-surface-container-low px-2 font-body-sm text-[11px] text-on-surface outline-none"
                    title="Jembatan di batas K1/K5 tercatat di K1 sehingga K5 menampilkan 1 titik"
                  >
                    <option value="all">Semua</option>
                    {KAWASAN_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {KAWASAN_META[key].short} ({stats.kawasanCounts[key] ?? 0})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {kawasanFilter === 'K5' && (
                <p className="rounded bg-surface-container-low px-2 py-1 font-body-sm text-[10px] leading-snug text-on-surface-variant">
                  Catatan: Jembatan di batas K1/K5 tercatat di titik K1, namun ikut dihitung dalam 2 fasilitas kawasan K5.
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={focusAll}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-surface-container px-2 py-1.5 font-body-sm text-[11px] text-on-surface transition-colors hover:bg-surface-container-high"
              >
                <Icon name="zoom_out_map" className="text-[14px]" />
                Fokus Semua
              </button>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-surface-container px-2 py-1.5 font-body-sm text-[11px] text-on-surface transition-colors hover:bg-surface-container-high"
              >
                <Icon name="filter_alt_off" className="text-[14px]" />
                Reset
              </button>
            </div>

            {classFilter !== 'all' && (
              <div className="space-y-1.5 border-t border-surface-container-high/60 pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label-badge text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                    Kawasan Kelas {classFilter} ({visibleAreas.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setClassFilter('all')}
                    className="inline-flex items-center gap-0.5 rounded bg-surface-container px-1.5 py-0.5 font-label-telemetry text-[9px] font-medium text-secondary transition-colors hover:bg-surface-container-high"
                  >
                    <Icon name="close" className="text-[11px]" />
                    Hapus filter
                  </button>
                </div>
                <div className="space-y-1">
                  {visibleAreas.length === 0 ? (
                    <p className="rounded-lg bg-surface-container-low px-2 py-2.5 text-center font-body-sm text-[11px] text-on-surface-variant">
                      Tidak ada kawasan pada kelas WI ini.
                    </p>
                  ) : (
                    visibleAreas.map((area) => {
                      const wiMeta = WI_CLASS_META[area.properties.kelas]
                      const pointCount = features.filter(
                        (point) => point.properties.kawasanKode === area.properties.kode,
                      ).length
                      return (
                        <button
                          key={area.properties.kode}
                          type="button"
                          onClick={() => focusArea(area)}
                          className={`flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-colors hover:bg-surface-container-low ${
                            selection?.kind === 'area' && selection.id === area.properties.kode
                              ? 'border-secondary/40 bg-surface-container'
                              : 'border-surface-container bg-surface-container-lowest'
                          }`}
                        >
                          <span
                            className="flex h-6 w-8 shrink-0 items-center justify-center rounded font-label-telemetry text-[10px] font-bold"
                            style={{ color: wiMeta.color, backgroundColor: wiMeta.tint }}
                          >
                            {area.properties.kode}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-body-sm text-[11px] font-semibold text-on-surface">
                              {area.properties.name}
                            </span>
                            <span className="block font-label-telemetry text-[9px] text-on-surface-variant">
                              WI {area.properties.nilaiWi} · {pointCount} titik · {area.properties.jumlahFas} fasilitas
                            </span>
                          </span>
                          <Icon name="arrow_forward" className="text-[14px] text-on-surface-variant" />
                        </button>
                      )
                    })
                  )}
                </div>
              </div>
            )}

            <div className="space-y-1.5 border-t border-surface-container-high/60 pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label-badge text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  Hasil Filter Titik ({filteredFeatures.length})
                </span>
                {(query || conditionFilter !== 'all' || classFilter !== 'all' || kawasanFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-0.5 font-label-telemetry text-[9px] font-medium text-secondary hover:underline"
                  >
                    Hapus filter
                  </button>
                )}
              </div>
              <div className="max-h-56 space-y-1 overflow-y-auto pr-0.5">
                {filteredFeatures.length === 0 && (
                  <p className="rounded-lg bg-surface-container-low px-2 py-3 text-center font-body-sm text-[11px] text-on-surface-variant">
                    Tidak ada titik yang cocok.
                  </p>
                )}
                {filteredFeatures.map((feature) => {
                  const meta = CATEGORY_META[feature.properties.category]
                  return (
                    <button
                      key={feature.properties.id}
                      type="button"
                      onClick={() => focusFeature(feature)}
                      className={`flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-surface-container-low ${
                        selection?.kind === 'point' && feature.properties.id === selection.id ? 'bg-surface-container' : ''
                      }`}
                    >
                      <img
                        src={assetUrl(feature.properties.thumb || feature.properties.photo)}
                        alt=""
                        className="h-8 w-10 shrink-0 rounded object-cover"
                        loading="lazy"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body-sm text-[11px] font-medium text-on-surface">
                          {feature.properties.name}
                        </span>
                        <span className="flex items-center gap-1 font-label-telemetry text-[9px] text-on-surface-variant">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                          {feature.properties.id} · {meta.short}
                          {feature.properties.kelasWi ? ` · ${feature.properties.kelasWi}` : ''}
                        </span>
                      </span>
                      <Icon name="my_location" className="text-[15px] text-on-surface-variant" />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </aside>

        <div className={`relative min-h-0 flex-1 ${sidebarOpen ? 'gs-map-sidebar-open' : ''}`}>
          {loading && (
            <div className="absolute inset-0 z-[600] flex items-center justify-center bg-surface/70 backdrop-blur-sm">
              <div className="flex items-center gap-2 rounded-xl border border-surface-container bg-surface-container-lowest px-4 py-3 shadow-lg">
                <Icon name="progress_activity" className="animate-spin text-[20px] text-secondary" />
                <span className="font-body-sm text-[12px] text-on-surface-variant">Memuat data walkability…</span>
              </div>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 z-[600] flex items-center justify-center bg-surface/80 p-4 backdrop-blur-sm">
              <div className="max-w-sm rounded-xl border border-error-container bg-surface-container-lowest p-4 text-center shadow-lg">
                <Icon name="error" className="text-[26px] text-error" />
                <p className="mt-2 font-headline-sm text-[14px] text-on-surface">Data gagal dimuat</p>
                <p className="mt-1 font-body-sm text-[12px] text-on-surface-variant">{error}</p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-3 rounded bg-primary px-3 py-1.5 font-body-sm text-[12px] text-on-primary"
                >
                  Muat Ulang
                </button>
              </div>
            </div>
          )}

          {!loading && !error && (
            <MapView
              features={filteredFeatures}
              lines={visibleLines}
              areas={visibleAreas}
              basemap={basemap}
              selectedId={selection?.kind === 'point' ? selection.id : null}
              selectedLineId={selection?.kind === 'line' ? selection.id : null}
              selectedAreaKode={selection?.kind === 'area' ? selection.id : null}
              focusId={focusId}
              showWi={layers.wi}
              showBoundaries={layers.boundaries}
              onSelectPoint={handleSelectPoint}
              onSelectLine={handleSelectLine}
              onSelectArea={handleSelectArea}
              onMapReady={handleMapReady}
            />
          )}

          <div className="pointer-events-none absolute left-3 right-3 top-3 z-[600] flex flex-wrap items-start justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-surface-container bg-surface-container-lowest/90 p-1 shadow-sm backdrop-blur-md">
              <button
                type="button"
                onClick={() => setSidebarOpen((open) => !open)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-on-surface transition-colors hover:bg-surface-container"
                title={sidebarOpen ? 'Sembunyikan filter' : 'Tampilkan filter'}
                aria-label="Buka panel filter"
              >
                <Icon name={sidebarOpen ? 'left_panel_close' : 'left_panel_open'} className="text-[17px]" />
              </button>
              <span className="h-5 w-px bg-surface-container-high" />
              <div className="flex items-center gap-1.5 px-1.5">
                <Icon name="map" className="text-[16px] text-secondary" />
                <span className="hidden font-label-badge text-[10px] font-medium text-on-surface-variant sm:inline">
                  PETA:
                </span>
                <select
                  value={basemap}
                  onChange={(event) => setBasemap(event.target.value as BasemapKey)}
                  className="cursor-pointer bg-transparent pr-1 font-body-sm text-[11px] font-medium text-on-surface outline-none"
                  aria-label="Pilih basemap"
                >
                  {Object.entries(BASEMAPS).map(([key, definition]) => (
                    <option key={key} value={key}>
                      {definition.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
              <div className="hidden items-center gap-3 rounded-xl border border-surface-container bg-surface-container-lowest/90 px-3 py-1.5 font-label-telemetry text-[10px] text-on-surface shadow-sm backdrop-blur-md md:flex">
                <span className="flex items-center gap-1.5 text-secondary">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-secondary" />
                  <span>Leaflet Spatial Engine</span>
                </span>
                <span className="text-outline-variant">|</span>
                <span id="map-cursor-label" className="text-on-surface-variant">
                  Arahkan kursor ke peta (WGS 84)
                </span>
              </div>
              <div className="flex items-center gap-1 rounded-xl border border-surface-container bg-surface-container-lowest/90 p-1 shadow-sm backdrop-blur-md">
                {isAdmin && (
                  <>
                    <Link
                      to="/tambah"
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-primary px-2 font-body-sm text-[11px] font-semibold text-on-primary transition-colors hover:bg-primary-container"
                      title="Tambah data survei"
                      aria-label="Tambah data survei"
                    >
                      <Icon name="add_location_alt" className="text-[16px]" />
                      <span className="hidden sm:inline">Tambah</span>
                    </Link>
                    <span className="h-5 w-px bg-surface-container-high" />
                  </>
                )}
                <button
                  type="button"
                  onClick={() => map?.zoomIn()}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-on-surface transition-colors hover:bg-surface-container"
                  title="Perbesar"
                  aria-label="Perbesar peta"
                >
                  <Icon name="add" className="text-[17px]" />
                </button>
                <button
                  type="button"
                  onClick={() => map?.zoomOut()}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-on-surface transition-colors hover:bg-surface-container"
                  title="Perkecil"
                  aria-label="Perkecil peta"
                >
                  <Icon name="remove" className="text-[17px]" />
                </button>
                <button
                  type="button"
                  onClick={focusAll}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-on-surface transition-colors hover:bg-surface-container"
                  title="Fokus semua data"
                  aria-label="Fokus semua data"
                >
                  <Icon name="fit_screen" className="text-[16px]" />
                </button>
              </div>
            </div>
          </div>

          {inspectorSelection && (
            <div className="absolute right-3 top-20 z-[650] sm:right-4">
              <SurveyInspector
                selection={inspectorSelection}
                allFeatures={features}
                allLines={lines}
                allAreas={areas}
                onSelectPoint={focusFeature}
                onSelectArea={focusArea}
                onClose={closeInspector}
                onOpenPhoto={selectedFeature ? () => setLightboxFeature(selectedFeature) : undefined}
              />
            </div>
          )}

          <div className="pointer-events-none absolute bottom-6 right-4 z-[660]">
            <MapLegend
              stats={stats}
              open={legendOpen}
              onToggle={() =>
                setLegendOpen((open) => {
                  const next = !open
                  if (next) closeInspector()
                  return next
                })
              }
              onClose={() => setLegendOpen(false)}
            />
          </div>

          <div
            className={`pointer-events-none absolute bottom-4 z-[600] -translate-x-1/2 transition-all duration-300 ${
              sidebarOpen ? 'left-1/2 md:left-[calc(50%+8rem)]' : 'left-1/2'
            }`}
          >
            <div className="pointer-events-auto flex items-center gap-2 whitespace-nowrap rounded-full border border-surface-container bg-surface-container-lowest/90 px-3 py-1.5 font-label-telemetry text-[10px] text-on-surface-variant shadow-sm backdrop-blur-md">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
                {filteredFeatures.length} titik
              </span>
              <span className="hidden text-outline-variant sm:inline">·</span>
              <span className="hidden sm:inline">{visibleLines.length} segmen</span>
              <span className="hidden text-outline-variant sm:inline">·</span>
              <span className="hidden sm:inline">{visibleAreas.length} kawasan WI</span>
              <span className="hidden text-outline-variant sm:inline">·</span>
              <span className="hidden sm:inline">{stats.photoCount} foto</span>
            </div>
          </div>
        </div>
      </div>

      <PhotoLightbox feature={lightboxFeature} onClose={() => setLightboxFeature(null)} />
    </div>
  )
}
