import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import sharp from 'sharp'

const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const sourceDir = process.env.WALKABILITY_SRC
  ? path.resolve(process.env.WALKABILITY_SRC)
  : 'E:\\GIS\\SIG_ProjekUAS_K12-20261205T045017Z-1-001\\SIG_ProjekUAS_K12'
const jsonDir = path.join(sourceDir, 'HASIL_JSON')
const photoDir = path.join(sourceDir, 'Foto_Survei')
const kmlDir = path.join(sourceDir, 'KML')
const outDataDir = path.join(rootDir, 'public', 'data')
const outPhotoDir = path.join(rootDir, 'public', 'foto-survei')
const legacySeed = path.join(outDataDir, 'survey.geojson')

const CATEGORY_MAP = {
  Halte: { key: 'halte', label: 'Halte Transit', prefix: 'HLT' },
  Trotoar: { key: 'trotoar', label: 'Trotoar', prefix: 'TRT' },
  'Zebra Cross': { key: 'zebra', label: 'Zebra Cross', prefix: 'ZBR' },
  Jembatan: { key: 'jembatan', label: 'Jembatan Penyeberangan', prefix: 'JMB' },
  Lainnya: { key: 'lainnya', label: 'Lainnya', prefix: 'LNN' },
}

const DATE_FALLBACK = '2026-12-04T00:00:00+07:00'

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function normalize(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

function slugify(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .slice(0, 72) || 'foto'
}

function cleanCoord(coord) {
  if (!Array.isArray(coord) || coord.length < 2) return null
  const longitude = Number(coord[0])
  const latitude = Number(coord[1])
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null
  return [longitude, latitude]
}

function cleanLine(coordinates) {
  return (coordinates ?? [])
    .map(cleanCoord)
    .filter(Boolean)
}

function cleanPolygon(coordinates) {
  return (coordinates ?? [])
    .map((ring) => cleanLine(ring))
    .filter((ring) => ring.length >= 3)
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

function boundsCenter(coordinates) {
  const ring = coordinates[0] ?? []
  const longitudes = ring.map(([longitude]) => longitude)
  const latitudes = ring.map(([, latitude]) => latitude)
  return [
    (Math.min(...longitudes) + Math.max(...longitudes)) / 2,
    (Math.min(...latitudes) + Math.max(...latitudes)) / 2,
  ]
}

function readKmlTimestamps() {
  if (!fs.existsSync(kmlDir)) return []
  const records = []
  for (const fileName of fs.readdirSync(kmlDir)) {
    if (!fileName.toLowerCase().endsWith('.kml')) continue
    const text = fs.readFileSync(path.join(kmlDir, fileName), 'utf8')
    const blocks = text.match(/<Placemark>[\s\S]*?<\/Placemark>/g) ?? []
    for (const block of blocks) {
      const name = block.match(/<name>([\s\S]*?)<\/name>/)?.[1]?.trim() ?? ''
      const when = block.match(/<when>([\s\S]*?)<\/when>/)?.[1]?.trim() ?? ''
      const point = block.match(/<Point>[\s\S]*?<coordinates>([\s\S]*?)<\/coordinates>/)
      if (!name || !when) continue
      let coordinates = null
      if (point) {
        const values = point[1].split(',').map((value) => Number(value.trim()))
        if (Number.isFinite(values[0]) && Number.isFinite(values[1])) coordinates = [values[0], values[1]]
      }
      records.push({ name, when, coordinates })
    }
  }
  return records
}

function findTimestamp(records, name, longitude, latitude) {
  const wanted = normalize(name)
  const sameName = records.filter((record) => normalize(record.name) === wanted)
  if (!sameName.length) return DATE_FALLBACK
  const withPoint = sameName.filter((record) => record.coordinates)
  if (!withPoint.length) return sameName[0].when
  let best = withPoint[0]
  let bestDistance = Number.POSITIVE_INFINITY
  for (const record of withPoint) {
    const distance = distanceMeters(latitude, longitude, record.coordinates[1], record.coordinates[0])
    if (distance < bestDistance) {
      best = record
      bestDistance = distance
    }
  }
  return best.when
}

function buildPhotoIndex() {
  const files = new Map()
  if (!fs.existsSync(photoDir)) return files
  for (const folder of fs.readdirSync(photoDir)) {
    const directory = path.join(photoDir, folder)
    if (!fs.statSync(directory).isDirectory()) continue
    for (const fileName of fs.readdirSync(directory)) {
      if (!/\.(jpe?g|png|webp)$/i.test(fileName)) continue
      files.set(`${folder}/${fileName}`, path.join(directory, fileName))
    }
  }
  return files
}

function resolvePhoto(ref, files) {
  const normalized = ref.replace(/\\/g, '/').replace(/^\/+/, '')
  if (files.has(normalized)) return normalized
  const folder = path.posix.dirname(normalized)
  const fileName = path.posix.basename(normalized)
  const match = /^(.*?)(?: ([0-9]+))?(\.[^.]+)$/.exec(fileName)
  if (!match) return null
  const candidates = []
  if (match[2]) candidates.push(`${folder}/${match[1]} (${match[2]})${match[3]}`)
  candidates.push(`${folder}/${match[1]}${match[3]}`)
  for (const candidate of candidates) if (files.has(candidate)) return candidate
  return null
}

async function optimizePhoto(sourcePath, kode, baseName, usedNames) {
  const folder = kode.toLowerCase()
  const targetDir = path.join(outPhotoDir, folder)
  const thumbDir = path.join(targetDir, 'thumbs')
  fs.mkdirSync(targetDir, { recursive: true })
  fs.mkdirSync(thumbDir, { recursive: true })
  let fileName = `${slugify(baseName)}.webp`
  if (usedNames.has(`${folder}/${fileName}`)) {
    const hash = crypto.createHash('sha1').update(sourcePath).digest('hex').slice(0, 6)
    fileName = `${slugify(baseName)}-${hash}.webp`
  }
  usedNames.add(`${folder}/${fileName}`)
  await sharp(sourcePath)
    .rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(path.join(targetDir, fileName))
  await sharp(sourcePath)
    .rotate()
    .resize({ width: 520, height: 520, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 76 })
    .toFile(path.join(thumbDir, fileName))
  return {
    photo: `/foto-survei/${folder}/${fileName}`,
    thumb: `/foto-survei/${folder}/thumbs/${fileName}`,
    sourcePhoto: path.relative(photoDir, sourcePath).replace(/\\/g, '/'),
  }
}

function legacyNextCodes() {
  const next = { HLT: 1, TRT: 1, ZBR: 1, JMB: 1, LNN: 1 }
  if (!fs.existsSync(legacySeed)) return next
  const data = readJson(legacySeed)
  for (const feature of data.features ?? []) {
    const id = String(feature.properties?.id ?? feature.id ?? '')
    const match = /^([A-Z]+)-(\d+)$/.exec(id)
    if (match && next[match[1]] != null) next[match[1]] = Math.max(next[match[1]], Number(match[2]) + 1)
  }
  return next
}

function featureCollection(name, features) {
  return {
    type: 'FeatureCollection',
    name,
    crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' } },
    generatedAt: new Date().toISOString(),
    features,
  }
}

async function main() {
  const points = readJson(path.join(jsonDir, 'point.json')).features ?? []
  const lines = readJson(path.join(jsonDir, 'polyline.json')).features ?? []
  const areas = readJson(path.join(jsonDir, 'polygon.json')).features ?? []
  const kmlRecords = readKmlTimestamps()
  const photoFiles = buildPhotoIndex()

  fs.mkdirSync(outDataDir, { recursive: true })
  fs.rmSync(outPhotoDir, { recursive: true, force: true })
  fs.mkdirSync(outPhotoDir, { recursive: true })

  const areaByKode = new Map()
  const areaFeatures = []
  for (const feature of areas) {
    const properties = feature.properties ?? {}
    const coordinates = cleanPolygon(feature.geometry?.coordinates)
    if (!coordinates.length) continue
    const area = {
      code: properties.kode,
      name: properties.kawasan,
      nilaiWi: Number(properties.nilai_wi) || 0,
      kelas: properties.kelas ?? '',
      luasM2: Number(properties.luas_m2) || 0,
      shapeLength: Number(properties.Shape_Leng) || 0,
      shapeArea: Number(properties.Shape_Area) || 0,
      jumlahFas: Number(properties.jumlah_fas) || 0,
      jmlLayak: Number(properties.jml_layak) || 0,
      jmlCukup: Number(properties.jml_cukup) || 0,
      jmlTidak: Number(properties.jml_tidak) || 0,
      pjgLayak: Number(properties.pjg_layak) || 0,
      pjgCukup: Number(properties.pjg_cukup) || 0,
      pjgTidak: Number(properties.pjg_tidak) || 0,
      params: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((index) => Number(properties[`p${index}`]) || 0),
    }
    areaByKode.set(area.code, area)
    const center = boundsCenter(coordinates)
    areaFeatures.push({
      type: 'Feature',
      id: area.code,
      geometry: { type: 'Polygon', coordinates },
      properties: {
        id: area.code,
        kode: area.code,
        name: area.name,
        kawasan: area.name,
        nilaiWi: area.nilaiWi,
        kelas: area.kelas,
        luasM2: area.luasM2,
        shapeLength: area.shapeLength,
        shapeArea: area.shapeArea,
        jumlahFas: area.jumlahFas,
        jmlLayak: area.jmlLayak,
        jmlCukup: area.jmlCukup,
        jmlTidak: area.jmlTidak,
        pjgLayak: area.pjgLayak,
        pjgCukup: area.pjgCukup,
        pjgTidak: area.pjgTidak,
        params: area.params,
        center,
      },
    })
  }

  const photoCache = new Map()
  const usedPhotoNames = new Set()
  const missingPhotoRefs = []
  const resolvedPhotoRefs = []
  async function resolvePhotos(raw, kode) {
    const refs = String(raw ?? '')
      .split(/[;\n]/)
      .map((value) => value.trim())
      .filter(Boolean)
    const photos = []
    for (const ref of refs) {
      const actual = resolvePhoto(ref, photoFiles)
      if (!actual) {
        missingPhotoRefs.push(ref)
        continue
      }
      if (actual !== ref.replace(/\\/g, '/').replace(/^\/+/, '')) resolvedPhotoRefs.push([ref, actual])
      if (!photoCache.has(actual)) {
        const sourcePath = photoFiles.get(actual)
        const parsed = path.posix.parse(actual)
        photoCache.set(actual, await optimizePhoto(sourcePath, kode, parsed.name, usedPhotoNames))
      }
      photos.push(photoCache.get(actual))
    }
    return photos
  }

  const nextCodes = legacyNextCodes()
  const usedCodes = new Set()
  const pointFeatures = []
  for (const feature of points) {
    const properties = feature.properties ?? {}
    const coordinate = cleanCoord(feature.geometry?.coordinates)
    if (!coordinate) continue
    const mapping = CATEGORY_MAP[properties.kategori] ?? CATEGORY_MAP.Lainnya
    const prefix = mapping.prefix
    const code = `${prefix}-${String(nextCodes[prefix]++).padStart(2, '0')}`
    if (usedCodes.has(code)) throw new Error(`Kode duplikat: ${code}`)
    usedCodes.add(code)
    const [longitude, latitude] = coordinate
    const area = areaByKode.get(properties.kode)
    const photos = await resolvePhotos(properties.foto, properties.kode)
    pointFeatures.push({
      type: 'Feature',
      id: code,
      geometry: { type: 'Point', coordinates: [longitude, latitude] },
      properties: {
        id: code,
        name: properties.Name ?? 'Tanpa nama',
        category: mapping.key,
        categoryLabel: mapping.label,
        kode: properties.kode ?? '',
        kawasan: area?.name ?? properties.kawasan ?? '',
        kawasanKode: properties.kode ?? '',
        kondisi: properties.kondisi ?? 'Belum dinilai',
        nilaiWi: area?.nilaiWi ?? 0,
        kelasWi: area?.kelas ?? '',
        skor: {
          k1: Number(properties.k1) || 0,
          k2: Number(properties.k2) || 0,
          k3: Number(properties.k3) || 0,
          k4: Number(properties.k4) || 0,
        },
        total: Number(properties.total) || 0,
        description: properties.catatan ?? '',
        photos,
        photo: photos[0]?.photo ?? '',
        thumb: photos[0]?.thumb ?? '',
        sourcePhoto: photos[0]?.sourcePhoto ?? '',
        timestamp: findTimestamp(kmlRecords, properties.Name, longitude, latitude),
        altitude: Number(coordinate[2]) || 0,
        dataset: 'walkability',
        isCustom: false,
      },
    })
  }

  const lineFeatures = []
  for (const [index, feature] of lines.entries()) {
    const properties = feature.properties ?? {}
    const coordinates = cleanLine(feature.geometry?.coordinates)
    if (coordinates.length < 2) continue
    const area = areaByKode.get(properties.kode)
    const photos = await resolvePhotos(properties.foto, properties.kode)
    const id = `L-${String(index + 1).padStart(2, '0')}`
    lineFeatures.push({
      type: 'Feature',
      id,
      geometry: { type: 'LineString', coordinates },
      properties: {
        id,
        name: properties.Name ?? `Segmen ${id}`,
        kode: properties.kode ?? '',
        kawasan: area?.name ?? properties.kawasan ?? '',
        kawasanKode: properties.kode ?? '',
        kondisi: properties.kondisi ?? 'Belum dinilai',
        nilaiWi: area?.nilaiWi ?? 0,
        kelasWi: area?.kelas ?? '',
        panjangM: Number(properties.panjang_m) || 0,
        lengthMeters: Number(properties.panjang_m) || 0,
        skor: {
          k1: Number(properties.k1) || 0,
          k2: Number(properties.k2) || 0,
          k3: Number(properties.k3) || 0,
          k4: Number(properties.k4) || 0,
        },
        total: Number(properties.total) || 0,
        description: properties.catatan ?? '',
        photos,
        photo: photos[0]?.photo ?? '',
        thumb: photos[0]?.thumb ?? '',
        sourcePhoto: photos[0]?.sourcePhoto ?? '',
        timestamp: '',
      },
    })
  }

  fs.writeFileSync(
    path.join(outDataDir, 'walkability-points.geojson'),
    JSON.stringify(featureCollection('Walkability Pekanbaru - Titik', pointFeatures), null, 2),
  )
  fs.writeFileSync(
    path.join(outDataDir, 'walkability-lines.geojson'),
    JSON.stringify(featureCollection('Walkability Pekanbaru - Jalur', lineFeatures), null, 2),
  )
  fs.writeFileSync(
    path.join(outDataDir, 'walkability-areas.geojson'),
    JSON.stringify(featureCollection('Walkability Pekanbaru - Kawasan', areaFeatures), null, 2),
  )
  fs.writeFileSync(
    path.join(outDataDir, 'walkability-summary.json'),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        points: pointFeatures.length,
        lines: lineFeatures.length,
        areas: areaFeatures.length,
        photos: usedPhotoNames.size,
        missingPhotoRefs,
        resolvedPhotoRefs,
        areaByKode: Object.fromEntries([...areaByKode.entries()].map(([kode, area]) => [kode, area.name])),
      },
      null,
      2,
    ),
  )

  console.log(`Titik baru: ${pointFeatures.length}`)
  console.log(`Garis baru: ${lineFeatures.length}`)
  console.log(`Kawasan: ${areaFeatures.length}`)
  console.log(`Foto diproses: ${usedPhotoNames.size}`)
  console.log(`Referensi foto diperbaiki: ${resolvedPhotoRefs.length}`)
  if (missingPhotoRefs.length) console.log(`Foto tidak ditemukan: ${missingPhotoRefs.length}`, missingPhotoRefs)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
