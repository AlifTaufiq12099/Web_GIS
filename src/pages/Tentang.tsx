import { Link } from 'react-router-dom'
import { CategoryIcon } from '../components/ui/CategoryIcon'
import { Icon } from '../components/ui/Icon'
import { useAuth } from '../data/auth'
import { PROJECT_IDENTITY, PROJECT_SUBTITLE, TEAM_MEMBERS } from '../data/team'
import {
  CATEGORY_KEYS,
  CATEGORY_META,
  WI_CLASS_KEYS,
  WI_CLASS_META,
  formatDay,
  useSurveyData,
} from '../data/survey'

const STEPS = [
  {
    icon: 'folder_zip',
    title: 'Gabung Data',
    body: 'Titik lama digabung dengan hasil survei walkability baru; duplikat dan baris jalur lama dibersihkan otomatis.',
  },
  {
    icon: 'schema',
    title: 'Normalisasi Data',
    body: 'Titik, 14 segmen pedestrian, dan 5 kawasan walkability dinormalisasi ke GeoJSON WGS 84 dengan ID unik.',
  },
  {
    icon: 'image',
    title: 'Optimasi Foto',
    body: 'Foto survei dikonversi ke WebP 1600px dan thumbnail 520px, lalu dipetakan ke tiap titik berdasarkan kawasan.',
  },
  {
    icon: 'publish',
    title: 'Publikasi Peta',
    body: 'GeoJSON dan foto lokal disajikan lewat React + Leaflet, lengkap dengan filter, popup, galeri, dan katalog.',
  },
]

