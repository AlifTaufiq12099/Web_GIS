import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SiteForm } from '../components/forms/SiteForm'
import { Icon } from '../components/ui/Icon'
import { createSite } from '../data/api'
import { invalidateSurvey } from '../data/survey'

export function TambahData() {
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (formData: FormData) => {
    setSubmitting(true)
    setError(null)
    try {
      await createSite(formData)
      invalidateSurvey()
      navigate('/katalog?added=1')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Gagal menyimpan data survei.')
    } finally {
      setSubmitting(false)
    }
  }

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
              <span>INPUT DATA LAPANGAN</span>
            </div>
            <h1 className="font-headline-xl text-headline-xl font-bold tracking-tight text-on-surface">
              Tambah Data Survei
            </h1>
            <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
              Rekam titik fasilitas pejalan kaki baru, lengkap dengan kawasan, kondisi, skor
              penilaian, dan hingga delapan foto lapangan.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-space-xs">
            {[
              { icon: 'pin_drop', label: 'Pilih titik' },
              { icon: 'add_a_photo', label: 'Unggah foto' },
              { icon: 'database', label: 'Simpan DB' },
            ].map((step, index) => (
              <div key={step.label} className="flex min-w-[82px] flex-col items-center gap-1 rounded-lg bg-surface-container-low px-2 py-2 text-center">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary-container font-label-telemetry text-[10px] font-bold text-on-secondary-container">
                  {index + 1}
                </span>
                <Icon name={step.icon} className="text-[16px] text-on-surface-variant" />
                <span className="font-label-telemetry text-[9px] text-on-surface-variant">{step.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-space-sm rounded-lg border border-secondary/20 bg-secondary-container/30 px-space-md py-space-sm">
          <Icon name="info" className="mt-0.5 text-[18px] text-secondary" />
          <p className="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
            ID titik dibuat otomatis berdasarkan kategori. Koordinat memakai WGS 84 (EPSG:4326);
            Anda bisa mengisi manual, menekan peta, menggeser penanda, atau memakai lokasi perangkat.
          </p>
        </div>

        <SiteForm
          mode="create"
          submitting={submitting}
          error={error}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  )
}
