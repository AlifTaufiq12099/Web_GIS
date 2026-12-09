import { Link } from 'react-router-dom'
import { CRUD_ENABLED } from '../../data/config'

export function AppFooter() {
  return (
    <footer className="w-full border-t border-surface-container-high/60 bg-surface-container-low">
      <div className="flex w-full flex-col items-center justify-between gap-space-md px-margin py-space-lg font-label-telemetry text-label-telemetry text-on-surface-variant md:flex-row">
        <div className="flex flex-wrap items-center justify-center gap-space-md text-center md:justify-start md:text-left">
          <span>Sumber: SIG_K9.kmz + input lapangan — Pekanbaru 2026</span>
          <span className="text-outline-variant">•</span>
          <span>Engine: Leaflet.js + SQLite</span>
          <span className="text-outline-variant">•</span>
          <span>CRS: WGS 84 / EPSG:4326</span>
        </div>
        <div className="flex items-center gap-space-md font-label-spatial text-label-spatial">
          {CRUD_ENABLED && (
            <Link to="/tambah" className="transition-colors hover:text-on-surface">
              Tambah Data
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
