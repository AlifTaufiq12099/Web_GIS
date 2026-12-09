import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../data/auth'
import {
  CATEGORY_META,
  CONDITION_META,
  KAWASAN_META,
  WI_CLASS_META,
  assetUrl,
  formatArea,
  formatCoordinateDetail,
  formatDateTime,
  formatDistance,
  type SurveyAreaFeature,
  type SurveyFeature,
  type SurveyLineFeature,
} from '../../data/survey'
import { CategoryChip } from '../ui/CategoryChip'
import { Icon } from '../ui/Icon'

export type InspectorSelection =
  | { kind: 'point'; feature: SurveyFeature }
  | { kind: 'line'; feature: SurveyLineFeature }
  | { kind: 'area'; feature: SurveyAreaFeature }

interface SurveyInspectorProps {
  selection: InspectorSelection
  allFeatures?: SurveyFeature[]
  allLines?: SurveyLineFeature[]
  allAreas?: SurveyAreaFeature[]
  onSelectPoint?: (feature: SurveyFeature) => void
  onSelectArea?: (area: SurveyAreaFeature) => void
  onClose: () => void
  onOpenPhoto?: () => void
}

const WI_PARAM_LABELS = [
  'Konflik jalur',
  'Ketersediaan jalur',
  'Ketersediaan penyeberangan',
  'Keselamatan penyeberangan',
  'Perilaku pengendara',
  'Fasilitas pendukung',
  'Infrastruktur disabilitas',
  'Hambatan jalur',
  'Keamanan',
]

const SCORE_CRITERIA: { key: 'k1' | 'k2' | 'k3' | 'k4'; label: string; desc: string; max: number }[] = [
  { key: 'k1', label: 'K1', desc: 'Kondisi Utama', max: 2 },
  { key: 'k2', label: 'K2', desc: 'Kelengkapan', max: 1 },
  { key: 'k3', label: 'K3', desc: 'Bebas Hambatan', max: 1 },
  { key: 'k4', label: 'K4', desc: 'Ubin Pemandu', max: 1 },
]

function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const radius = 6371000
  const toRad = (value: number) => (value * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * radius * Math.asin(Math.sqrt(a))
}

function ConditionBadge({ kondisi }: { kondisi: string }) {
  const meta = CONDITION_META[kondisi as keyof typeof CONDITION_META] ?? CONDITION_META['Belum dinilai']
  return (
    <span
      className="rounded border px-1.5 py-1 font-label-telemetry text-[9px] font-semibold"
      style={{ color: meta.color, backgroundColor: meta.tint, borderColor: meta.border }}
    >
      {meta.label}
    </span>
  )
}

function WiBadge({ nilai, kelas }: { nilai: number; kelas: string }) {
  if (!kelas) return null
  const meta = WI_CLASS_META[kelas as keyof typeof WI_CLASS_META]
  return (
    <span
      className="inline-flex items-center gap-1 rounded border px-1.5 py-1 font-label-telemetry text-[9px] font-semibold"
      style={{ color: meta.color, backgroundColor: meta.tint, borderColor: meta.border }}
      title={meta.description}
    >
      WI {nilai} · {kelas}
    </span>
  )
}

function ScoreBars({ skor }: { skor: { k1: number; k2: number; k3: number; k4: number } }) {
  const total = skor.k1 + skor.k2 + skor.k3 + skor.k4
  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 gap-1.5">
        {SCORE_CRITERIA.map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-between gap-1 rounded bg-surface-container-low px-2 py-1.5"
            title={`${item.label}: ${item.desc} (${skor[item.key]}/${item.max})`}
          >
            <div className="min-w-0">
              <span className="block font-label-telemetry text-[8px] font-semibold uppercase text-secondary">
                {item.label}
              </span>
              <span className="block truncate font-body-sm text-[9px] text-on-surface-variant">{item.desc}</span>
            </div>
            <span className="font-headline-sm text-[13px] font-bold text-on-surface">
              {skor[item.key]}
              <span className="font-label-telemetry text-[8px] font-normal text-on-surface-variant">/{item.max}</span>
            </span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between rounded bg-surface-container/60 px-2 py-1 font-label-telemetry text-[9px]">
        <span className="text-on-surface-variant">Total skor rubrik</span>
        <span className="font-semibold text-on-surface">{total} / 5</span>
      </div>
    </div>
  )
}

