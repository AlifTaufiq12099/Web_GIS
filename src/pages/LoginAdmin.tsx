import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Icon } from '../components/ui/Icon'
import { useAuth } from '../data/auth'

export function LoginAdmin() {
  const { isAdmin, username, login, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/katalog'

  const [inputUser, setInputUser] = useState('')
  const [inputPass, setInputPass] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(inputUser.trim(), inputPass)
      navigate(from, { replace: true })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Gagal login sebagai admin.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-8rem)] w-full items-center justify-center px-margin py-space-xl">
      <div className="w-full max-w-md rounded-2xl border border-surface-container-high/70 bg-surface-container-lowest p-space-lg shadow-lg">
        <div className="mb-space-md flex items-center gap-space-sm">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-container text-secondary">
            <Icon name={isAdmin ? 'verified_user' : 'lock'} className="text-[22px]" filled />
          </span>
          <div>
            <span className="block font-label-telemetry text-[10px] uppercase tracking-wider text-on-surface-variant">
              GeoSurvei Admin Access
            </span>
            <h1 className="font-headline-sm text-[18px] font-bold text-on-surface">
              {isAdmin ? 'Sesi Admin Aktif' : 'Login Pengelola Data'}
            </h1>
          </div>
        </div>

        {isAdmin ? (
          <div className="space-y-space-md">
            <div className="rounded-xl border border-secondary/30 bg-secondary-container/30 p-space-md font-body-sm text-body-sm text-on-surface">
              Masuk sebagai <strong className="font-semibold text-secondary">{username}</strong>. Semua fitur
              CRUD (Tambah, Edit, Hapus data survei) sekarang aktif di Peta dan Katalog.
            </div>
            <div className="grid grid-cols-2 gap-space-xs">
              <Link
                to="/tambah"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-space-md py-space-sm font-body-sm text-body-sm font-semibold text-on-primary transition-colors hover:bg-primary-container"
              >
                <Icon name="add_location_alt" className="text-[16px]" />
                Tambah Data
              </Link>
              <Link
                to="/katalog"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-surface-container-high bg-surface-container px-space-md py-space-sm font-body-sm text-body-sm font-medium text-on-surface transition-colors hover:bg-surface-container-high"
              >
                <Icon name="folder_open" className="text-[16px]" />
                Katalog
              </Link>
            </div>
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-error/30 bg-error-container/60 px-space-md py-space-sm font-body-sm text-body-sm font-semibold text-on-error-container transition-colors hover:bg-error-container"
            >
              <Icon name="logout" className="text-[16px]" />
              Keluar dari Mode Admin
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-space-md">
            <p className="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
              Masukkan username dan password admin untuk membuka fitur tambah, edit, dan hapus data
              survei. Pengunjung umum tetap dapat melihat peta dan katalog tanpa login.
            </p>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-error/30 bg-error-container px-space-sm py-space-xs font-body-sm text-[12px] text-on-error-container">
                <Icon name="error" className="mt-0.5 text-[16px]" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-space-sm">
              <label className="block">
                <span className="mb-1 block font-label-badge text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  Username
                </span>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={inputUser}
                  onChange={(event) => setInputUser(event.target.value)}
                  placeholder="Masukkan username admin"
                  className="h-10 w-full rounded-lg border border-surface-container-high bg-surface-container-low px-3 font-body-sm text-body-sm text-on-surface outline-none transition-colors focus:border-secondary focus:bg-surface-container-lowest"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-label-badge text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  Password
                </span>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={inputPass}
                    onChange={(event) => setInputPass(event.target.value)}
                    placeholder="Masukkan password admin"
                    className="h-10 w-full rounded-lg border border-surface-container-high bg-surface-container-low pl-3 pr-10 font-body-sm text-body-sm text-on-surface outline-none transition-colors focus:border-secondary focus:bg-surface-container-lowest"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((visible) => !visible)}
                    className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                    aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    <Icon name={showPass ? 'visibility_off' : 'visibility'} className="text-[18px]" />
                  </button>
                </div>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-space-md font-body-sm text-body-sm font-semibold text-on-primary transition-colors hover:bg-primary-container disabled:opacity-60"
            >
              <Icon
                name={submitting ? 'progress_activity' : 'login'}
                className={`text-[18px] ${submitting ? 'animate-spin' : ''}`}
              />
              <span>{submitting ? 'Memverifikasi…' : 'Masuk Admin'}</span>
            </button>

            <div className="border-t border-surface-container pt-space-sm text-center">
              <Link
                to="/peta"
                className="font-body-sm text-[12px] text-on-surface-variant transition-colors hover:text-secondary"
              >
                ← Kembali ke Peta Interaktif
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
