import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Icon } from '../ui/Icon'
import { Logo } from './Logo'

const NAV_ITEMS = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/peta', label: 'Peta Interaktif' },
  { to: '/katalog', label: 'Katalog & Analisis Data' },
  { to: '/tentang', label: 'Tentang & Metodologi' },
]

const navClassName = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-space-md py-space-xs font-body-sm text-body-sm transition-colors ${
    isActive
      ? 'bg-surface-container font-semibold text-on-surface'
      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
  }`

export function AppHeader() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="fixed top-0 z-[1000] w-full bg-surface-container-lowest/90 shadow-[0_1px_8px_rgba(15,23,42,0.06)] backdrop-blur-xl">
      <div className="flex h-16 w-full items-center justify-between gap-gutter px-margin">
        <Logo />

        <nav className="hidden items-center gap-space-xs md:flex" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={navClassName}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-space-sm">
          <span className="hidden items-center gap-1.5 rounded border border-surface-container-high bg-surface-container-low px-2 py-1 font-label-telemetry text-[10px] text-on-surface-variant lg:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
            WGS 84 · EPSG:4326
          </span>
          <Link
            to="/peta"
            className="hidden items-center gap-space-xs rounded bg-primary px-space-md py-space-sm font-headline-sm text-[13px] font-semibold text-on-primary transition-colors hover:bg-primary-container sm:inline-flex"
          >
            <Icon name="map" className="text-[17px]" />
            Buka Peta
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-surface-container-high text-on-surface transition-colors hover:bg-surface-container md:hidden"
            aria-expanded={menuOpen}
            aria-label="Buka menu navigasi"
          >
            <Icon name={menuOpen ? 'close' : 'menu'} className="text-[20px]" />
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          className="border-t border-surface-container-high bg-surface-container-lowest px-margin py-space-sm md:hidden"
          aria-label="Navigasi seluler"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-space-md py-space-sm font-body-sm text-body-sm transition-colors ${
                    isActive
                      ? 'bg-surface-container font-semibold text-on-surface'
                      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/peta"
              onClick={() => setMenuOpen(false)}
              className="mt-space-xs inline-flex items-center justify-center gap-space-xs rounded bg-primary px-space-md py-space-sm font-body-sm font-semibold text-on-primary"
            >
              <Icon name="map" className="text-[17px]" />
              Buka Peta
            </Link>
          </div>
        </nav>
      )}
    </header>
  )
}
