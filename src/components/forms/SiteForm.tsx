import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { LocationPicker } from '../map/LocationPicker'
import { CategoryIcon } from '../ui/CategoryIcon'
import { Icon } from '../ui/Icon'
import {
  CATEGORY_KEYS,
  CATEGORY_META,
  CONDITION_KEYS,
  CONDITION_META,
  KAWASAN_KEYS,
  KAWASAN_META,
  assetUrl,
  type CategoryKey,
  type ConditionKey,
  type SurveyPhoto,
} from '../../data/survey'

interface NewPhoto {
  file: File
  preview: string
}

export interface SiteFormInitial {
  code?: string
  name: string
  category: CategoryKey
  latitude: number
  longitude: number
  altitude: number
  timestamp: string
  description?: string
  photo?: string
  thumb?: string
  kawasanKode?: string
  kondisi?: ConditionKey
  skor?: { k1: number; k2: number; k3: number; k4: number }
  photos?: SurveyPhoto[]
}

interface SiteFormProps {
  mode: 'create' | 'edit'
  initial?: SiteFormInitial
  submitting: boolean
  deleting?: boolean
  error: string | null
  onSubmit: (formData: FormData) => void
  onDelete?: () => void
}

function toLocalDateTime(value?: string) {
  const date = value ? new Date(value) : new Date()
  if (Number.isNaN(date.getTime())) return ''
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const inputClass =
  'w-full rounded-lg border border-surface-container-high bg-surface-container-low px-space-sm py-2 font-body-sm text-body-sm text-on-surface outline-none transition-colors placeholder:text-on-surface-variant focus:border-secondary focus:bg-surface-container-lowest focus:ring-1 focus:ring-secondary/30'

const labelClass =
  'font-label-telemetry text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant'

export function SiteForm({
  mode,
  initial,
  submitting,
  deleting,
  error,
  onSubmit,
  onDelete,
}: SiteFormProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [category, setCategory] = useState<CategoryKey>(initial?.category ?? 'halte')
  const [latitude, setLatitude] = useState(initial ? String(initial.latitude) : '')
  const [longitude, setLongitude] = useState(initial ? String(initial.longitude) : '')
  const [altitude, setAltitude] = useState(initial ? String(initial.altitude) : '0')
  const [timestamp, setTimestamp] = useState(toLocalDateTime(initial?.timestamp))
  const [description, setDescription] = useState(initial?.description ?? '')
  const [kawasanKode, setKawasanKode] = useState(initial?.kawasanKode ?? '')
  const [kondisi, setKondisi] = useState<ConditionKey>(initial?.kondisi ?? 'Belum dinilai')
  const [k1, setK1] = useState(initial?.skor?.k1 ?? 0)
  const [k2, setK2] = useState(initial?.skor?.k2 ?? 0)
  const [k3, setK3] = useState(initial?.skor?.k3 ?? 0)
  const [k4, setK4] = useState(initial?.skor?.k4 ?? 0)
  const [existingPhotos, setExistingPhotos] = useState<SurveyPhoto[]>(
    initial?.photos?.length
      ? initial.photos
      : initial?.photo
        ? [{ photo: initial.photo, thumb: initial.thumb ?? initial.photo }]
        : [],
  )
  const [newPhotos, setNewPhotos] = useState<NewPhoto[]>([])
  const [localError, setLocalError] = useState<string | null>(null)
  const [geoStatus, setGeoStatus] = useState<string | null>(null)
  const newPhotosRef = useRef<NewPhoto[]>([])

  useEffect(() => {
    newPhotosRef.current = newPhotos
  }, [newPhotos])

  useEffect(() => {
    return () => {
      for (const item of newPhotosRef.current) URL.revokeObjectURL(item.preview)
    }
  }, [])

  const parsedLatitude = latitude.trim() === '' ? null : Number(latitude)
  const parsedLongitude = longitude.trim() === '' ? null : Number(longitude)
  const categoryMeta = CATEGORY_META[category]
  const totalScore = k1 + k2 + k3 + k4
  const scoreFields = [
    { key: 'k1', label: 'K1 · Kondisi Utama', max: 2, value: k1, set: setK1 },
    { key: 'k2', label: 'K2 · Kelengkapan', max: 1, value: k2, set: setK2 },
    { key: 'k3', label: 'K3 · Bebas Hambatan', max: 1, value: k3, set: setK3 },
    { key: 'k4', label: 'K4 · Ubin Pemandu', max: 1, value: k4, set: setK4 },
  ]

  const handleNewPhotos = (files: FileList | null) => {
    if (!files) return
    const remaining = 8 - existingPhotos.length - newPhotos.length
    const accepted = Array.from(files).slice(0, Math.max(0, remaining))
    if (accepted.length < files.length) {
      setLocalError('Maksimal 8 foto per titik.')
    } else {
      setLocalError(null)
    }
    setNewPhotos((current) => [
      ...current,
      ...accepted.map((file) => ({ file, preview: URL.createObjectURL(file) })),
    ])
  }

  const removeNewPhoto = (index: number) => {
    setNewPhotos((current) => {
      const target = current[index]
      if (target) URL.revokeObjectURL(target.preview)
      return current.filter((_, itemIndex) => itemIndex !== index)
    })
  }

  const removeExistingPhoto = (photo: string) => {
    setExistingPhotos((current) => current.filter((item) => item.photo !== photo))
  }

  const handleLocate = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Perangkat tidak mendukung geolokasi.')
      return
    }
    setGeoStatus('Mencari lokasi…')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(7))
        setLongitude(position.coords.longitude.toFixed(7))
        setGeoStatus('Lokasi perangkat berhasil digunakan.')
      },
      () => setGeoStatus('Izin lokasi ditolak atau lokasi tidak tersedia.'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const errors: string[] = []
    if (!name.trim()) errors.push('Nama fasilitas wajib diisi.')
    if (parsedLatitude == null || !Number.isFinite(parsedLatitude) || parsedLatitude < -90 || parsedLatitude > 90) {
      errors.push('Latitude harus angka antara -90 dan 90.')
    }
    if (parsedLongitude == null || !Number.isFinite(parsedLongitude) || parsedLongitude < -180 || parsedLongitude > 180) {
      errors.push('Longitude harus angka antara -180 dan 180.')
    }
    if (!timestamp) errors.push('Waktu survei wajib diisi.')
    if (errors.length) {
      setLocalError(errors.join(' '))
      return
    }

    setLocalError(null)
    const formData = new FormData()
    formData.append('name', name.trim())
    formData.append('category', category)
    formData.append('latitude', String(parsedLatitude))
    formData.append('longitude', String(parsedLongitude))
    formData.append('altitude', altitude.trim() === '' ? '0' : altitude)
    formData.append('timestamp', new Date(timestamp).toISOString())
    formData.append('description', description.trim())
    formData.append('kawasanKode', kawasanKode)
    formData.append('kondisi', kondisi)
    formData.append('k1', String(k1))
    formData.append('k2', String(k2))
    formData.append('k3', String(k3))
    formData.append('k4', String(k4))
    formData.append('total', String(totalScore))
    if (mode === 'edit') formData.append('existingPhotos', JSON.stringify(existingPhotos))
    for (const item of newPhotos) formData.append('photos', item.file)
    onSubmit(formData)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-space-md">
      <div className="grid grid-cols-1 gap-space-md lg:grid-cols-12">
        <div className="flex flex-col gap-space-md lg:col-span-7">
          <div className="rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg">
            <div className="mb-space-md flex items-center gap-space-xs border-b border-surface-container-high/60 pb-space-sm">
              <Icon name="edit_location_alt" className="text-[20px] text-secondary" />
              <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                Informasi Fasilitas
              </h2>
            </div>

            <div className="flex flex-col gap-space-md">
              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Nama Fasilitas *</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Contoh: Halte Simpang Tiga"
                  className={inputClass}
                  required
                />
              </label>

              <div className="flex flex-col gap-1.5">
                <span className={labelClass}>Kategori *</span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CATEGORY_KEYS.map((key) => {
                    const meta = CATEGORY_META[key]
                    const active = category === key
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCategory(key)}
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-left font-body-sm text-[11px] transition-colors ${
                          active
                            ? 'border-transparent text-on-surface shadow-sm'
                            : 'border-surface-container-high bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                        }`}
                        style={active ? { backgroundColor: meta.tint, borderColor: meta.border } : undefined}
                      >
                        <CategoryIcon
                          category={key}
                          className="text-[17px]"
                          filled
                        />
                        <span className="leading-tight">{meta.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-space-sm sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Kawasan Walkability</span>
                  <select
                    value={kawasanKode}
                    onChange={(event) => setKawasanKode(event.target.value)}
                    className={inputClass}
                  >
                    <option value="">Di luar kawasan</option>
                    {KAWASAN_KEYS.filter((key) => key !== 'LUAR').map((key) => (
                      <option key={key} value={key}>
                        {KAWASAN_META[key].short}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Kondisi Fasilitas</span>
                  <select
                    value={kondisi}
                    onChange={(event) => setKondisi(event.target.value as ConditionKey)}
                    className={inputClass}
                  >
                    {CONDITION_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {CONDITION_META[key].label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className={labelClass}>Rubrik Skor Fasilitas (K1–K4)</span>
                  <span className="font-label-telemetry text-[10px] text-secondary">Total {totalScore} / 5</span>
                </div>
                <div className="grid grid-cols-2 gap-space-sm sm:grid-cols-4">
                  {scoreFields.map((field) => (
                    <label key={field.key} className="flex flex-col gap-1">
                      <span className="font-label-telemetry text-[9px] uppercase text-on-surface-variant">
                        {field.label} (maks {field.max})
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={field.max}
                        value={field.value}
                        onChange={(event) =>
                          field.set(Math.max(0, Math.min(field.max, Number(event.target.value) || 0)))
                        }
                        className={inputClass}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-space-sm sm:grid-cols-3">
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Latitude *</span>
                  <input
                    value={latitude}
                    onChange={(event) => setLatitude(event.target.value)}
                    inputMode="decimal"
                    placeholder="0.5075000"
                    className={`${inputClass} font-label-spatial`}
                    required
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Longitude *</span>
                  <input
                    value={longitude}
                    onChange={(event) => setLongitude(event.target.value)}
                    inputMode="decimal"
                    placeholder="101.4480000"
                    className={`${inputClass} font-label-spatial`}
                    required
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={labelClass}>Elevasi (m)</span>
                  <input
                    value={altitude}
                    onChange={(event) => setAltitude(event.target.value)}
                    inputMode="decimal"
                    placeholder="0"
                    className={inputClass}
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-space-xs">
                <button
                  type="button"
                  onClick={handleLocate}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-surface-container-high bg-surface-container px-3 py-1.5 font-body-sm text-[11px] text-on-surface transition-colors hover:bg-surface-container-high"
                >
                  <Icon name="my_location" className="text-[15px]" />
                  Gunakan Lokasi Saya
                </button>
                <span className="font-label-telemetry text-[10px] text-on-surface-variant">
                  WGS 84 / EPSG:4326
                </span>
                {geoStatus && (
                  <span className="font-label-telemetry text-[10px] text-secondary">{geoStatus}</span>
                )}
              </div>

              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Waktu Survei *</span>
                <input
                  type="datetime-local"
                  value={timestamp}
                  onChange={(event) => setTimestamp(event.target.value)}
                  className={inputClass}
                  required
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className={labelClass}>Deskripsi / Catatan Lapangan</span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={4}
                  placeholder="Kondisi fasilitas, dimensi, aksesibilitas, atau temuan lain di lapangan."
                  className={`${inputClass} resize-y`}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-space-md lg:col-span-5">
          <div className="rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg">
            <div className="mb-space-sm flex items-center justify-between gap-2">
              <div className="flex items-center gap-space-xs">
                <Icon name="pin_drop" className="text-[20px] text-secondary" />
                <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                  Lokasi di Peta
                </h2>
              </div>
              <span
                className="rounded px-2 py-1 font-label-telemetry text-[10px]"
                style={{ backgroundColor: categoryMeta.tint, color: categoryMeta.color }}
              >
                {categoryMeta.short}
              </span>
            </div>
            <LocationPicker
              latitude={parsedLatitude != null && Number.isFinite(parsedLatitude) ? parsedLatitude : null}
              longitude={parsedLongitude != null && Number.isFinite(parsedLongitude) ? parsedLongitude : null}
              category={category}
              onChange={(nextLatitude, nextLongitude) => {
                setLatitude(nextLatitude.toFixed(7))
                setLongitude(nextLongitude.toFixed(7))
              }}
            />
            <p className="mt-space-xs font-label-telemetry text-[10px] leading-relaxed text-on-surface-variant">
              Klik peta atau geser penanda untuk memperbarui koordinat secara otomatis.
            </p>
          </div>

          <div className="rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg">
            <div className="mb-space-sm flex items-center justify-between gap-2">
              <div className="flex items-center gap-space-xs">
                <Icon name="add_a_photo" className="text-[20px] text-secondary" />
                <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                  Foto Lapangan
                </h2>
              </div>
              <span className="font-label-telemetry text-[10px] text-on-surface-variant">
                {existingPhotos.length + newPhotos.length}/8 foto
              </span>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-surface-container-high bg-surface-container-low px-space-md py-space-lg text-center transition-colors hover:bg-surface-container">
              <Icon name="upload" className="text-[26px] text-on-surface-variant" />
              <span className="font-body-sm text-body-sm text-on-surface">
                Pilih satu atau beberapa foto
              </span>
              <span className="font-label-telemetry text-[10px] text-on-surface-variant">
                JPG, PNG, atau WebP. Maks. 8 foto. Otomatis dikompres.
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(event) => {
                  handleNewPhotos(event.target.files)
                  event.target.value = ''
                }}
              />
            </label>

            {existingPhotos.length + newPhotos.length > 0 ? (
              <div className="mt-space-sm grid grid-cols-2 gap-2">
                {existingPhotos.map((photo) => (
                  <div key={photo.photo} className="relative overflow-hidden rounded-lg border border-surface-container-high">
                    <img
                      src={assetUrl(photo.thumb || photo.photo)}
                      alt="Foto tersimpan"
                      className="h-28 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeExistingPhoto(photo.photo)}
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#060d18]/75 text-white backdrop-blur transition-colors hover:bg-error"
                      aria-label="Hapus foto tersimpan"
                    >
                      <Icon name="close" className="text-[14px]" />
                    </button>
                  </div>
                ))}
                {newPhotos.map((photo, index) => (
                  <div key={photo.preview} className="relative overflow-hidden rounded-lg border border-surface-container-high">
                    <img src={photo.preview} alt="Pratinjau foto baru" className="h-28 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeNewPhoto(index)}
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#060d18]/75 text-white backdrop-blur transition-colors hover:bg-error"
                      aria-label="Hapus foto baru"
                    >
                      <Icon name="close" className="text-[14px]" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-space-sm flex h-24 items-center justify-center rounded-lg bg-surface-container-low font-label-telemetry text-[10px] text-on-surface-variant">
                Belum ada foto dipilih
              </div>
            )}
          </div>
        </div>
      </div>

      {(localError || error) && (
        <div className="flex items-start gap-2 rounded-lg border border-error/30 bg-error-container px-space-md py-space-sm text-on-error-container">
          <Icon name="error" className="mt-0.5 text-[18px]" />
          <p className="font-body-sm text-body-sm">{localError ?? error}</p>
        </div>
      )}

      <div className="flex flex-col-reverse items-stretch justify-between gap-space-sm rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-md sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-space-xs">
          <Link
            to="/katalog"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-surface-container-high px-space-md py-2 font-body-sm text-body-sm text-on-surface transition-colors hover:bg-surface-container"
          >
            <Icon name="arrow_back" className="text-[16px]" />
            Batal
          </Link>
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={deleting || submitting}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-error/30 px-space-md py-2 font-body-sm text-body-sm text-error transition-colors hover:bg-error-container disabled:opacity-50"
            >
              <Icon name="delete" className="text-[16px]" />
              {deleting ? 'Menghapus…' : 'Hapus Data'}
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={submitting || deleting}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-space-lg py-2 font-body-sm text-body-sm font-semibold text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Icon name={submitting ? 'progress_activity' : 'save'} className={`text-[17px] ${submitting ? 'animate-spin' : ''}`} />
          {submitting ? 'Menyimpan…' : mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Data'}
        </button>
      </div>
    </form>
  )
}
