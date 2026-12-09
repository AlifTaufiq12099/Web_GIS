import { Link } from 'react-router-dom'
import { CategoryIcon } from '../components/ui/CategoryIcon'
import { Icon } from '../components/ui/Icon'
import { useAuth } from '../data/auth'
import {
  CATEGORY_KEYS,
  CATEGORY_META,
  WI_CLASS_KEYS,
  WI_CLASS_META,
  formatDay,
  useSurveyData,
} from '../data/survey'
import { PROJECT_IDENTITY, PROJECT_SUBTITLE, TEAM_MEMBERS } from '../data/team'

const STEPS = [
  {
    icon: 'folder_zip',
    title: 'Pengumpulan Data',
    body: 'Survei lapangan mencatat koordinat fasilitas pejalan kaki, jalur pedestrian, batas kawasan, dan foto dokumentasi.',
  },
  {
    icon: 'schema',
    title: 'Normalisasi Geospasial',
    body: 'Titik fasilitas, 14 segmen pedestrian, dan 5 poligon kawasan walkability dinormalisasi ke GeoJSON WGS 84 (EPSG:4326).',
  },
  {
    icon: 'image',
    title: 'Optimasi Foto',
    body: 'Foto lapangan dikonversi ke format WebP (1600px) beserta thumbnail (520px) agar ringan saat dibuka di peta.',
  },
  {
    icon: 'publish',
    title: 'Publikasi WebGIS',
    body: 'Data disajikan secara interaktif dengan React + Leaflet serta penyimpanan permanen di Supabase untuk pembaruan admin.',
  },
]

const WI_PARAMETERS = [
  { code: 'P1', name: 'Konflik jalur pejalan kaki', weight: 15, desc: 'Tingkat gangguan atau konflik antara pejalan kaki dan kendaraan bermotor.' },
  { code: 'P2', name: 'Ketersediaan jalur pejalan kaki', weight: 25, desc: 'Keberadaan, kontinuitas, dan kelayakan jalur pedestrian mengikuti pedoman penilaian (skor 4 = jalur ada dan terawat).' },
  { code: 'P3', name: 'Ketersediaan penyeberangan', weight: 10, desc: 'Jarak rata-rata antar penyeberangan (panjang jalur ÷ jumlah penyeberangan).' },
  { code: 'P4', name: 'Keselamatan penyeberangan', weight: 10, desc: 'Visibilitas marka, rambu, dan tingkat keselamatan saat menyeberang.' },
  { code: 'P5', name: 'Perilaku pengendara', weight: 5, desc: 'Kepatuhan pengendara memberi prioritas kepada pejalan kaki.' },
  { code: 'P6', name: 'Fasilitas pendukung', weight: 10, desc: 'Kelengkapan penerangan, tempat duduk, peneduh, dan papan informasi.' },
  { code: 'P7', name: 'Infrastruktur disabilitas', weight: 10, desc: 'Ketersediaan ubin pemandu (guiding block), ramp, dan akses ramah difabel.' },
  { code: 'P8', name: 'Hambatan jalur', weight: 10, desc: 'Kebebasan jalur dari parkir liar, PKL, tiang, atau kerusakan permukaan.' },
  { code: 'P9', name: 'Keamanan', weight: 5, desc: 'Rasa aman pejalan kaki dari potensi gangguan atau kejahatan di sekitar jalur.' },
]

