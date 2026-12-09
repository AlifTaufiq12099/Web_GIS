import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchSites } from './api'

export type CategoryKey = 'halte' | 'trotoar' | 'zebra' | 'jembatan' | 'lainnya'
export type ConditionKey = 'Layak' | 'Cukup' | 'Tidak Layak' | 'Belum dinilai'
export type WalkabilityClass = 'Tinggi' | 'Sedang' | 'Rendah'
export type KawasanKey = 'K1' | 'K2' | 'K3' | 'K4' | 'K5' | 'LUAR'

export interface CategoryMeta {
  label: string
  short: string
  color: string
  tint: string
  border: string
  icon: string
  image?: string
  description: string
}

export const CATEGORY_META: Record<CategoryKey, CategoryMeta> = {
  halte: {
    label: 'Halte Transit',
    short: 'Halte',
    color: '#2563eb',
    tint: '#eff6ff',
    border: '#bfdbfe',
    icon: 'directions_bus',
    description: 'Titik shelter halte bus dan angkutan feeder.',
  },
  trotoar: {
    label: 'Trotoar',
    short: 'Trotoar',
    color: '#0d9488',
    tint: '#f0fdfa',
    border: '#99f6e4',
    icon: 'footprint',
    description: 'Segmen trotoar yang masuk dalam inventaris survei lapangan.',
  },
  zebra: {
    label: 'Zebra Cross',
    short: 'Zebra',
    color: '#d97706',
    tint: '#fffbeb',
    border: '#fde68a',
    icon: 'traffic',
    image: '/icons/pedestrian-crossing.webp',
    description: 'Penyeberangan sebidang dengan marka zebra cross.',
  },
  jembatan: {
    label: 'Jembatan Penyeberangan',
    short: 'Jembatan',
    color: '#7c3aed',
    tint: '#f5f3ff',
    border: '#ddd6fe',
    icon: 'accessibility_new',
    description: 'Jembatan penyeberangan orang dan akses penghubung antarsegmen.',
  },
  lainnya: {
    label: 'Lainnya',
    short: 'Lainnya',
    color: '#64748b',
    tint: '#f8fafc',
    border: '#cbd5e1',
    icon: 'category',
    description: 'Fasilitas atau temuan lapangan lain yang tidak masuk kategori utama.',
  },
}

export const CATEGORY_KEYS = Object.keys(CATEGORY_META) as CategoryKey[]

export interface ConditionMeta {
  label: string
  short: string
  color: string
  tint: string
  border: string
}

export const CONDITION_META: Record<ConditionKey, ConditionMeta> = {
  Layak: {
    label: 'Layak',
    short: 'Layak',
    color: '#15803d',
    tint: '#f0fdf4',
    border: '#bbf7d0',
  },
  Cukup: {
    label: 'Cukup',
    short: 'Cukup',
    color: '#b45309',
    tint: '#fffbeb',
    border: '#fde68a',
  },
  'Tidak Layak': {
    label: 'Tidak Layak',
    short: 'Tidak',
    color: '#b91c1c',
    tint: '#fef2f2',
    border: '#fecaca',
  },
  'Belum dinilai': {
    label: 'Belum dinilai',
    short: 'Belum',
    color: '#64748b',
    tint: '#f8fafc',
    border: '#cbd5e1',
  },
}

export const CONDITION_KEYS = Object.keys(CONDITION_META) as ConditionKey[]

export interface WalkabilityClassMeta {
  label: string
  color: string
  tint: string
  border: string
  description: string
}

export const WI_CLASS_META: Record<WalkabilityClass, WalkabilityClassMeta> = {
  Tinggi: {
    label: 'Tinggi',
    color: '#16a34a',
    tint: '#f0fdf4',
    border: '#bbf7d0',
    description: 'Walkability Index tinggi; kondisi jalur dan keselamatan pejalan kaki baik.',
  },
  Sedang: {
    label: 'Sedang',
    color: '#f59e0b',
    tint: '#fffbeb',
    border: '#fde68a',
    description: 'Walkability Index sedang; masih ada hambatan yang perlu diperbaiki.',
  },
  Rendah: {
    label: 'Rendah',
    color: '#dc2626',
    tint: '#fef2f2',
    border: '#fecaca',
    description: 'Walkability Index rendah; prioritas utama perbaikan fasilitas pejalan kaki.',
  },
}

export const WI_CLASS_KEYS = Object.keys(WI_CLASS_META) as WalkabilityClass[]