export function Tentang() {
  const { isAdmin } = useAuth()
  const { stats } = useSurveyData()

  const statsCards = [
    { label: 'Titik survei', value: stats.total, icon: 'location_on', tone: 'text-on-surface' },
    { label: 'Segmen pedestrian', value: stats.lineCount, icon: 'route', tone: 'text-secondary' },
    { label: 'Kawasan walkability', value: stats.areaCount, icon: 'layers', tone: 'text-on-surface' },
    { label: 'Foto lapangan', value: stats.photoCount, icon: 'photo_camera', tone: 'text-secondary' },
  ]

  return (
    <div className="w-full px-margin py-space-xl">
      <div className="flex flex-col gap-space-lg">
        <div className="flex flex-col gap-space-md rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg">
          <div className="flex items-center gap-space-xs font-label-telemetry text-label-telemetry text-on-surface-variant">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-secondary" />
            <span>DOKUMENTASI PLATFORM // GEOSURVEI PEKANBARU</span>
          </div>
          <h1 className="max-w-3xl font-headline-xl text-headline-xl font-bold tracking-tight text-on-surface">
            Tentang &amp; Metodologi
          </h1>
          <p className="max-w-3xl font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
            GeoSurvei adalah portal Sistem Informasi Geografis untuk membaca, memfilter, dan
            mengunduh hasil survei fasilitas pejalan kaki serta akses transportasi publik Kota
            Pekanbaru. Data menggabungkan survei walkability terbaru dengan inventaris fasilitas
            yang sudah tersimpan di basis data.
          </p>
          <div className="grid grid-cols-2 gap-space-sm pt-space-sm md:grid-cols-4">
            {statsCards.map((card) => (
              <div key={card.label} className="rounded-lg border border-surface-container bg-surface-container-low/60 p-space-sm">
                <div className="flex items-center justify-between">
                  <span className="font-label-telemetry text-[10px] uppercase tracking-wider text-on-surface-variant">
                    {card.label}
                  </span>
                  <Icon name={card.icon} className="text-[16px] text-on-surface-variant" />
                </div>
                <span className={`mt-1 block font-headline-md text-headline-md font-bold ${card.tone}`}>
                  {card.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg">
          <div className="mb-space-md flex items-center justify-between">
            <div className="flex items-center gap-space-xs">
              <Icon name="account_tree" className="text-[20px] text-secondary" />
              <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Alur Pengolahan Data</h2>
            </div>
            <span className="rounded bg-surface-container px-2 py-0.5 font-label-telemetry text-[10px] text-on-surface-variant">
              4 Tahap
            </span>
          </div>
          <div className="grid grid-cols-1 gap-space-sm md:grid-cols-4">
            {STEPS.map((step, index) => (
              <div key={step.title} className="relative flex flex-col gap-space-sm rounded-lg border border-surface-container bg-surface-container-low/50 p-space-md">
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded bg-surface-container-lowest text-secondary">
                    <Icon name={step.icon} className="text-[18px]" />
                  </span>
                  <span className="font-label-telemetry text-[10px] text-outline">0{index + 1}</span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-[13px] font-semibold text-on-surface">{step.title}</h3>
                  <p className="mt-1 font-body-sm text-[11px] leading-relaxed text-on-surface-variant">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-space-md lg:grid-cols-3">
          <div className="flex flex-col gap-space-sm rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg lg:col-span-2">
            <div className="flex items-center gap-space-xs">
              <Icon name="category" className="text-[20px] text-secondary" />
              <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Kategori Inventaris</h2>
            </div>
            <div className="divide-y divide-surface-container/70">
              {CATEGORY_KEYS.map((key) => {
                const meta = CATEGORY_META[key]
                return (
                  <div key={key} className="flex items-start gap-space-sm py-space-sm first:pt-0 last:pb-0">
                    <span
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: meta.color }}
                    >
                      <CategoryIcon category={key} className="text-[17px]" filled />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <h3 className="font-body-sm text-body-sm font-semibold text-on-surface">{meta.label}</h3>
                        <span className="rounded bg-surface-container px-2 py-0.5 font-label-telemetry text-[10px] text-on-surface-variant">
                          {stats.counts[key]} titik
                        </span>
                      </div>
                      <p className="mt-0.5 font-body-sm text-[11px] text-on-surface-variant">{meta.description}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col gap-space-md">
            <div className="rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg">
              <div className="flex items-center gap-space-xs">
                <Icon name="speed" className="text-[20px] text-secondary" />
                <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Walkability Index</h2>
              </div>
              <p className="mt-space-sm font-body-sm text-[11px] text-on-surface-variant">
                Setiap kawasan dinilai dari sembilan parameter, lalu diklasifikasikan ke tiga kelas WI.
              </p>
              <div className="mt-space-sm flex flex-col gap-space-xs">
                {WI_CLASS_KEYS.map((key) => {
                  const range = key === 'Tinggi' ? '>70' : key === 'Sedang' ? '50–70' : '<50'
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 rounded px-space-sm py-1.5 font-label-telemetry text-[10px]"
                      style={{ color: WI_CLASS_META[key].color, backgroundColor: WI_CLASS_META[key].tint }}
                    >
                      <span className="font-semibold">
                        {WI_CLASS_META[key].label} ({range})
                      </span>
                      <span className="whitespace-nowrap">
                        {stats.areaClassCounts[key]} kawasan · {stats.classCounts[key]} titik
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg">
              <div className="flex items-center gap-space-xs">
                <Icon name="source" className="text-[20px] text-secondary" />
                <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Sumber Data</h2>
              </div>
              <ul className="mt-space-sm space-y-2 font-body-sm text-[11px] text-on-surface-variant">
                <li className="flex items-start gap-2">
                  <Icon name="check" className="mt-0.5 text-[14px] text-secondary" />
                  <span>
                    <strong className="text-on-surface">HASIL_JSON</strong> — {stats.total} titik, {stats.lineCount} segmen,{' '}
                    {stats.areaCount} kawasan.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Icon name="check" className="mt-0.5 text-[14px] text-secondary" />
                  <span><strong className="text-on-surface">KML kawasan</strong> — validasi geometri dan timestamp survei.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Icon name="check" className="mt-0.5 text-[14px] text-secondary" />
                  <span>Basis data SQLite menyimpan titik gabungan lama dan baru.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Icon name="check" className="mt-0.5 text-[14px] text-secondary" />
                  <span>Basemap: Esri Light Gray Canvas, OpenStreetMap, dan Esri World Imagery.</span>
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg">
              <div className="flex items-center gap-space-xs">
                <Icon name="schedule" className="text-[20px] text-secondary" />
                <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Waktu Survei</h2>
              </div>
              <p className="mt-space-sm font-body-sm text-body-sm text-on-surface-variant">
                Rentang pencatatan data: <strong className="text-on-surface">{formatDay(stats.earliestSurvey)}</strong>.
                Timestamp titik baru diturunkan dari berkas KML per kawasan.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-space-md md:grid-cols-2">
          <div className="rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg">
            <div className="flex items-center gap-space-xs">
              <Icon name="info" className="text-[20px] text-on-surface" />
              <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Keterbatasan Data</h2>
            </div>
            <ul className="mt-space-sm space-y-2 font-body-sm text-[11px] text-on-surface-variant">
              <li className="flex gap-2"><span className="text-outline">•</span>Satu titik dapat memiliki hingga delapan foto dokumentasi.</li>
              <li className="flex gap-2"><span className="text-outline">•</span>Titik lama di luar kawasan baru belum memiliki nilai WI sehingga ditandai “Belum dinilai”.</li>
              <li className="flex gap-2"><span className="text-outline">•</span>Peta dasar memerlukan koneksi internet, sedangkan titik dan foto tersimpan lokal di server.</li>
              <li className="flex gap-2"><span className="text-outline">•</span>Koordinat hasil survei maupun input manual perlu divalidasi ulang sebelum dipakai untuk keputusan teknis.</li>
            </ul>
          </div>

          <div className="rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg">
            <div className="flex items-center gap-space-xs">
              <Icon name="terminal" className="text-[20px] text-secondary" />
              <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Teknis &amp; Reproduksi</h2>
            </div>
            <p className="mt-space-sm font-body-sm text-[11px] leading-relaxed text-on-surface-variant">
              Aplikasi dibangun dengan React 19, Vite, TypeScript, Tailwind CSS, dan Leaflet 1.9.
              Data walkability diproses menjadi GeoJSON + WebP, lalu digabung ke database SQLite
              melalui API Express. Penambahan, edit, dan hapus data dilakukan langsung dari web.
            </p>
            <div className="mt-space-sm space-y-1 rounded-lg bg-surface-container-low p-2 font-label-telemetry text-[10px] text-on-surface">
              <div><span className="text-on-surface-variant">$</span> npm run dev</div>
              <div><span className="text-on-surface-variant">$</span> npm run build</div>
              <div><span className="text-on-surface-variant">$</span> npm run start</div>
            </div>
            <div className="mt-space-md flex flex-wrap gap-space-xs">
              {isAdmin && (
                <Link
                  to="/tambah"
                  className="inline-flex items-center gap-1.5 rounded bg-primary px-3 py-2 font-body-sm text-[12px] font-semibold text-on-primary transition-colors hover:bg-primary-container"
                >
                  <Icon name="add_location_alt" className="text-[16px]" />
                  Tambah Data
                </Link>
              )}
              <Link
                to="/peta"
                className="inline-flex items-center gap-1.5 rounded border border-surface-container-high px-3 py-2 font-body-sm text-[12px] font-semibold text-on-surface transition-colors hover:bg-surface-container"
              >
                <Icon name="map" className="text-[16px]" />
                Jelajahi Peta
              </Link>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg">
          <div className="mb-space-md flex flex-col justify-between gap-space-xs sm:flex-row sm:items-center">
            <div className="flex items-center gap-space-xs">
              <Icon name="groups" className="text-[20px] text-secondary" />
              <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Tim Pengembang</h2>
            </div>
            <span className="rounded bg-surface-container px-2 py-0.5 font-label-telemetry text-[10px] text-on-surface-variant">
              {PROJECT_IDENTITY} · {PROJECT_SUBTITLE}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-space-sm sm:grid-cols-2 lg:grid-cols-4">
            {TEAM_MEMBERS.map((member) => (
              <div
                key={`${member.name}-${member.nim}`}
                className="flex items-start gap-space-sm rounded-lg border border-surface-container bg-surface-container-low/50 p-space-md"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container text-secondary">
                  <Icon name="person" className="text-[18px]" filled />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-headline-sm text-[13px] font-semibold text-on-surface">{member.name}</p>
                  <p className="font-label-telemetry text-[11px] font-medium text-secondary">NIM {member.nim}</p>
                  <p className="mt-0.5 font-body-sm text-[11px] text-on-surface-variant">{member.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
