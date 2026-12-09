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
  return (
    <div className="grid grid-cols-4 gap-1">
      {Object.entries(skor).map(([key, value]) => (
        <div key={key} className="rounded bg-surface-container-low px-1.5 py-1 text-center">
          <span className="block font-label-telemetry text-[8px] uppercase text-on-surface-variant">{key}</span>
          <span className="font-headline-sm text-[12px] font-bold text-on-surface">{value}</span>
        </div>
      ))}
    </div>
  )
}

export function SurveyInspector({ selection, onClose, onOpenPhoto }: SurveyInspectorProps) {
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
    <div className="pointer-events-auto max-h-[calc(100vh-14.5rem)] w-[19rem] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-surface-container bg-surface-container-lowest/95 shadow-lg backdrop-blur-xl">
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
        <PointBody feature={selection.feature} onOpenPhoto={onOpenPhoto} />
      )}
      {selection.kind === 'line' && <LineBody feature={selection.feature} />}
      {selection.kind === 'area' && <AreaBody feature={selection.feature} />}
    </div>
  )
}

function PointBody({ feature, onOpenPhoto }: { feature: SurveyFeature; onOpenPhoto?: () => void }) {
  const { isAdmin } = useAuth()
  const properties = feature.properties
  const [lng, lat] = feature.geometry.coordinates
  const photos = properties.photos ?? []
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

      <div className="space-y-2 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <CategoryChip category={properties.category} compact />
          <ConditionBadge kondisi={properties.kondisi} />
          <WiBadge nilai={properties.nilaiWi} kelas={properties.kelasWi} />
        </div>

        <dl className="space-y-1.5 font-label-telemetry text-[10px]">
          <Row label="Kawasan" value={properties.kawasan || KAWASAN_META.LUAR.label} />
          <Row label="Kode kawasan" value={properties.kawasanKode || '-'} />
          <Row label="Koordinat" value={formatCoordinateDetail(lat, lng)} />
          <Row label="Waktu survei" value={formatDateTime(properties.timestamp)} />
          <Row label="Sumber" value={properties.isCustom ? 'Input manual' : properties.dataset === 'walkability' ? 'Survei walkability' : 'Data lama'} />
        </dl>

        <div>
          <span className="mb-1 block font-label-telemetry text-[9px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Skor fasilitas
          </span>
          <ScoreBars skor={properties.skor} />
        </div>

        {properties.description && (
          <p className="rounded-lg bg-surface-container-low px-2 py-1.5 font-body-sm text-[10px] leading-relaxed text-on-surface-variant">
            {properties.description}
          </p>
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

function LineBody({ feature }: { feature: SurveyLineFeature }) {
  const properties = feature.properties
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
        <Row label="Kawasan" value={properties.kawasan} />
        <Row label="Panjang" value={formatDistance(properties.panjangM)} />
        <Row label="Walkability" value={properties.kelasWi ? `${properties.nilaiWi} - ${properties.kelasWi}` : '-'} />
      </dl>

      <div>
        <span className="mb-1 block font-label-telemetry text-[9px] font-semibold uppercase tracking-wider text-on-surface-variant">
          Skor fasilitas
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

function AreaBody({ feature }: { feature: SurveyAreaFeature }) {
  const properties = feature.properties
  const total = properties.jmlLayak + properties.jmlCukup + properties.jmlTidak || 1
  return (
    <div className="space-y-2 p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <WiBadge nilai={properties.nilaiWi} kelas={properties.kelas} />
        <span className="rounded border border-surface-container-high bg-surface-container-low px-1.5 py-1 font-label-telemetry text-[9px] text-on-surface-variant">
          {properties.jumlahFas} fasilitas
        </span>
      </div>

      <dl className="space-y-1.5 font-label-telemetry text-[10px]">
        <Row label="Kode" value={properties.kode} />
        <Row label="Luas kawasan" value={formatArea(properties.luasM2)} />
        <Row label="Total fasilitas" value={String(properties.jumlahFas)} />
        <Row label="Layak" value={`${properties.jmlLayak} titik`} />
        <Row label="Cukup" value={`${properties.jmlCukup} titik`} />
        <Row label="Tidak layak" value={`${properties.jmlTidak} titik`} />
      </dl>

      <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-container">
        <div className="h-full bg-[#16a34a]" style={{ width: `${(properties.jmlLayak / total) * 100}%` }} />
        <div className="h-full bg-[#f59e0b]" style={{ width: `${(properties.jmlCukup / total) * 100}%` }} />
        <div className="h-full bg-[#dc2626]" style={{ width: `${(properties.jmlTidak / total) * 100}%` }} />
      </div>

      <div>
        <span className="mb-1 block font-label-telemetry text-[9px] font-semibold uppercase tracking-wider text-on-surface-variant">
          Parameter WI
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
                  style={{ width: `${(value / 5) * 100}%`, backgroundColor: WI_CLASS_META[properties.kelas]?.color ?? '#475569' }}
                />
              </div>
              <span className="w-3 text-right font-label-telemetry text-[9px] font-semibold text-on-surface">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-2 border-t border-dashed border-surface-container-high pt-1.5 first:border-t-0 first:pt-0">
      <dt className="shrink-0 text-on-surface-variant">{label}</dt>
      <dd className="text-right font-medium text-on-surface">{value}</dd>
    </div>
  )
}