export const KAWASAN_META: Record<KawasanKey, { label: string; short: string }> = {
  K1: { label: 'Sudirman - Mal Pekanbaru', short: 'K1 Sudirman' },
  K2: { label: 'Masjid Agung An-Nur', short: 'K2 An-Nur' },
  K3: { label: 'Diponegoro', short: 'K3 Diponegoro' },
  K4: { label: 'Gobah', short: 'K4 Gobah' },
  K5: { label: 'Ramayana - Sukaramai', short: 'K5 Ramayana' },
  LUAR: { label: 'Luar kawasan', short: 'Luar kawasan' },
}

export const KAWASAN_KEYS = Object.keys(KAWASAN_META) as KawasanKey[]

export interface SurveyPhoto {
  photo: string
  thumb: string
  sourcePhoto?: string
}

export interface SurveyScore {
  k1: number
  k2: number
  k3: number
  k4: number
}

export interface SurveyProperties {
  id: string
  name: string
  category: CategoryKey
  categoryLabel: string
  kode: string
  kawasanKode: string
  kawasan: string
  kondisi: ConditionKey
  nilaiWi: number
  kelasWi: WalkabilityClass | ''
  skor: SurveyScore
  total: number
  photos: SurveyPhoto[]
  photo: string
  thumb: string
  sourcePhoto: string
  timestamp: string
  altitude: number
  description?: string
  dataset?: string
  isCustom?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface SurveyFeature {
  type: 'Feature'
  id: string
  geometry: {
    type: 'Point'
    coordinates: [number, number, number?]
  }
  properties: SurveyProperties
}

export interface LineProperties {
  id: string
  name: string
  kode: string
  kawasanKode: string
  kawasan: string
  kondisi: ConditionKey
  nilaiWi: number
  kelasWi: WalkabilityClass | ''
  panjangM: number
  lengthMeters: number
  skor: SurveyScore
  total: number
  description?: string
  photos: SurveyPhoto[]
  photo: string
  thumb: string
  sourcePhoto: string
  timestamp?: string
}

export interface SurveyLineFeature {
  type: 'Feature'
  id: string
  geometry: {
    type: 'LineString'
    coordinates: [number, number, number?][]
  }
  properties: LineProperties
}

export interface AreaProperties {
  id: string
  kode: string
  name: string
  kawasan: string
  nilaiWi: number
  kelas: WalkabilityClass
  luasM2: number
  shapeLength: number
  shapeArea: number
  jumlahFas: number
  jmlLayak: number
  jmlCukup: number
  jmlTidak: number
  pjgLayak: number
  pjgCukup: number
  pjgTidak: number
  params: number[]
  center: [number, number]
}

export interface SurveyAreaFeature {
  type: 'Feature'
  id: string
  geometry: {
    type: 'Polygon'
    coordinates: [number, number][][]
  }
  properties: AreaProperties
}

export interface SurveyData {
  type: 'FeatureCollection'
  name: string
  generatedAt: string
  features: SurveyFeature[]
}

export interface LineData {
  type: 'FeatureCollection'
  name: string
  generatedAt: string
  features: SurveyLineFeature[]
}

export interface AreaData {
  type: 'FeatureCollection'
  name: string
  generatedAt: string
  features: SurveyAreaFeature[]
}

export interface SurveyStats {
  total: number
  withPhoto: number
  photoCount: number
  counts: Record<CategoryKey, number>
  conditionCounts: Record<ConditionKey, number>
  classCounts: Record<WalkabilityClass, number>
  areaClassCounts: Record<WalkabilityClass, number>
  kawasanCounts: Record<string, number>
  lineCount: number
  lineLength: number
  areaCount: number
  areaTotal: number
  latestSurvey: string
  earliestSurvey: string
}

export const assetUrl = (path: string) => {
  if (!path) return ''
  if (/^(https?:)?\/\//.test(path) || path.startsWith('/')) return path
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}

let surveyPromise: Promise<SurveyData> | null = null
let linesPromise: Promise<SurveyLineFeature[]> | null = null
let areasPromise: Promise<SurveyAreaFeature[]> | null = null

async function loadStaticPoints(): Promise<SurveyData> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/walkability-points.geojson`)
  if (!response.ok) throw new Error(`Gagal memuat data survei (${response.status})`)
  return response.json() as Promise<SurveyData>
}

export function loadLines(): Promise<SurveyLineFeature[]> {
  if (!linesPromise) {
    linesPromise = fetch(`${import.meta.env.BASE_URL}data/walkability-lines.geojson`)
      .then((response) => {
        if (!response.ok) throw new Error(`Gagal memuat data jalur (${response.status})`)
        return response.json() as Promise<LineData>
      })
      .then((data) => data.features)
      .catch((error) => {
        linesPromise = null
        throw error
      })
  }
  return linesPromise
}

export function loadAreas(): Promise<SurveyAreaFeature[]> {
  if (!areasPromise) {
    areasPromise = fetch(`${import.meta.env.BASE_URL}data/walkability-areas.geojson`)
      .then((response) => {
        if (!response.ok) throw new Error(`Gagal memuat data kawasan (${response.status})`)
        return response.json() as Promise<AreaData>
      })
      .then((data) => data.features)
      .catch((error) => {
        areasPromise = null
        throw error
      })
  }
  return areasPromise
}

export function invalidateSurvey() {
  surveyPromise = null
}

export function loadSurvey(): Promise<SurveyData> {
  if (!surveyPromise) {
    surveyPromise = fetchSites().catch(() => loadStaticPoints())
  }
  return surveyPromise
}

export function useSurveyData() {
  const [data, setData] = useState<SurveyData | null>(null)
  const [lines, setLines] = useState<SurveyLineFeature[]>([])
  const [areas, setAreas] = useState<SurveyAreaFeature[]>([])
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let active = true
    setError(null)
    Promise.all([loadSurvey(), loadLines(), loadAreas()])
      .then(([points, nextLines, nextAreas]) => {
        if (!active) return
        setData(points)
        setLines(nextLines)
        setAreas(nextAreas)
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Gagal memuat data survei')
      })
    return () => {
      active = false
    }
  }, [version])

  const refresh = useCallback(() => {
    invalidateSurvey()
    setVersion((current) => current + 1)
  }, [])

  const stats = useMemo<SurveyStats>(() => {
    const features = data?.features ?? []
    const counts = Object.fromEntries(CATEGORY_KEYS.map((key) => [key, 0])) as Record<CategoryKey, number>
    const conditionCounts = Object.fromEntries(CONDITION_KEYS.map((key) => [key, 0])) as Record<ConditionKey, number>
    const classCounts = Object.fromEntries(WI_CLASS_KEYS.map((key) => [key, 0])) as Record<WalkabilityClass, number>
    const areaClassCounts = Object.fromEntries(WI_CLASS_KEYS.map((key) => [key, 0])) as Record<WalkabilityClass, number>
    const kawasanCounts: Record<string, number> = {}
    const timestamps: number[] = []
    const photoSet = new Set<string>()

    for (const area of areas) {
      if (area.properties.kelas) areaClassCounts[area.properties.kelas] += 1
    }

    for (const feature of features) {
      const properties = feature.properties
      counts[properties.category] = (counts[properties.category] ?? 0) + 1
      conditionCounts[properties.kondisi] = (conditionCounts[properties.kondisi] ?? 0) + 1
      if (properties.kelasWi) classCounts[properties.kelasWi] += 1
      const kawasan = properties.kawasanKode || 'LUAR'
      kawasanCounts[kawasan] = (kawasanCounts[kawasan] ?? 0) + 1
      for (const photo of properties.photos ?? []) if (photo.photo) photoSet.add(photo.photo)
      const time = Date.parse(properties.timestamp)
      if (Number.isFinite(time)) timestamps.push(time)
    }

    return {
      total: features.length,
      withPhoto: features.filter((feature) => (feature.properties.photos ?? []).length > 0).length,
      photoCount: photoSet.size,
      counts,
      conditionCounts,
      classCounts,
      areaClassCounts,
      kawasanCounts,
      lineCount: lines.length,
      lineLength: lines.reduce((total, line) => total + (line.properties.panjangM || 0), 0),
      areaCount: areas.length,
      areaTotal: areas.reduce((total, area) => total + (area.properties.luasM2 || 0), 0),
      earliestSurvey: timestamps.length ? new Date(Math.min(...timestamps)).toISOString() : '',
      latestSurvey: timestamps.length ? new Date(Math.max(...timestamps)).toISOString() : '',
    }
  }, [data, lines, areas])

  return {
    data,
    features: data?.features ?? [],
    lines,
    areas,
    stats,
    loading: !data && !error,
    error,
    refresh,
  }
}

export function getFeatureLatLng(feature: SurveyFeature): [number, number] {
  const [lng, lat] = feature.geometry.coordinates
  return [lat, lng]
}

export function getLineLatLngs(line: SurveyLineFeature): [number, number][] {
  return (line.geometry.coordinates ?? []).map(([lng, lat]) => [lat, lng])
}

export function getAreaLatLngs(area: SurveyAreaFeature): [number, number][][] {
  return (area.geometry.coordinates ?? []).map((ring) => ring.map(([lng, lat]) => [lat, lng]))
}

export function getAreaCenter(area: SurveyAreaFeature): [number, number] {
  const [lng, lat] = area.properties.center ?? [0, 0]
  return [lat, lng]
}

export function getBounds(features: SurveyFeature[]): [[number, number], [number, number]] | null {
  if (!features.length) return null
  const latitudes = features.map((feature) => feature.geometry.coordinates[1])
  const longitudes = features.map((feature) => feature.geometry.coordinates[0])
  return [
    [Math.min(...latitudes), Math.min(...longitudes)],
    [Math.max(...latitudes), Math.max(...longitudes)],
  ]
}

export function getLineBounds(line: SurveyLineFeature): [[number, number], [number, number]] | null {
  if (!line.geometry.coordinates.length) return null
  const latitudes = line.geometry.coordinates.map(([, lat]) => lat)
  const longitudes = line.geometry.coordinates.map(([lng]) => lng)
  return [
    [Math.min(...latitudes), Math.min(...longitudes)],
    [Math.max(...latitudes), Math.max(...longitudes)],
  ]
}

export function getAreaBounds(area: SurveyAreaFeature): [[number, number], [number, number]] | null {
  const ring = area.geometry.coordinates[0]
  if (!ring?.length) return null
  const latitudes = ring.map(([, lat]) => lat)
  const longitudes = ring.map(([lng]) => lng)
  return [
    [Math.min(...latitudes), Math.min(...longitudes)],
    [Math.max(...latitudes), Math.max(...longitudes)],
  ]
}

export function combineBounds(
  first: [[number, number], [number, number]] | null,
  second: [[number, number], [number, number]] | null,
): [[number, number], [number, number]] | null {
  if (!first) return second
  if (!second) return first
  return [
    [Math.min(first[0][0], second[0][0]), Math.min(first[0][1], second[0][1])],
    [Math.max(first[1][0], second[1][0]), Math.max(first[1][1], second[1][1])],
  ]
}

export function getDataBounds(
  features: SurveyFeature[],
  lines: SurveyLineFeature[],
  areas: SurveyAreaFeature[],
): [[number, number], [number, number]] | null {
  let bounds = getBounds(features)
  for (const line of lines) bounds = combineBounds(bounds, getLineBounds(line))
  for (const area of areas) bounds = combineBounds(bounds, getAreaBounds(area))
  return bounds
}

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
})

const dayFormatter = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'long',
  timeZone: 'Asia/Jakarta',
})

const dateOnlyMediumFormatter = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeZone: 'Asia/Jakarta',
})

const jakartaTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
  timeZone: 'Asia/Jakarta',
})

export function hasMissingClockTime(value: string): boolean {
  if (!value) return false
  const time = Date.parse(value)
  if (!Number.isFinite(time)) return false
  return jakartaTimeFormatter.format(time) === '00:00:00'
}

export function formatDateTime(value: string): string {
  if (!value) return '—'
  const time = Date.parse(value)
  if (!Number.isFinite(time)) return '—'
  if (hasMissingClockTime(value)) {
    return `${dateOnlyMediumFormatter.format(time)} (jam tidak tercatat)`
  }
  return `${dateFormatter.format(time)} WIB`
}

export function formatDay(value: string): string {
  if (!value) return '—'
  const time = Date.parse(value)
  if (!Number.isFinite(time)) return '—'
  return dayFormatter.format(time)
}

export function formatCoordinate(lat: number, lng: number): string {
  return `${lat.toFixed(5)}°, ${lng.toFixed(5)}°`
}

export function formatCoordinateDetail(lat: number, lng: number): string {
  return `${Math.abs(lat).toFixed(5)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lng).toFixed(5)}° ${lng >= 0 ? 'E' : 'W'}`
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value)
}

export function formatArea(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)} km²`
  return `${formatNumber(Math.round(value))} m²`
}

export function formatDistance(value: number): string {
  if (value >= 1000) return `${(value / 1000).toFixed(2)} km`
  return `${Math.round(value)} m`
}

export function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/\s+/)
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(' ')
}
