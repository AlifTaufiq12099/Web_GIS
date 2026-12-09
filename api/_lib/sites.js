import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import multer from 'multer'
import sharp from 'sharp'
import { removeStorageObjects, supabaseRest, uploadStorageObject } from './supabase.js'

const CATEGORY_META = {
  halte: { label: 'Halte Transit', prefix: 'HLT' },
  trotoar: { label: 'Trotoar', prefix: 'TRT' },
  zebra: { label: 'Zebra Cross', prefix: 'ZBR' },
  jembatan: { label: 'Jembatan Penyeberangan', prefix: 'JMB' },
  lainnya: { label: 'Lainnya', prefix: 'LNN' },
}

const CONDITION_KEYS = new Set(['Layak', 'Cukup', 'Tidak Layak', 'Belum dinilai'])

function readPublicGeoJson(filename) {
  const candidates = [
    path.join(process.cwd(), 'public', 'data', filename),
    path.join(process.cwd(), 'dist', 'data', filename),
  ]
  for (const file of candidates) {
    if (existsSync(file)) {
      return JSON.parse(readFileSync(file, 'utf8'))
    }
  }
  return { type: 'FeatureCollection', features: [] }
}

const areaSeed = readPublicGeoJson('walkability-areas.geojson')
const areaByKode = new Map(
  (areaSeed.features ?? []).map((feature) => [String(feature.properties?.kode ?? ''), feature.properties ?? {}]),
)

export function slugify(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'foto-survei'
}

export function photosForRow(row) {
  let list = []
  if (Array.isArray(row.photos)) {
    list = row.photos
  } else if (typeof row.photos === 'string') {
    try {
      const parsed = JSON.parse(row.photos || '[]')
      if (Array.isArray(parsed)) list = parsed
    } catch {
      list = []
    }
  }
  const clean = list.filter((item) => item && item.photo)
  if (!clean.length && row.photo) {
    return [{ photo: row.photo, thumb: row.thumb || row.photo, sourcePhoto: row.source_photo || '' }]
  }
  return clean
}

export function firstPhoto(list) {
  return list[0] ?? { photo: '', thumb: '', sourcePhoto: '' }
}

export function toFeature(row) {
  const meta = CATEGORY_META[row.category] ?? CATEGORY_META.lainnya
  const area = areaByKode.get(row.kawasan_kode || '')
  const photos = photosForRow(row)
  const primary = firstPhoto(photos)
  return {
    type: 'Feature',
    id: row.code,
    geometry: {
      type: 'Point',
      coordinates: [Number(row.longitude), Number(row.latitude)],
    },
    properties: {
      id: row.code,
      name: row.name,
      category: row.category in CATEGORY_META ? row.category : 'lainnya',
      categoryLabel: meta.label,
      description: row.description || '',
      altitude: Number(row.altitude) || 0,
      timestamp: row.timestamp || '',
      photo: primary.photo,
      thumb: primary.thumb,
      sourcePhoto: primary.sourcePhoto || '',
      photos,
      kawasanKode: row.kawasan_kode || '',
      kawasan: area?.name ?? 'Di luar kawasan',
      kondisi: CONDITION_KEYS.has(row.kondisi) ? row.kondisi : 'Belum dinilai',
      nilaiWi: Number(row.nilai_wi) || Number(area?.nilaiWi) || 0,
      kelasWi: row.kelas_wi || area?.kelas || '',
      skor: {
        k1: Number(row.k1) || 0,
        k2: Number(row.k2) || 0,
        k3: Number(row.k3) || 0,
        k4: Number(row.k4) || 0,
      },
      totalSkor: Number(row.total) || 0,
      dataset: row.dataset || (row.is_custom ? 'custom' : 'legacy'),
      isCustom: Boolean(row.is_custom),
    },
  }
}

export function readPayload(body) {
  const name = String(body?.name ?? '').trim()
  const category = String(body?.category ?? '').trim()
  const latitude = Number(body?.latitude)
  const longitude = Number(body?.longitude)
  const altitude = body?.altitude === '' || body?.altitude == null ? 0 : Number(body.altitude)
  const description = String(body?.description ?? '').trim()
  const kawasanKode = String(body?.kawasanKode ?? '').trim().toUpperCase()
  const kondisiRaw = String(body?.kondisi ?? 'Belum dinilai').trim()
  const kondisi = CONDITION_KEYS.has(kondisiRaw) ? kondisiRaw : 'Belum dinilai'
  const score = (key) => Math.max(0, Math.min(5, Number(body?.[key]) || 0))
  const k1 = score('k1')
  const k2 = score('k2')
  const k3 = score('k3')
  const k4 = score('k4')
  const total = k1 + k2 + k3 + k4
  const area = areaByKode.get(kawasanKode)
  const rawTimestamp = String(body?.timestamp ?? '').trim()
  const timestamp = rawTimestamp ? new Date(rawTimestamp) : new Date()

  if (!name) throw new Error('Nama fasilitas wajib diisi.')
  if (!(category in CATEGORY_META)) throw new Error('Kategori fasilitas tidak valid.')
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) throw new Error('Latitude tidak valid.')
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) throw new Error('Longitude tidak valid.')
  if (!Number.isFinite(altitude)) throw new Error('Elevasi harus berupa angka.')
  if (Number.isNaN(timestamp.getTime())) throw new Error('Format waktu survei tidak valid.')

  return {
    name,
    category,
    latitude,
    longitude,
    altitude,
    description,
    timestamp: timestamp.toISOString(),
    kawasanKode,
    kondisi,
    nilaiWi: Number(area?.nilaiWi) || 0,
    kelasWi: area?.kelas ?? '',
    k1,
    k2,
    k3,
    k4,
    total,
  }
}

