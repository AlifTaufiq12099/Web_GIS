import { Link } from 'react-router-dom'

interface LogoProps {
  subtitle?: string
}

export function Logo({ subtitle = 'Survei Fasilitas Pejalan Kaki & Aksesibilitas Transit' }: LogoProps) {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-space-md" aria-label="GeoSurvei Pekanbaru — Beranda">
      <svg
        viewBox="0 0 40 40"
        className="h-9 w-9 shrink-0"
        role="img"
        aria-label="Logo GeoSurvei"
      >
        <rect width="40" height="40" rx="10" fill="#131b2e" />
        <path
          d="M20 8.5c-5 0-8.8 3.9-8.8 8.8 0 6.4 8.8 14.2 8.8 14.2s8.8-7.8 8.8-14.2c0-4.9-3.8-8.8-8.8-8.8Z"
          fill="#86f2e4"
        />
        <circle cx="20" cy="17.2" r="3.5" fill="#131b2e" />
        <path d="M20 31.5v3.2" stroke="#006a61" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="20" cy="36.2" r="1.7" fill="#006a61" />
      </svg>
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
