import { Link } from 'react-router-dom'
import { useAuth } from '../../data/auth'
import { PROJECT_IDENTITY } from '../../data/team'

export function AppFooter() {
  const { isAdmin, username, logout } = useAuth()

  return (
    <footer className="w-full border-t border-surface-container-high/60 bg-surface-container-low">
      <div className="flex w-full flex-col items-center justify-between gap-space-md px-margin py-space-lg font-label-telemetry text-label-telemetry text-on-surface-variant md:flex-row">
        <div className="flex flex-wrap items-center justify-center gap-space-md text-center md:justify-start md:text-left">
          <span className="font-semibold text-on-surface">{PROJECT_IDENTITY}</span>
          <span className="text-outline-variant">•</span>
          <span>Sumber: SIG_K9.kmz + input lapangan — Pekanbaru 2026</span>
          <span className="text-outline-variant">•</span>
          <span>CRS: WGS 84 / EPSG:4326</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-space-md font-label-spatial text-label-spatial">
          {isAdmin ? (
            <>
              <Link to="/tambah" className="transition-colors hover:text-on-surface">
                Tambah Data
              </Link>
              <button
                type="button"
                onClick={logout}
                className="text-secondary transition-colors hover:text-on-surface"
                title={`Keluar dari sesi ${username ?? 'admin'}`}
              >
                Keluar ({username ?? 'admin'})
              </button>
            </>
          ) : (
            <Link to="/login" className="transition-colors hover:text-on-surface">
              Admin
            </Link>
          )}
          <Link to="/tentang" className="transition-colors hover:text-on-surface">
            Metodologi
          </Link>
          <span>© GeoSurvei Pekanbaru</span>
        </div>
      </div>
    </footer>
  )
}
