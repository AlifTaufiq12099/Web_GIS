import { Link } from 'react-router-dom'

interface LogoProps {
  subtitle?: string
}

export function Logo({ subtitle = 'Survei Fasilitas Pejalan Kaki & Aksesibilitas Transit' }: LogoProps) {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-space-md" aria-label="GeoSurvei Pekanbaru — Beranda">
      <img
        src="/images/logo-geosurvei.png"
        alt="Logo GeoSurvei"
        className="h-9 w-9 shrink-0 object-contain drop-shadow-sm"
      />
      <span className="flex min-w-0 flex-col">
        <span className="font-headline-sm text-[15px] font-bold leading-tight tracking-tight text-on-surface">
          GeoSurvei
        </span>
        <span className="hidden max-w-[22rem] truncate font-label-telemetry text-[10px] text-on-surface-variant xl:inline-block">
          {subtitle}
        </span>
      </span>
    </Link>
  )
}