export function SurveyInspector({
  selection,
  allFeatures = [],
  allLines = [],
  allAreas = [],
  onSelectPoint,
  onSelectArea,
  onClose,
  onOpenPhoto,
}: SurveyInspectorProps) {
  const header =
    selection.kind === 'point'
      ? {
          eyebrow: `Detail Titik ${selection.feature.properties.id}`,
          title: selection.feature.properties.name,
          icon: CATEGORY_META[selection.feature.properties.category].icon,
          label: CATEGORY_META[selection.feature.properties.category].label,
        }
      : selection.kind === 'line'
        ? {
            eyebrow: `Detail Jalur ${selection.feature.properties.id}`,
            title: selection.feature.properties.name,
            icon: 'route',
            label: 'Jalur Pedestrian',
          }
        : {
            eyebrow: `Kawasan ${selection.feature.properties.kode}`,
            title: selection.feature.properties.name,
            icon: 'layers',
            label: 'Kawasan Walkability',
          }

  return (
    <div className="pointer-events-auto max-h-[calc(100vh-14.5rem)] w-[19.5rem] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-surface-container bg-surface-container-lowest/95 shadow-lg backdrop-blur-xl">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-primary px-3 py-2 text-on-primary">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary-container/20 text-secondary-container">
            <Icon name={header.icon} className="text-[14px]" filled />
          </span>
          <div className="min-w-0">
            <p className="font-label-telemetry text-[9px] uppercase tracking-wider text-on-primary/60">
              {header.eyebrow}
            </p>
            <h3 className="truncate font-headline-sm text-[12px] font-bold leading-tight">{header.title}</h3>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-on-primary/70 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Tutup detail"
        >
          <Icon name="close" className="text-[17px]" />
        </button>
      </div>

      {selection.kind === 'point' && (
        <PointBody
          feature={selection.feature}
          allFeatures={allFeatures}
          allAreas={allAreas}
          onSelectPoint={onSelectPoint}
          onSelectArea={onSelectArea}
          onOpenPhoto={onOpenPhoto}
        />
      )}
      {selection.kind === 'line' && (
        <LineBody feature={selection.feature} allAreas={allAreas} onSelectArea={onSelectArea} />
      )}
      {selection.kind === 'area' && (
        <AreaBody
          feature={selection.feature}
          allFeatures={allFeatures}
          allLines={allLines}
          onSelectPoint={onSelectPoint}
        />
      )}
    </div>
  )
}