export async function nextCodeForCategory(category) {
  const prefix = (CATEGORY_META[category] ?? CATEGORY_META.lainnya).prefix
  const rows = await supabaseRest(`sites?select=code&code=like.${encodeURIComponent(`${prefix}-%`)}`)
  let maxNumber = 0
  for (const row of rows ?? []) {
    const match = /-(\d+)$/.exec(String(row.code ?? ''))
    if (match) maxNumber = Math.max(maxNumber, Number(match[1]))
  }
  return `${prefix}-${String(maxNumber + 1).padStart(2, '0')}`
}

export async function savePhotoToSupabase(buffer, name, originalName) {
  const base = `${slugify(name)}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.webp`
  const [fullBuf, thumbBuf] = await Promise.all([
    sharp(buffer)
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer(),
    sharp(buffer)
      .rotate()
      .resize({ width: 520, height: 390, fit: 'cover', position: 'attention' })
      .webp({ quality: 78 })
      .toBuffer(),
  ])

  const [photo, thumb] = await Promise.all([
    uploadStorageObject(base, fullBuf, 'image/webp'),
    uploadStorageObject(`thumbs/${base}`, thumbBuf, 'image/webp'),
  ])

  return { photo, thumb, sourcePhoto: originalName || base }
}

export async function removeUploadedPhotos(list) {
  const urls = []
  for (const item of list ?? []) {
    if (item?.photo) urls.push(item.photo)
    if (item?.thumb) urls.push(item.thumb)
  }
  await removeStorageObjects(urls)
}

export async function ensureSeededSites() {
  const existing = await supabaseRest('sites?select=id&limit=1')
  if (Array.isArray(existing) && existing.length > 0) return

  const pointSeed = readPublicGeoJson('walkability-points.geojson')
  const features = pointSeed.features ?? []
  if (!features.length) return

  const now = new Date().toISOString()
  const rows = features.map((feature) => {
    const [lng, lat] = feature.geometry.coordinates
    const props = feature.properties ?? {}
    const photos = Array.isArray(props.photos) && props.photos.length
      ? props.photos
      : props.photo
        ? [{ photo: props.photo, thumb: props.thumb || props.photo, sourcePhoto: props.sourcePhoto || '' }]
        : []
    const primary = firstPhoto(photos)
    return {
      code: props.id,
      name: props.name,
      category: props.category in CATEGORY_META ? props.category : 'lainnya',
      latitude: Number(lat),
      longitude: Number(lng),
      altitude: Number(props.altitude) || 0,
      description: props.description || '',
      timestamp: props.timestamp || now,
      photo: primary.photo,
      thumb: primary.thumb,
      source_photo: primary.sourcePhoto || '',
      is_custom: props.isCustom ? 1 : 0,
      kawasan_kode: props.kawasanKode || '',
      kondisi: CONDITION_KEYS.has(props.kondisi) ? props.kondisi : 'Belum dinilai',
      nilai_wi: Number(props.nilaiWi) || 0,
      kelas_wi: props.kelasWi || '',
      k1: Number(props.skor?.k1) || 0,
      k2: Number(props.skor?.k2) || 0,
      k3: Number(props.skor?.k3) || 0,
      k4: Number(props.skor?.k4) || 0,
      total: Number(props.totalSkor) || 0,
      photos,
      dataset: props.dataset || 'walkability',
      created_at: now,
      updated_at: now,
    }
  })

  await supabaseRest('sites?on_conflict=code', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates' },
    body: JSON.stringify(rows),
  })
}

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Berkas foto harus berupa gambar.'))
      return
    }
    cb(null, true)
  },
}).array('photos', 8)

export function parseMultipart(req, res) {
  return new Promise((resolve, reject) => {
    uploadMiddleware(req, res, (err) => {
      if (err) reject(err)
      else resolve()
    })
  })
}
