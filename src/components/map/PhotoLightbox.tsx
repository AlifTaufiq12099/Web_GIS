import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CATEGORY_META,
  assetUrl,
  formatCoordinateDetail,
  formatDateTime,
  type SurveyFeature,
} from '../../data/survey'
import { CategoryChip } from '../ui/CategoryChip'
import { Icon } from '../ui/Icon'

interface PhotoLightboxProps {
  feature: SurveyFeature | null
  onClose: () => void
}

export function PhotoLightbox({ feature, onClose }: PhotoLightboxProps) {
  const [view, setView] = useState<{ id: string | null; index: number }>({ id: null, index: 0 })
  const photos = useMemo(() => {
    if (!feature) return []
    if (feature.properties.photos?.length) return feature.properties.photos
    if (feature.properties.photo) {
      return [
        {
          photo: feature.properties.photo,
          thumb: feature.properties.thumb || feature.properties.photo,
          sourcePhoto: feature.properties.sourcePhoto,
        },
      ]
    }
    return []
  }, [feature])

  const currentId = feature?.properties.id ?? null
  const rawIndex = view.id === currentId ? view.index : 0
  const index = photos.length ? Math.min(rawIndex, photos.length - 1) : 0
  const setIndex = useCallback(
    (update: number | ((current: number) => number)) => {
      setView((current) => {
        const base = current.id === currentId ? current.index : 0
        return { id: currentId, index: typeof update === 'function' ? update(base) : update }
      })
    },
    [currentId],
  )

  useEffect(() => {
    if (!feature) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft') setIndex((current) => (current - 1 + photos.length) % photos.length)
      if (event.key === 'ArrowRight') setIndex((current) => (current + 1) % photos.length)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [feature, onClose, photos.length, setIndex])

  if (!feature) return null

  const [lng, lat] = feature.geometry.coordinates
  const meta = CATEGORY_META[feature.properties.category]
  const current = photos[index]

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-[#060d18]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Foto ${feature.properties.name}`}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-white/10 bg-surface-container-lowest shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-surface-container-high px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded"
                style={{ color: meta.color, backgroundColor: meta.tint }}
              >
                <Icon name={meta.icon} className="text-[16px]" filled />
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-headline-sm text-[14px] font-bold text-on-surface">
                  {feature.properties.name}
                </h2>
                <p className="font-label-telemetry text-[10px] text-on-surface-variant">
                  {feature.properties.id} · {meta.label}
                  {photos.length > 1 ? ` · Foto ${index + 1}/${photos.length}` : ''}
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
            aria-label="Tutup foto"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>

        <div className="relative min-h-0 flex-1 overflow-hidden bg-[#0b1422]">
          {current?.photo ? (
            <img
              src={assetUrl(current.photo)}
              alt={`${feature.properties.name} ${index + 1}`}
              className="mx-auto max-h-[62vh] w-auto max-w-full object-contain"
            />
          ) : (
            <div className="flex h-72 items-center justify-center text-white/50">Foto tidak tersedia</div>
          )}
          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setIndex((currentIndex) => (currentIndex - 1 + photos.length) % photos.length)}
                className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition-colors hover:bg-black/65"
                aria-label="Foto sebelumnya"
              >
                <Icon name="chevron_left" className="text-[22px]" />
              </button>
              <button
                type="button"
                onClick={() => setIndex((currentIndex) => (currentIndex + 1) % photos.length)}
                className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition-colors hover:bg-black/65"
                aria-label="Foto berikutnya"
              >
                <Icon name="chevron_right" className="text-[22px]" />
              </button>
            </>
          )}
        </div>

        {photos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto border-t border-white/10 bg-[#0b1422] px-4 py-2">
            {photos.map((photo, photoIndex) => (
              <button
                key={photo.photo}
                type="button"
                onClick={() => setIndex(photoIndex)}
                className={`h-12 w-16 shrink-0 overflow-hidden rounded border-2 transition-colors ${
                  photoIndex === index ? 'border-secondary' : 'border-transparent opacity-60 hover:opacity-100'
                }`}
                aria-label={`Buka foto ${photoIndex + 1}`}
              >
                <img src={assetUrl(photo.thumb || photo.photo)} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-2 border-t border-surface-container-high bg-surface-container-lowest px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryChip category={feature.properties.category} compact />
            <span className="font-label-telemetry text-[10px] text-on-surface-variant">
              {formatDateTime(feature.properties.timestamp)}
            </span>
            <span className="hidden font-label-telemetry text-[10px] text-on-surface-variant sm:inline">
              {formatCoordinateDetail(lat, lng)}
            </span>
          </div>
          {current?.photo && (
            <a
              href={assetUrl(current.photo)}
              download
              className="inline-flex items-center justify-center gap-1.5 rounded border border-surface-container-high px-2.5 py-1.5 font-body-sm text-[11px] font-medium text-on-surface transition-colors hover:bg-surface-container"
            >
              <Icon name="download" className="text-[15px]" />
              Unduh Foto
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
