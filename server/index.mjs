import express from 'express'
import multer from 'multer'
import sharp from 'sharp'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { copyFileSync, existsSync, mkdirSync, readFileSync, unlinkSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dataDir = path.join(rootDir, 'data')
const uploadsDir = path.join(dataDir, 'uploads')
const thumbsDir = path.join(uploadsDir, 'thumbs')
const distDir = path.join(rootDir, 'dist')
const legacySeedFile = path.join(rootDir, 'public', 'data', 'survey.geojson')
const pointSeedFile = path.join(rootDir, 'public', 'data', 'walkability-points.geojson')
const areaSeedFile = path.join(rootDir, 'public', 'data', 'walkability-areas.geojson')
const dbPath = path.join(dataDir, 'geosurvei.db')
const port = Number(process.env.PORT ?? 3001)
const host = process.env.HOST ?? (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1')
const ADMIN_USERNAME = (process.env.ADMIN_USERNAME ?? 'admin').trim()
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'geosurvei2026'
const AUTH_SECRET =
  process.env.AUTH_SECRET ??
  createHmac('sha256', 'geosurvei-pekanbaru-auth').update(`${ADMIN_USERNAME}:${ADMIN_PASSWORD}`).digest('hex')
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000
const CORS_ORIGIN = (process.env.CORS_ORIGIN ?? '').trim()

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a ?? ''), 'utf8')
  const bufB = Buffer.from(String(b ?? ''), 'utf8')
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

function signToken(username) {
  const payload = Buffer.from(
    JSON.stringify({ sub: username, exp: Date.now() + TOKEN_TTL_MS }),
    'utf8',
  ).toString('base64url')
  const sig = createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url')
  return { token: `${payload}.${sig}`, expiresAt: new Date(Date.now() + TOKEN_TTL_MS).toISOString() }
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payload, sig] = parts
  const expected = createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url')
  if (!safeEqual(sig, expected)) return null
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (!parsed?.sub || !parsed?.exp || Date.now() > Number(parsed.exp)) return null
    return { username: String(parsed.sub), exp: Number(parsed.exp) }
  } catch {
    return null
  }
}

function readBearerToken(request) {
  const header = String(request.headers.authorization ?? '')
  return header.startsWith('Bearer ') ? header.slice(7).trim() : ''
}

function requireAdmin(request, response, next) {
  const session = verifyToken(readBearerToken(request))
  if (!session) {
    response.status(401).json({ error: 'Akses ditolak. Silakan login sebagai admin terlebih dahulu.' })
    return
  }
  request.admin = session
  next()
}

mkdirSync(dataDir, { recursive: true })
mkdirSync(uploadsDir, { recursive: true })
mkdirSync(thumbsDir, { recursive: true })

const CATEGORY_META = {
  halte: { label: 'Halte Transit', prefix: 'HLT' },
  trotoar: { label: 'Trotoar', prefix: 'TRT' },
  zebra: { label: 'Zebra Cross', prefix: 'ZBR' },
  jembatan: { label: 'Jembatan Penyeberangan', prefix: 'JMB' },
  lainnya: { label: 'Lainnya', prefix: 'LNN' },
}

const CONDITION_KEYS = new Set(['Layak', 'Cukup', 'Tidak Layak', 'Belum dinilai'])

function readGeoJson(file) {
  if (!existsSync(file)) return { type: 'FeatureCollection', features: [] }
  return JSON.parse(readFileSync(file, 'utf8'))
}

const pointSeed = readGeoJson(pointSeedFile)
const areaSeed = readGeoJson(areaSeedFile)
const areaByKode = new Map(
  (areaSeed.features ?? []).map((feature) => [String(feature.properties?.kode ?? ''), feature.properties ?? {}]),
)

