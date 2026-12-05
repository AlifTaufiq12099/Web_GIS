import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { SiteForm, type SiteFormInitial } from '../components/forms/SiteForm'
import { Icon } from '../components/ui/Icon'
import { deleteSite, fetchSite, updateSite } from '../data/api'
import { invalidateSurvey, type SurveyFeature } from '../data/survey'

export function EditData() {
  const { code = '' } = useParams()
  const navigate = useNavigate()
  const [result, setResult] = useState<{ code: string; site: SurveyFeature | null; error: string | null }>({
    code: '',
    site: null,
    error: null,
  })
  const loading = result.code !== code
  const site = result.code === code ? result.site : null
  const loadError = result.code === code ? result.error : null
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    fetchSite(code)
      .then((feature) => {
        if (active) setResult({ code, site: feature, error: null })
      })
      .catch((reason: unknown) => {
        if (active) {
          setResult({
            code,
            site: null,
            error: reason instanceof Error ? reason.message : 'Gagal memuat data survei.',
          })
        }
      })
    return () => {
      active = false
    }
  }, [code])

  const handleSubmit = async (formData: FormData) => {
    setSubmitting(true)
    setActionError(null)
    try {
      await updateSite(code, formData)
      invalidateSurvey()
      navigate('/katalog?updated=1')
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'Gagal menyimpan perubahan.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!site) return
    if (!window.confirm(`Hapus ${site.properties.id} — ${site.properties.name}? Tindakan ini tidak dapat dibatalkan.`)) {
      return
    }
    setDeleting(true)
    setActionError(null)
    try {
      await deleteSite(site.properties.id)
      invalidateSurvey()
      navigate('/katalog?deleted=1')
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'Gagal menghapus data.')
      setDeleting(false)
    }
  }

  const initial: SiteFormInitial | undefined = site
    ? {
        code: site.properties.id,
        name: site.properties.name,
        category: site.properties.category,
        latitude: site.geometry.coordinates[1],
        longitude: site.geometry.coordinates[0],
        altitude: site.properties.altitude,
        timestamp: site.properties.timestamp,
        description: site.properties.description ?? '',
        photo: site.properties.photo,
        thumb: site.properties.thumb,
        kawasanKode: site.properties.kawasanKode,
        kondisi: site.properties.kondisi,
        skor: site.properties.skor,
        photos: site.properties.photos,
      }
    : undefined

  return (
    <div className="w-full px-margin py-space-xl">
      <div className="flex flex-col gap-space-lg">
        <div className="flex flex-col justify-between gap-space-md rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg lg:flex-row lg:items-end">
          <div className="flex max-w-3xl flex-col gap-space-xs">
            <div className="flex flex-wrap items-center gap-space-xs font-label-telemetry text-label-telemetry text-on-surface-variant">
              <Link to="/katalog" className="inline-flex items-center gap-1 transition-colors hover:text-secondary">
                <Icon name="arrow_back" className="text-[14px]" />
                Katalog
              </Link>
              <span>/</span>
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-secondary" />
              <span>EDIT DATA {code}</span>
            </div>
            <h1 className="font-headline-xl text-headline-xl font-bold tracking-tight text-on-surface">
              Edit Data Survei
            </h1>
            <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
              Perbarui atribut, koordinat, waktu survei, kawasan, kondisi, skor WI, atau galeri
              foto lapangan. Perubahan langsung dipakai seluruh halaman.
            </p>
          </div>
          {site && (
            <div className="flex items-center gap-2 rounded-lg bg-surface-container-low px-space-md py-space-sm">
              <Icon name="fingerprint" className="text-[18px] text-secondary" />
              <div className="flex flex-col">
                <span className="font-label-telemetry text-[10px] uppercase tracking-wider text-on-surface-variant">
                  Kode Entitas
                </span>
                <span className="font-headline-sm text-headline-sm font-bold text-on-surface">
                  {site.properties.id}
                </span>
              </div>
            </div>
          )}
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-xl font-body-sm text-on-surface-variant">
            <Icon name="progress_activity" className="animate-spin text-[22px]" />
            Memuat data survei…
          </div>
        )}

        {!loading && loadError && (
          <div className="flex flex-col items-start gap-space-sm rounded-xl border border-error/30 bg-error-container p-space-lg text-on-error-container">
            <div className="flex items-center gap-2">
              <Icon name="error" className="text-[22px]" />
              <h2 className="font-headline-sm text-headline-sm font-semibold">Data tidak dapat dimuat</h2>
            </div>
            <p className="font-body-sm text-body-sm">{loadError}</p>
            <Link
              to="/katalog"
              className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container-lowest px-space-md py-2 font-body-sm text-body-sm text-on-surface transition-colors hover:bg-surface-container"
            >
              <Icon name="arrow_back" className="text-[16px]" />
              Kembali ke Katalog
            </Link>
          </div>
        )}

        {!loading && site && (
          <SiteForm
            mode="edit"
            initial={initial}
            submitting={submitting}
            deleting={deleting}
            error={actionError}
            onSubmit={handleSubmit}
            onDelete={handleDelete}
          />
        )}
      </div>
    </div>
  )
}