const RUBRIC_K = [
  { code: 'K1', name: 'Kondisi Utama', max: 2, desc: 'Kualitas fisik utama permukaan/struktur fasilitas (0 = rusak berat, 1 = cukup, 2 = baik).' },
  { code: 'K2', name: 'Kelengkapan', max: 1, desc: 'Ketersediaan komponen pendukung fasilitas (rambu, marka, atap/dudukan halte).' },
  { code: 'K3', name: 'Bebas Hambatan', max: 1, desc: 'Jalur/area fasilitas bersih dari halangan fisik atau parkir liar.' },
  { code: 'K4', name: 'Ubin Pemandu', max: 1, desc: 'Ketersediaan guiding block / aksesibilitas untuk penyandang disabilitas.' },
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
            <span>{PROJECT_IDENTITY.toUpperCase()} // DOKUMENTASI &amp; METODOLOGI</span>
          </div>
          <h1 className="max-w-3xl font-headline-xl text-headline-xl font-bold tracking-tight text-on-surface">
            Tentang &amp; Metodologi
          </h1>
          <p className="max-w-3xl font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
            GeoSurvei adalah portal Sistem Informasi Geografis untuk membaca, memfilter, dan
            mengunduh hasil survei fasilitas pejalan kaki serta evaluasi Walkability Index pada lima
            kawasan prioritas di Kota Pekanbaru.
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
          <div className="mb-space-md flex flex-col justify-between gap-space-xs sm:flex-row sm:items-center">
            <div className="flex items-center gap-space-xs">
              <Icon name="calculate" className="text-[20px] text-secondary" />
              <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                Rumus, 9 Parameter &amp; Bobot Walkability Index (WI)
              </h2>
            </div>
            <span className="rounded bg-surface-container px-2 py-0.5 font-label-telemetry text-[10px] text-on-surface-variant">
              Total Bobot = 100 · Skala 0–100
            </span>
          </div>

          <div className="mb-space-md grid grid-cols-1 gap-space-md lg:grid-cols-3">
            <div className="rounded-lg border border-secondary/30 bg-secondary-container/25 p-space-md lg:col-span-2">
              <span className="font-label-telemetry text-[10px] font-semibold uppercase tracking-wider text-secondary">
                Rumus Perhitungan Walkability Index
              </span>
              <p className="mt-1 font-label-spatial text-[14px] font-semibold text-on-surface">
                WI = Σ (pᵢ / 5 × wᵢ) &nbsp;untuk i = 1 sampai 9
              </p>
              <p className="mt-1 font-body-sm text-[11px] leading-relaxed text-on-surface-variant">
                Setiap parameter <strong className="text-on-surface">pᵢ</strong> dinilai pada skala{' '}
                <strong className="text-on-surface">1–5</strong>, lalu dinormalisasi terhadap skor maksimum 5 dan
                dikalikan bobot <strong className="text-on-surface">wᵢ</strong> (jumlah seluruh bobot = 100) sehingga
                menghasilkan skor akhir WI pada rentang <strong className="text-on-surface">0–100</strong>.
              </p>
            </div>
            <div className="rounded-lg border border-surface-container bg-surface-container-low/60 p-space-md">
              <span className="font-label-telemetry text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Klasifikasi Kelas WI
              </span>
              <ul className="mt-1.5 space-y-1 font-label-telemetry text-[11px]">
                <li className="flex items-center justify-between text-[#15803d]">
                  <span className="font-semibold">Tinggi</span>
                  <span>WI &gt; 70</span>
                </li>
                <li className="flex items-center justify-between text-[#b45309]">
                  <span className="font-semibold">Sedang</span>
                  <span>50 ≤ WI ≤ 70</span>
                </li>
                <li className="flex items-center justify-between text-[#b91c1c]">
                  <span className="font-semibold">Rendah</span>
                  <span>WI &lt; 50</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-surface-container">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-surface-container bg-surface-container-low font-label-telemetry text-[10px] uppercase tracking-wider text-on-surface-variant">
                  <th className="px-space-md py-space-sm">Kode</th>
                  <th className="px-space-md py-space-sm">Parameter</th>
                  <th className="px-space-md py-space-sm">Keterangan Penilaian</th>
                  <th className="px-space-md py-space-sm text-right">Bobot (wᵢ)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container/70 font-body-sm text-[12px] text-on-surface">
                {WI_PARAMETERS.map((param) => (
                  <tr key={param.code} className="hover:bg-surface-container-low/40">
                    <td className="px-space-md py-space-xs font-label-telemetry text-[11px] font-semibold text-secondary">
                      {param.code}
                    </td>
                    <td className="px-space-md py-space-xs font-medium text-on-surface">{param.name}</td>
                    <td className="px-space-md py-space-xs text-[11px] text-on-surface-variant">{param.desc}</td>
                    <td className="px-space-md py-space-xs text-right font-label-telemetry font-semibold text-on-surface">
                      {param.weight}%
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-surface-container bg-surface-container-low/70 font-label-telemetry text-[11px] font-semibold text-on-surface">
                  <td colSpan={3} className="px-space-md py-space-xs">
                    Total Bobot 9 Parameter
                  </td>
                  <td className="px-space-md py-space-xs text-right text-secondary">100%</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="mt-space-md rounded-lg border border-surface-container bg-surface-container-low/50 p-space-md">
            <div className="mb-space-xs flex items-center justify-between">
              <span className="font-label-telemetry text-[10px] font-semibold uppercase tracking-wider text-on-surface">
                Rubrik Penilaian Fasilitas (K1–K4)
              </span>
              <span className="font-label-telemetry text-[10px] text-secondary">Total Maksimum = 5</span>
            </div>
            <div className="grid grid-cols-1 gap-space-xs sm:grid-cols-2 lg:grid-cols-4">
              {RUBRIC_K.map((item) => (
                <div key={item.code} className="rounded border border-surface-container bg-surface-container-lowest p-space-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-label-telemetry text-[11px] font-bold text-secondary">{item.code}</span>
                    <span className="rounded bg-surface-container px-1.5 py-0.5 font-label-telemetry text-[9px] text-on-surface-variant">
                      maks {item.max}
                    </span>
                  </div>
                  <p className="mt-1 font-headline-sm text-[12px] font-semibold text-on-surface">{item.name}</p>
                  <p className="mt-0.5 font-body-sm text-[11px] text-on-surface-variant">{item.desc}</p>
                </div>
              ))}
            </div>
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
                <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Sebaran Kelas WI</h2>
              </div>
              <p className="mt-space-sm font-body-sm text-[11px] text-on-surface-variant">
                Distribusi 5 kawasan prioritas beserta jumlah titik fasilitas di masing-masing kelas WI.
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
                    <strong className="text-on-surface">Survei Lapangan GeoJSON</strong> — {stats.total} titik,{' '}
                    {stats.lineCount} segmen, {stats.areaCount} kawasan.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Icon name="check" className="mt-0.5 text-[14px] text-secondary" />
                  <span><strong className="text-on-surface">KML kawasan</strong> — validasi geometri dan waktu pencatatan survei.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Icon name="check" className="mt-0.5 text-[14px] text-secondary" />
                  <span>Basis data Supabase PostgreSQL &amp; Storage menyimpan pembaruan titik dan foto admin.</span>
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
                Pencatatan survei lapangan: <strong className="text-on-surface">{formatDay(stats.earliestSurvey)}</strong>.
                Timestamp titik diturunkan dari metadata survei dan berkas KML per kawasan.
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
              <li className="flex gap-2"><span className="text-outline">•</span>Satu titik dapat menyimpan hingga delapan foto dokumentasi lapangan.</li>
              <li className="flex gap-2"><span className="text-outline">•</span>Beberapa titik tidak memiliki jam pencatatan KML sehingga ditandai “Jam tidak tercatat”.</li>
              <li className="flex gap-2"><span className="text-outline">•</span>Peta dasar memerlukan koneksi internet untuk memuat tile basemap.</li>
              <li className="flex gap-2"><span className="text-outline">•</span>Koordinat survei lapangan bersifat indikatif dan perlu validasi teknis sebelum digunakan untuk perencanaan konstruksi.</li>
            </ul>
          </div>

          <div className="rounded-xl border border-surface-container-high/60 bg-surface-container-lowest p-space-lg">
            <div className="flex items-center gap-space-xs">
              <Icon name="terminal" className="text-[20px] text-secondary" />
              <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Arsitektur Teknis</h2>
            </div>
            <p className="mt-space-sm font-body-sm text-[11px] leading-relaxed text-on-surface-variant">
              Aplikasi dibangun dengan React 19, Vite, TypeScript, Tailwind CSS, dan Leaflet 1.9.
              Data walkability disimpan sebagai GeoJSON + WebP serta terintegrasi dengan Vercel
              Serverless API dan Supabase PostgreSQL untuk pengelolaan data terautentikasi oleh admin.
            </p>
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