const db = new DatabaseSync(dbPath)
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS sites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    altitude REAL NOT NULL DEFAULT 0,
    description TEXT NOT NULL DEFAULT '',
    timestamp TEXT NOT NULL,
    photo TEXT NOT NULL DEFAULT '',
    thumb TEXT NOT NULL DEFAULT '',
    source_photo TEXT NOT NULL DEFAULT '',
    is_custom INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_sites_category ON sites(category);
  CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`)

const columns = new Set(db.prepare('PRAGMA table_info(sites)').all().map((column) => column.name))
function addColumn(name, definition) {
  if (columns.has(name)) return
  db.exec(`ALTER TABLE sites ADD COLUMN ${definition}`)
  columns.add(name)
}

addColumn('kawasan_kode', "kawasan_kode TEXT NOT NULL DEFAULT ''")
addColumn('kondisi', "kondisi TEXT NOT NULL DEFAULT 'Belum dinilai'")
addColumn('nilai_wi', 'nilai_wi INTEGER NOT NULL DEFAULT 0')
addColumn('kelas_wi', "kelas_wi TEXT NOT NULL DEFAULT ''")
addColumn('k1', 'k1 INTEGER NOT NULL DEFAULT 0')
addColumn('k2', 'k2 INTEGER NOT NULL DEFAULT 0')
addColumn('k3', 'k3 INTEGER NOT NULL DEFAULT 0')
addColumn('k4', 'k4 INTEGER NOT NULL DEFAULT 0')
addColumn('total', 'total INTEGER NOT NULL DEFAULT 0')
addColumn('photos', "photos TEXT NOT NULL DEFAULT '[]'")
addColumn('dataset', "dataset TEXT NOT NULL DEFAULT 'legacy'")

function normalizeName(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

const IGNORED_NAME_WORDS = new Set([
  'halte',
  'jembatan',
  'penyeberangan',
  'zebra',
  'cross',
  'trotoar',
  'kawasan',
  'kode',
  'titik',
])

function nameWords(value) {
  return new Set(normalizeName(value).split(' ').filter((word) => word && !IGNORED_NAME_WORDS.has(word)))
}

function nameSimilarity(first, second) {
  const a = nameWords(first)
  const b = nameWords(second)
  if (!a.size || !b.size) return 0
  let matches = 0
  for (const word of a) if (b.has(word)) matches += 1
  return matches / Math.min(a.size, b.size)
}

function distanceMeters(lat1, lng1, lat2, lng2) {
  const radius = 6371000
  const toRad = (value) => (value * Math.PI) / 180
  const phi1 = toRad(lat1)
  const phi2 = toRad(lat2)
  const deltaPhi = toRad(lat2 - lat1)
  const deltaLambda = toRad(lng2 - lng1)
  const a = Math.sin(deltaPhi / 2) ** 2 + Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) ** 2
  return 2 * radius * Math.asin(Math.sqrt(a))
}

function pointInRing(longitude, latitude, ring) {
  let inside = false
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    const [xi, yi] = ring[index]
    const [xj, yj] = ring[previous]
    const intersects = yi > latitude !== yj > latitude && longitude < ((xj - xi) * (latitude - yi)) / (yj - yi) + xi
    if (intersects) inside = !inside
  }
  return inside
}

function areaForPoint(longitude, latitude) {
  for (const feature of areaSeed.features ?? []) {
    const geometry = feature.geometry
    if (!geometry) continue
    const rings = geometry.type === 'Polygon' ? [geometry.coordinates[0]] : geometry.coordinates.map((polygon) => polygon[0])
    if (rings.some((ring) => ring && pointInRing(longitude, latitude, ring))) {
      return feature.properties?.kode ?? ''
    }
  }
  return ''
}

function parsePhotos(value) {
  if (Array.isArray(value)) return value.filter((photo) => photo && photo.photo)
  try {
    const parsed = JSON.parse(value ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((photo) => photo && photo.photo) : []
  } catch {
    return []
  }
}

function photosForRow(row) {
  const photos = parsePhotos(row.photos)
  if (photos.length) return photos
  if (!row.photo) return []
  return [{ photo: row.photo, thumb: row.thumb, sourcePhoto: row.source_photo }]
}

function firstPhoto(photos) {
  return photos[0] ?? { photo: '', thumb: '', sourcePhoto: '' }
}

const legacyKey = db.prepare("SELECT value FROM app_meta WHERE key = 'seeded_from_kmz'").get()
const countRow = db.prepare('SELECT COUNT(*) AS total FROM sites').get()
if (!legacyKey && Number(countRow.total) === 0 && existsSync(legacySeedFile)) {
  const seed = readGeoJson(legacySeedFile)
  const insert = db.prepare(`
    INSERT INTO sites (
      code, name, category, latitude, longitude, altitude, description, timestamp,
      photo, thumb, source_photo, is_custom, created_at, updated_at, dataset
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'legacy')
  `)
  const now = new Date().toISOString()
  for (const feature of seed.features ?? []) {
    const properties = feature.properties ?? {}
    if (!CATEGORY_META[properties.category]) continue
    const [longitude, latitude, altitude] = feature.geometry?.coordinates ?? []
    insert.run(
      properties.id ?? feature.id,
      properties.name ?? 'Tanpa nama',
      properties.category,
      Number(latitude) || 0,
      Number(longitude) || 0,
      Number(altitude) || 0,
      properties.description ?? '',
      properties.timestamp ?? now,
      properties.photo ?? '',
      properties.thumb ?? '',
      properties.sourcePhoto ?? '',
      now,
      now,
    )
  }
  db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded_from_kmz', ?)").run(now)
  console.log(`Database lama diisi: ${seed.features?.length ?? 0} titik.`)
} else if (!legacyKey) {
  db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded_from_kmz', 'skipped')").run()
}

const walkabilityKey = db.prepare("SELECT value FROM app_meta WHERE key = 'seeded_walkability_v1'").get()
if (!walkabilityKey) {
  try {
    if (existsSync(dbPath)) {
      db.exec('PRAGMA wal_checkpoint(TRUNCATE);')
      copyFileSync(dbPath, path.join(dataDir, `geosurvei.backup-walkability-${Date.now()}.db`))
    }
  } catch (error) {
    console.warn('Backup database dilewati:', error.message)
  }

  db.prepare("DELETE FROM sites WHERE category = 'jalur' AND is_custom = 0").run()

  const legacyRows = db
    .prepare("SELECT * FROM sites WHERE is_custom = 0 AND dataset <> 'walkability'")
    .all()
  const updateLegacy = db.prepare(`
    UPDATE sites
    SET dataset = 'legacy', kondisi = ?, kawasan_kode = ?, nilai_wi = ?, kelas_wi = ?, photos = ?, total = ?
    WHERE code = ?
  `)
  for (const row of legacyRows) {
    if (!CATEGORY_META[row.category]) {
      db.prepare('DELETE FROM sites WHERE code = ?').run(row.code)
      continue
    }
    const kawasanKode = areaForPoint(row.longitude, row.latitude)
    const area = areaByKode.get(kawasanKode)
    const photos = photosForRow(row)
    updateLegacy.run(
      'Belum dinilai',
      kawasanKode,
      Number(area?.nilaiWi) || 0,
      area?.kelas ?? '',
      JSON.stringify(photos),
      0,
      row.code,
    )
  }

  const dedupe = db.prepare("DELETE FROM sites WHERE code = ? AND is_custom = 0 AND dataset = 'legacy'")
  for (const feature of pointSeed.features ?? []) {
    const properties = feature.properties ?? {}
    const [longitude, latitude] = feature.geometry?.coordinates ?? []
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) continue
    for (const row of legacyRows) {
      if (row.category !== properties.category) continue
      const distance = distanceMeters(latitude, longitude, row.latitude, row.longitude)
      if (distance < 40 && nameSimilarity(properties.name, row.name) >= 0.34) {
        dedupe.run(row.code)
      }
    }
  }

  const insert = db.prepare(`
    INSERT INTO sites (
      code, name, category, latitude, longitude, altitude, description, timestamp,
      photo, thumb, source_photo, is_custom, created_at, updated_at,
      kawasan_kode, kondisi, nilai_wi, kelas_wi, k1, k2, k3, k4, total, photos, dataset
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'walkability')
  `)
  const now = new Date().toISOString()
  let inserted = 0
  for (const feature of pointSeed.features ?? []) {
    const properties = feature.properties ?? {}
    if (!CATEGORY_META[properties.category]) continue
    const code = String(properties.id ?? feature.id)
    if (db.prepare('SELECT code FROM sites WHERE code = ?').get(code)) continue
    const [longitude, latitude] = feature.geometry?.coordinates ?? []
    const photos = Array.isArray(properties.photos) ? properties.photos : []
    const photo = firstPhoto(photos)
    insert.run(
      code,
      properties.name ?? 'Tanpa nama',
      properties.category,
      Number(latitude) || 0,
      Number(longitude) || 0,
      Number(properties.altitude) || 0,
      properties.description ?? '',
      properties.timestamp ?? now,
      photo.photo ?? '',
      photo.thumb ?? '',
      photo.sourcePhoto ?? '',
      now,
      now,
      properties.kawasanKode ?? '',
      properties.kondisi ?? 'Belum dinilai',
      Number(properties.nilaiWi) || 0,
      properties.kelasWi ?? '',
      Number(properties.skor?.k1) || 0,
      Number(properties.skor?.k2) || 0,
      Number(properties.skor?.k3) || 0,
      Number(properties.skor?.k4) || 0,
      Number(properties.total) || 0,
      JSON.stringify(photos),
    )
    inserted += 1
  }
  db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded_walkability_v1', ?)").run(now)
  console.log(`Data walkability baru ditambahkan: ${inserted} titik.`)
}

const toFeature = (row) => {
  const photos = photosForRow(row)
  const photo = firstPhoto(photos)
  const area = areaByKode.get(row.kawasan_kode)
  return {
    type: 'Feature',
    id: row.code,
    geometry: {
      type: 'Point',
      coordinates: [row.longitude, row.latitude, row.altitude],
    },
    properties: {
      id: row.code,
      name: row.name,
      category: row.category,
      categoryLabel: CATEGORY_META[row.category]?.label ?? row.category,
      kode: row.kawasan_kode,
      kawasanKode: row.kawasan_kode,
      kawasan: area?.name ?? (row.kawasan_kode === 'LUAR' ? 'Luar kawasan' : ''),
      kondisi: row.kondisi,
      nilaiWi: Number(area?.nilaiWi) || Number(row.nilai_wi) || 0,
      kelasWi: area?.kelas || row.kelas_wi || '',
      skor: {
        k1: Number(row.k1) || 0,
        k2: Number(row.k2) || 0,
        k3: Number(row.k3) || 0,
        k4: Number(row.k4) || 0,
      },
      total: Number(row.total) || 0,
      photo: photo.photo ?? '',
      thumb: photo.thumb ?? '',
      sourcePhoto: photo.sourcePhoto ?? '',
      photos,
      timestamp: row.timestamp,
      altitude: row.altitude,
      description: row.description,
      dataset: row.dataset,
      isCustom: Boolean(row.is_custom),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    },
  }
}

const collection = () => ({
  type: 'FeatureCollection',
  name: 'Walkability Pekanbaru',
  generatedAt: new Date().toISOString(),
  features: db.prepare('SELECT * FROM sites ORDER BY id ASC').all().map(toFeature),
})

function nextCode(category) {
  const prefix = CATEGORY_META[category].prefix
  const rows = db.prepare('SELECT code FROM sites WHERE code LIKE ?').all(`${prefix}-%`)
  let highest = 0
  for (const row of rows) {
    const match = /-(\d+)$/.exec(row.code)
    if (match) highest = Math.max(highest, Number(match[1]))
  }
  return `${prefix}-${String(highest + 1).padStart(2, '0')}`
}

function slugify(value) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .slice(0, 60) || 'titik-survei'
}

async function savePhoto(buffer, name, originalName) {
  const fileName = `${slugify(name)}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.webp`
  await sharp(buffer)
    .rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(path.join(uploadsDir, fileName))
  await sharp(buffer)
    .rotate()
    .resize({ width: 520, height: 520, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 76 })
    .toFile(path.join(thumbsDir, fileName))
  return {
    photo: `/uploads/${fileName}`,
    thumb: `/uploads/thumbs/${fileName}`,
    sourcePhoto: originalName ?? '',
  }
}

function removeUploaded(photo, thumb) {
  for (const value of [photo, thumb]) {
    if (!value || !value.startsWith('/uploads/')) continue
    const relative = value.replace(/^\/uploads\//, '')
    const target = path.join(uploadsDir, relative)
    if (!target.startsWith(uploadsDir)) continue
    try {
      if (existsSync(target)) unlinkSync(target)
    } catch {
      // Abaikan kegagalan hapus file agar data database tetap konsisten.
    }
  }
}

function removeUploadedList(photos) {
  for (const photo of photos) removeUploaded(photo.photo, photo.thumb)
}

function readPayload(body) {
  const name = String(body.name ?? '').trim()
  const category = String(body.category ?? '')
  const latitude = Number(body.latitude)
  const longitude = Number(body.longitude)
  const altitude = body.altitude === '' || body.altitude == null ? 0 : Number(body.altitude)
  const description = String(body.description ?? '').trim()
  const timestamp = body.timestamp ? new Date(String(body.timestamp)) : new Date()
  const kawasanKode = String(body.kawasanKode ?? body.kawasan ?? '').trim().toUpperCase()
  const kondisi = String(body.kondisi ?? 'Cukup')
  const k1 = Number(body.k1 ?? 0)
  const k2 = Number(body.k2 ?? 0)
  const k3 = Number(body.k3 ?? 0)
  const k4 = Number(body.k4 ?? 0)
  const total = Number(body.total ?? 0) || k1 + k2 + k3 + k4
  const area = areaByKode.get(kawasanKode)

  if (!name) throw new Error('Nama fasilitas wajib diisi.')
  if (!CATEGORY_META[category]) throw new Error('Kategori tidak valid.')
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw new Error('Latitude harus berupa angka antara -90 dan 90.')
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error('Longitude harus berupa angka antara -180 dan 180.')
  }
  if (!Number.isFinite(altitude)) throw new Error('Elevasi harus berupa angka.')
  if (Number.isNaN(timestamp.getTime())) throw new Error('Waktu survei tidak valid.')
  if (kawasanKode && kawasanKode !== 'LUAR' && !areaByKode.has(kawasanKode)) {
    throw new Error('Kawasan tidak valid.')
  }
  if (!CONDITION_KEYS.has(kondisi)) throw new Error('Kondisi tidak valid.')
  for (const score of [k1, k2, k3, k4]) {
    if (!Number.isInteger(score) || score < 0 || score > 5) throw new Error('Skor penilaian harus 0-5.')
  }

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

const app = express()
app.disable('x-powered-by')
app.use((request, response, next) => {
  if (CORS_ORIGIN) {
    response.setHeader('Access-Control-Allow-Origin', CORS_ORIGIN)
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    if (request.method === 'OPTIONS') {
      response.status(204).end()
      return
    }
  }
  next()
})
app.use(express.json({ limit: '2mb' }))
app.use('/uploads', express.static(uploadsDir, { maxAge: '7d' }))

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 8 },
  fileFilter: (_request, file, callback) => {
    if (!file.mimetype.startsWith('image/')) {
      callback(new Error('Berkas foto harus berupa gambar.'))
      return
    }
    callback(null, true)
  },
})

const asyncRoute = (handler) => (request, response, next) => {
  Promise.resolve(handler(request, response, next)).catch(next)
}

app.get('/api/health', (_request, response) => {
  const total = db.prepare('SELECT COUNT(*) AS total FROM sites').get()
  response.json({ ok: true, total: Number(total.total) })
})

app.post('/api/auth/login', (request, response) => {
  const username = String(request.body?.username ?? '').trim()
  const password = String(request.body?.password ?? '')
  if (!username || !password) {
    response.status(400).json({ error: 'Username dan password wajib diisi.' })
    return
  }
  if (!safeEqual(username, ADMIN_USERNAME) || !safeEqual(password, ADMIN_PASSWORD)) {
    response.status(401).json({ error: 'Username atau password salah.' })
    return
  }
  const { token, expiresAt } = signToken(ADMIN_USERNAME)
  response.json({ token, username: ADMIN_USERNAME, expiresAt })
})

app.get('/api/auth/me', (request, response) => {
  const session = verifyToken(readBearerToken(request))
  if (!session) {
    response.status(401).json({ authenticated: false })
    return
  }
  response.json({ authenticated: true, username: session.username })
})

app.get('/api/sites', (_request, response) => {
  response.json(collection())
})

app.get('/api/sites/:code', (request, response) => {
  const row = db.prepare('SELECT * FROM sites WHERE code = ?').get(request.params.code)
  if (!row) {
    response.status(404).json({ error: 'Data survei tidak ditemukan.' })
    return
  }
  response.json(toFeature(row))
})

app.post('/api/sites', requireAdmin, upload.array('photos', 8), asyncRoute(async (request, response) => {
  const payload = readPayload(request.body)
  const files = request.files ?? []
  const photoItems = await Promise.all(
    files.map((file) => savePhoto(file.buffer, payload.name, file.originalname)),
  )
  if (photoItems.length > 8) throw new Error('Maksimal 8 foto per titik.')

  const code = nextCode(payload.category)
  const now = new Date().toISOString()
  const photo = firstPhoto(photoItems)
  db.prepare(`
    INSERT INTO sites (
      code, name, category, latitude, longitude, altitude, description, timestamp,
      photo, thumb, source_photo, is_custom, created_at, updated_at,
      kawasan_kode, kondisi, nilai_wi, kelas_wi, k1, k2, k3, k4, total, photos, dataset
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'custom')
  `).run(
    code,
    payload.name,
    payload.category,
    payload.latitude,
    payload.longitude,
    payload.altitude,
    payload.description,
    payload.timestamp,
    photo.photo,
    photo.thumb,
    photo.sourcePhoto,
    now,
    now,
    payload.kawasanKode,
    payload.kondisi,
    payload.nilaiWi,
    payload.kelasWi,
    payload.k1,
    payload.k2,
    payload.k3,
    payload.k4,
    payload.total,
    JSON.stringify(photoItems),
  )

  const row = db.prepare('SELECT * FROM sites WHERE code = ?').get(code)
  response.status(201).json(toFeature(row))
}))

app.put('/api/sites/:code', requireAdmin, upload.array('photos', 8), asyncRoute(async (request, response) => {
  const existing = db.prepare('SELECT * FROM sites WHERE code = ?').get(request.params.code)
  if (!existing) {
    response.status(404).json({ error: 'Data survei tidak ditemukan.' })
    return
  }

  const payload = readPayload(request.body)
  const files = request.files ?? []
  const previousPhotos = photosForRow(existing)
  let keptPhotos = previousPhotos
  if (String(request.body.removePhotos) === 'true') {
    keptPhotos = []
    removeUploadedList(previousPhotos)
  } else if (request.body.existingPhotos != null) {
    try {
      const parsed = JSON.parse(String(request.body.existingPhotos))
      if (Array.isArray(parsed)) {
        keptPhotos = parsed.filter((photo) => photo && photo.photo)
      }
    } catch {
      throw new Error('Daftar foto lama tidak valid.')
    }
    const removed = previousPhotos.filter(
      (photo) => !keptPhotos.some((kept) => kept.photo === photo.photo),
    )
    removeUploadedList(removed)
  }

  const photos = await Promise.all(
    files.map((file) => savePhoto(file.buffer, payload.name, file.originalname)),
  )
  const allPhotos = [...keptPhotos, ...photos]
  if (allPhotos.length > 8) {
    removeUploadedList(photos)
    throw new Error('Maksimal 8 foto per titik.')
  }
  const photo = firstPhoto(allPhotos)

  db.prepare(`
    UPDATE sites
    SET name = ?, category = ?, latitude = ?, longitude = ?, altitude = ?, description = ?, timestamp = ?,
        photo = ?, thumb = ?, source_photo = ?, kawasan_kode = ?, kondisi = ?, nilai_wi = ?, kelas_wi = ?,
        k1 = ?, k2 = ?, k3 = ?, k4 = ?, total = ?, photos = ?, updated_at = ?
    WHERE code = ?
  `).run(
    payload.name,
    payload.category,
    payload.latitude,
    payload.longitude,
    payload.altitude,
    payload.description,
    payload.timestamp,
    photo.photo,
    photo.thumb,
    photo.sourcePhoto,
    payload.kawasanKode,
    payload.kondisi,
    payload.nilaiWi,
    payload.kelasWi,
    payload.k1,
    payload.k2,
    payload.k3,
    payload.k4,
    payload.total,
    JSON.stringify(allPhotos),
    new Date().toISOString(),
    existing.code,
  )

  const row = db.prepare('SELECT * FROM sites WHERE code = ?').get(existing.code)
  response.json(toFeature(row))
}))

app.delete('/api/sites/:code', requireAdmin, (request, response) => {
  const existing = db.prepare('SELECT * FROM sites WHERE code = ?').get(request.params.code)
  if (!existing) {
    response.status(404).json({ error: 'Data survei tidak ditemukan.' })
    return
  }
  db.prepare('DELETE FROM sites WHERE code = ?').run(existing.code)
  removeUploadedList(photosForRow(existing))
  response.json({ ok: true })
})

if (existsSync(distDir)) {
  app.use(express.static(distDir))
  app.use((request, response, next) => {
    if (request.method !== 'GET' || request.path.startsWith('/api') || request.path.startsWith('/uploads')) {
      next()
      return
    }
    response.sendFile(path.join(distDir, 'index.html'))
  })
}

app.use((error, _request, response, _next) => {
  console.error(error)
  const status = error instanceof multer.MulterError ? 400 : 500
  response.status(status).json({ error: error.message || 'Terjadi kesalahan pada server.' })
})

app.listen(port, host, () => {
  console.log(`Walkability API berjalan di http://${host}:${port}`)
  console.log(`Database SQLite: ${dbPath}`)
})