function PointBody({
  feature,
  allFeatures,
  allAreas,
  onSelectPoint,
  onSelectArea,
  onOpenPhoto,
}: {
  feature: SurveyFeature
  allFeatures: SurveyFeature[]
  allAreas: SurveyAreaFeature[]
  onSelectPoint?: (feature: SurveyFeature) => void
  onSelectArea?: (area: SurveyAreaFeature) => void
  onOpenPhoto?: () => void
}) {
  const { isAdmin } = useAuth()
  const [copied, setCopied] = useState(false)
  const properties = feature.properties
  const [lng, lat] = feature.geometry.coordinates
  const photos = properties.photos ?? []

  const matchingArea = properties.kawasanKode
    ? allAreas.find((area) => area.properties.kode === properties.kawasanKode) ?? null
    : null

  const nearbyFacilities = properties.kawasanKode
    ? allFeatures
        .filter(
          (other) =>
            other.properties.id !== properties.id &&
            other.properties.kawasanKode === properties.kawasanKode,
        )
        .map((other) => {
          const [otherLng, otherLat] = other.geometry.coordinates
          return {
            feature: other,
            distance: distanceMeters(lat, lng, otherLat, otherLng),
          }
        })
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 4)
    : []

  const handleCopyCoordinates = async () => {
    const text = `${lat.toFixed(6)}, ${lng.toFixed(6)}`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore clipboard errors on non-https contexts
    }
  }

  return (
    <>
      <button type="button" onClick={onOpenPhoto} className="group relative block w-full overflow-hidden bg-surface-container">
        {properties.thumb || properties.photo ? (
          <img
            src={assetUrl(properties.thumb || properties.photo)}
            alt={properties.name}
            className="h-36 w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-36 items-center justify-center text-on-surface-variant">Foto tidak tersedia</div>
        )}
        {photos.length > 0 && (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded bg-[#060d18]/75 px-2 py-1 font-label-telemetry text-[9px] text-white backdrop-blur">
            <Icon name="photo_library" className="text-[13px]" />
            {photos.length} foto
          </span>
        )}
      </button>

      <div className="space-y-2.5 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <CategoryChip category={properties.category} compact />
          <ConditionBadge kondisi={properties.kondisi} />
          <WiBadge nilai={properties.nilaiWi} kelas={properties.kelasWi} />
        </div>

        <dl className="space-y-1.5 font-label-telemetry text-[10px]">
          <div className="flex items-start justify-between gap-2">
            <dt className="shrink-0 text-on-surface-variant">Kawasan</dt>
            <dd className="text-right text-on-surface">
              {matchingArea && onSelectArea ? (
                <button
                  type="button"
                  onClick={() => onSelectArea(matchingArea)}
                  className="inline-flex items-center gap-0.5 font-medium text-secondary underline decoration-dotted underline-offset-2 transition-colors hover:text-primary"
                  title="Buka detail kawasan"
                >
                  <span>{properties.kawasan}</span>
                  <Icon name="arrow_outward" className="text-[12px]" />
                </button>
              ) : (
                <span>{properties.kawasan || KAWASAN_META.LUAR.label}</span>
              )}
            </dd>
          </div>
          <Row label="Kode kawasan" value={properties.kawasanKode || '-'} />
          <div className="flex items-center justify-between gap-2 border-t border-dashed border-surface-container-high pt-1.5">
            <dt className="shrink-0 text-on-surface-variant">Koordinat</dt>
            <dd className="flex items-center gap-1.5 text-right text-on-surface">
              <span>{formatCoordinateDetail(lat, lng)}</span>
              <button
                type="button"
                onClick={handleCopyCoordinates}
                className="inline-flex items-center gap-0.5 rounded bg-surface-container px-1.5 py-0.5 text-[9px] font-medium text-on-surface transition-colors hover:bg-surface-container-high"
                title="Salin koordinat (lat, lng)"
              >
                <Icon name={copied ? 'check' : 'content_copy'} className="text-[11px] text-secondary" />
                <span>{copied ? 'Tersalin' : 'Salin'}</span>
              </button>
            </dd>
          </div>
          <Row label="Waktu survei" value={formatDateTime(properties.timestamp)} />
          <Row
            label="Sumber"
            value={
              properties.isCustom
                ? 'Input manual'
                : properties.dataset === 'walkability'
                  ? 'Survei walkability'
                  : 'Data lama'
            }
          />
        </dl>

        <div>
          <span className="mb-1 block font-label-telemetry text-[9px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Skor fasilitas (K1–K4)
          </span>
          <ScoreBars skor={properties.skor} />
        </div>

        {properties.description && (
          <p className="rounded-lg bg-surface-container-low px-2 py-1.5 font-body-sm text-[10px] leading-relaxed text-on-surface-variant">
            {properties.description}
          </p>
        )}

        {nearbyFacilities.length > 0 && onSelectPoint && (
          <div className="border-t border-surface-container pt-2">
            <span className="mb-1 block font-label-telemetry text-[9px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Fasilitas terdekat di {properties.kawasanKode}
            </span>
            <div className="space-y-1">
              {nearbyFacilities.map(({ feature: near, distance }) => {
                const nearMeta = CATEGORY_META[near.properties.category]
                return (
                  <button
                    key={near.properties.id}
                    type="button"
                    onClick={() => onSelectPoint(near)}
                    className="flex w-full items-center gap-2 rounded-lg bg-surface-container-low/70 px-2 py-1.5 text-left transition-colors hover:bg-surface-container"
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: nearMeta.color }}
                    />
                    <span className="min-w-0 flex-1 truncate font-body-sm text-[10px] font-medium text-on-surface">
                      {near.properties.name}
                    </span>
                    <span className="shrink-0 font-label-telemetry text-[9px] text-on-surface-variant">
                      {formatDistance(distance)}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5 pt-1">
          {photos.length > 0 && (
            <button
              type="button"
              onClick={onOpenPhoto}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded bg-primary px-2 py-1.5 font-body-sm text-[11px] font-semibold text-on-primary transition-colors hover:bg-primary-container"
            >
              <Icon name="photo_library" className="text-[15px]" />
              Lihat Foto
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyCoordinates}
            className="inline-flex items-center justify-center gap-1 rounded border border-surface-container-high px-2 py-1.5 font-body-sm text-[11px] text-on-surface transition-colors hover:bg-surface-container"
            title="Salin koordinat"
            aria-label="Salin koordinat"
          >
            <Icon name={copied ? 'check' : 'content_copy'} className="text-[15px] text-secondary" />
          </button>
          {isAdmin && (
            <Link
              to={`/edit/${properties.id}`}
              className="inline-flex items-center justify-center gap-1 rounded border border-surface-container-high px-2 py-1.5 font-body-sm text-[11px] text-on-surface transition-colors hover:bg-surface-container"
              title="Edit data survei"
              aria-label={`Edit ${properties.name}`}
            >
              <Icon name="edit" className="text-[15px]" />
            </Link>
          )}
          <a
            href={`https://www.google.com/maps?q=${lat},${lng}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1 rounded border border-surface-container-high px-2 py-1.5 font-body-sm text-[11px] text-on-surface transition-colors hover:bg-surface-container"
            title="Buka di Google Maps"
          >
            <Icon name="open_in_new" className="text-[15px]" />
          </a>
        </div>
      </div>
    </>
  )
}

function LineBody({
  feature,
  allAreas,
  onSelectArea,
}: {
  feature: SurveyLineFeature
  allAreas: SurveyAreaFeature[]
  onSelectArea?: (area: SurveyAreaFeature) => void
}) {
  const properties = feature.properties
  const matchingArea = properties.kawasanKode
    ? allAreas.find((area) => area.properties.kode === properties.kawasanKode) ?? null
    : null

  return (
    <div className="space-y-2 p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded border border-secondary/30 bg-secondary-container/40 px-1.5 py-1 font-label-telemetry text-[9px] font-semibold text-on-secondary-container">
          Jalur Pedestrian
        </span>
        <ConditionBadge kondisi={properties.kondisi} />
        <WiBadge nilai={properties.nilaiWi} kelas={properties.kelasWi} />
      </div>

      {properties.thumb || properties.photo ? (
        <div className="grid grid-cols-3 gap-1">
          {(properties.photos ?? []).slice(0, 6).map((photo) => (
            <a
              key={photo.photo}
              href={assetUrl(photo.photo)}
              target="_blank"
              rel="noreferrer"
              className="overflow-hidden rounded border border-surface-container-high"
              title="Buka foto"
            >
              <img src={assetUrl(photo.thumb || photo.photo)} alt="" className="h-16 w-full object-cover" loading="lazy" />
            </a>
          ))}
        </div>
      ) : (
        <div className="flex h-16 items-center justify-center rounded bg-surface-container-low font-label-telemetry text-[10px] text-on-surface-variant">
          Foto tidak tersedia
        </div>
      )}

      <dl className="space-y-1.5 font-label-telemetry text-[10px]">
        <Row label="ID segmen" value={properties.id} />
        <div className="flex items-start justify-between gap-2 border-t border-dashed border-surface-container-high pt-1.5">
          <dt className="shrink-0 text-on-surface-variant">Kawasan</dt>
          <dd className="text-right text-on-surface">
            {matchingArea && onSelectArea ? (
              <button
                type="button"
                onClick={() => onSelectArea(matchingArea)}
                className="inline-flex items-center gap-0.5 font-medium text-secondary underline decoration-dotted underline-offset-2 transition-colors hover:text-primary"
              >
                <span>{properties.kawasan}</span>
                <Icon name="arrow_outward" className="text-[12px]" />
              </button>
            ) : (
              <span>{properties.kawasan}</span>
            )}
          </dd>
        </div>
        <Row label="Panjang" value={formatDistance(properties.panjangM)} />
        <Row label="Walkability" value={properties.kelasWi ? `${properties.nilaiWi} - ${properties.kelasWi}` : '-'} />
      </dl>

      <div>
        <span className="mb-1 block font-label-telemetry text-[9px] font-semibold uppercase tracking-wider text-on-surface-variant">
          Skor fasilitas (K1–K4)
        </span>
        <ScoreBars skor={properties.skor} />
      </div>

      {properties.description && (
        <p className="rounded-lg bg-surface-container-low px-2 py-1.5 font-body-sm text-[10px] leading-relaxed text-on-surface-variant">
          {properties.description}
        </p>
      )}
    </div>
  )
}

function AreaBody({
  feature,
  allFeatures,
  allLines,
  onSelectPoint,
}: {
  feature: SurveyAreaFeature
  allFeatures: SurveyFeature[]
  allLines: SurveyLineFeature[]
  onSelectPoint?: (feature: SurveyFeature) => void
}) {
  const properties = feature.properties
  const total = properties.jmlLayak + properties.jmlCukup + properties.jmlTidak || 1

  const areaPoints = allFeatures.filter((point) => point.properties.kawasanKode === properties.kode)
  const areaLines = allLines.filter((line) => line.properties.kawasanKode === properties.kode)
  const lineLengthFromLines = areaLines.reduce((sum, line) => sum + (line.properties.panjangM || 0), 0)
  const totalLineLengthM =
    lineLengthFromLines > 0
      ? lineLengthFromLines
      : (properties.pjgLayak || 0) + (properties.pjgCukup || 0) + (properties.pjgTidak || 0)
  const crossingCount = areaPoints.filter(
    (point) => point.properties.category === 'zebra' || point.properties.category === 'jembatan',
  ).length
  const crossingsPerKm =
    totalLineLengthM > 0 ? (crossingCount / (totalLineLengthM / 1000)).toFixed(1).replace('.', ',') : '0'

  const paramEntries = properties.params.map((value, index) => ({
    label: WI_PARAM_LABELS[index] ?? `Parameter ${index + 1}`,
    value,
  }))
  const strongParams = paramEntries.filter((p) => p.value >= 4).map((p) => p.label)
  const weakParams = paramEntries.filter((p) => p.value <= 2).map((p) => p.label)
  const wiMeta = WI_CLASS_META[properties.kelas]

  return (
    <div className="space-y-2.5 p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <WiBadge nilai={properties.nilaiWi} kelas={properties.kelas} />
        <span className="rounded border border-surface-container-high bg-surface-container-low px-1.5 py-1 font-label-telemetry text-[9px] text-on-surface-variant">
          {properties.jumlahFas} fasilitas
        </span>
      </div>

      <dl className="space-y-1.5 font-label-telemetry text-[10px]">
        <Row label="Kode" value={properties.kode} />
        <Row label="Luas kawasan" value={formatArea(properties.luasM2)} />
        <Row label="Panjang jalur" value={totalLineLengthM > 0 ? formatDistance(totalLineLengthM) : '-'} />
        <Row
          label="Penyeberangan / km"
          value={totalLineLengthM > 0 ? `${crossingsPerKm} / km (${crossingCount} titik)` : `${crossingCount} titik`}
        />
        <Row label="Total fasilitas" value={String(properties.jumlahFas)} />
        <Row label="Layak / Cukup / Tidak Layak" value={`${properties.jmlLayak} / ${properties.jmlCukup} / ${properties.jmlTidak}`} />
      </dl>

      <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-container">
        <div className="h-full bg-[#16a34a]" style={{ width: `${(properties.jmlLayak / total) * 100}%` }} />
        <div className="h-full bg-[#f59e0b]" style={{ width: `${(properties.jmlCukup / total) * 100}%` }} />
        <div className="h-full bg-[#dc2626]" style={{ width: `${(properties.jmlTidak / total) * 100}%` }} />
      </div>

      <div className="rounded-lg border border-surface-container bg-surface-container-low/70 p-2">
        <span className="mb-1 block font-label-telemetry text-[9px] font-semibold uppercase tracking-wider text-on-surface-variant">
          Catatan Penilaian
        </span>
        <p className="font-body-sm text-[10px] leading-relaxed text-on-surface-variant">
          <strong className="text-on-surface">{wiMeta?.label ?? properties.kelas}:</strong>{' '}
          {wiMeta?.description}{' '}
          {strongParams.length > 0 && (
            <span>
              Aspek unggul: <strong className="text-on-surface">{strongParams.slice(0, 3).join(', ')}</strong>.{' '}
            </span>
          )}
          {weakParams.length > 0 ? (
            <span>
              Prioritas perbaikan: <strong className="text-error">{weakParams.slice(0, 3).join(', ')}</strong>.
            </span>
          ) : (
            <span>Seluruh parameter berada pada skor sedang hingga tinggi.</span>
          )}
        </p>
      </div>

      <div>
        <span className="mb-1 block font-label-telemetry text-[9px] font-semibold uppercase tracking-wider text-on-surface-variant">
          Parameter WI (Skala 1–5)
        </span>
        <div className="space-y-1">
          {properties.params.map((value, index) => (
            <div key={WI_PARAM_LABELS[index] ?? index} className="flex items-center gap-2">
              <span className="w-32 shrink-0 truncate font-label-telemetry text-[9px] text-on-surface-variant">
                {WI_PARAM_LABELS[index] ?? `P${index + 1}`}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-container">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${(value / 5) * 100}%`, backgroundColor: wiMeta?.color ?? '#475569' }}
                />
              </div>
              <span className="w-3 text-right font-label-telemetry text-[9px] font-semibold text-on-surface">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {areaPoints.length > 0 && onSelectPoint && (
        <div className="border-t border-surface-container pt-2">
          <div className="mb-1 flex items-center justify-between">
            <span className="font-label-telemetry text-[9px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Daftar Titik di {properties.kode}
            </span>
            <span className="font-label-telemetry text-[9px] text-secondary">{areaPoints.length} titik</span>
          </div>
          <div className="max-h-40 space-y-1 overflow-y-auto pr-0.5">
            {areaPoints.map((point) => {
              const catMeta = CATEGORY_META[point.properties.category]
              const condMeta = CONDITION_META[point.properties.kondisi] ?? CONDITION_META['Belum dinilai']
              return (
                <button
                  key={point.properties.id}
                  type="button"
                  onClick={() => onSelectPoint(point)}
                  className="flex w-full items-center gap-2 rounded-lg bg-surface-container-low/70 px-2 py-1.5 text-left transition-colors hover:bg-surface-container"
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: catMeta.color }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-body-sm text-[10px] font-medium text-on-surface">
                      {point.properties.name}
                    </span>
                    <span className="block font-label-telemetry text-[8px] text-on-surface-variant">
                      {point.properties.id} · {catMeta.short} ·{' '}
                      <span style={{ color: condMeta.color }}>{condMeta.label}</span>
                    </span>
                  </span>
                  <Icon name="my_location" className="text-[13px] text-on-surface-variant" />
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-2 border-t border-dashed border-surface-container-high pt-1.5 first:border-t-0 first:pt-0">
      <dt className="shrink-0 text-on-surface-variant">{label}</dt>
      <dd className="text-right text-on-surface">{value}</dd>
    </div>
  )
}
