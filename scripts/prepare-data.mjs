import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import AdmZip from 'adm-zip'
import { XMLParser } from 'fast-xml-parser'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const sourceKmz = path.resolve(rootDir, '..', 'SIG_K9.kmz')
const publicDir = path.join(rootDir, 'public')
const imagesDir = path.join(publicDir, 'images')
const thumbsDir = path.join(imagesDir, 'thumbs')
const dataDir = path.join(publicDir, 'data')

const CATEGORIES = {
  halte: { label: 'Halte Transit', prefix: 'HLT' },
  jalur: { label: 'Jalur & Kawasan Pedestrian', prefix: 'JLR' },
  trotoar: { label: 'Trotoar', prefix: 'TRT' },
  zebra: { label: 'Zebra Cross', prefix: 'ZBR' },
  jembatan: { label: 'Jembatan Penyeberangan', prefix: 'JMB' },
}

const toArray = (value) => {
  if (value === undefined || value === null) return []
  return Array.isArray(value) ? value : [value]
}

const textOf = (value) => {
  if (value === undefined || value === null) return ''
  if (typeof value === 'string' || typeof value === 'number') return String(value).trim()
  if (typeof value === 'object') {
    if (typeof value['#text'] === 'string') return value['#text'].trim()
    if (typeof value['@_value'] === 'string') return value['@_value'].trim()
  }
  return ''
}

const slugify = (value) =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const classify = (name) => {
  const upper = name.toUpperCase()
  if (upper.includes('HALTE')) return 'halte'
  if (upper.includes('ZEBRA')) return 'zebra'
  if (upper.includes('JEMBATAN')) return 'jembatan'
  if (upper.startsWith('TROTOAR')) return 'trotoar'
  if (upper.includes('PENDESTRIAN') || upper.includes('PEDESTRIAN')) return 'jalur'
  return 'jalur'
}

const findPhotoHtml = (extendedData) => {
  if (!extendedData) return ''
  const schemaData = toArray(extendedData.SchemaData)
  for (const schema of schemaData) {
    const simples = toArray(schema.SimpleData)
    for (const simple of simples) {
      if (simple && simple['@_name'] === 'pdfmaps_photos') {
        const value = simple['#text'] ?? simple['@_value'] ?? simple
        return textOf(value) || String(value ?? '')
      }
    }
  }
  return ''
}

const parseKmz = (kmzPath) => {
  const zip = new AdmZip(kmzPath)
  const kmlEntry = zip.getEntry('doc.kml')
  if (!kmlEntry) throw new Error('doc.kml tidak ditemukan di dalam KMZ')

  const xml = kmlEntry.getData().toString('utf8')
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    removeNSPrefix: true,
    trimValues: true,
    parseTagValue: false,
    parseAttributeValue: false,
  })
  const parsed = parser.parse(xml)
  const document = parsed?.kml?.Document
  if (!document) throw new Error('Struktur Document KML tidak dikenali')

  const folders = toArray(document.Folder)
  const placemarks = folders.flatMap((folder) => toArray(folder.Placemark))

  const entries = zip.getEntries()
  const entryByName = new Map(entries.map((entry) => [entry.entryName, entry]))
  const entryByLower = new Map(entries.map((entry) => [entry.entryName.toLowerCase(), entry]))
  const entryByBase = new Map(
    entries.map((entry) => [path.basename(entry.entryName).toLowerCase(), entry]),
  )

  const findEntry = (photoPath) => {
    const clean = decodeURIComponent(photoPath).replace(/^\/+/, '').replace(/\\/g, '/')
    return (
      entryByName.get(clean) ??
      entryByLower.get(clean.toLowerCase()) ??
      entryByBase.get(path.basename(clean).toLowerCase()) ??
      null
    )
  }

  return { placemarks, findEntry }
}

const run = async () => {
  console.log(`Membaca KMZ: ${sourceKmz}`)
  const { placemarks, findEntry } = parseKmz(sourceKmz)

  await fs.mkdir(dataDir, { recursive: true })
  await fs.mkdir(imagesDir, { recursive: true })
  await fs.mkdir(thumbsDir, { recursive: true })

  const counts = Object.fromEntries(Object.keys(CATEGORIES).map((key) => [key, 0]))
  const usedSlugs = new Set()
  const features = []
  const warnings = []
  let optimized = 0
  let fallback = 0

  for (const placemark of placemarks) {
    const name = textOf(placemark?.name)
    const point = placemark?.Point
    if (!name || !point) {
      warnings.push(`Dilewati placemark tanpa titik: ${name || '(tanpa nama)'}`)
      continue
    }

    const coordinates = textOf(point.coordinates)
      .split(',')
      .map((part) => Number.parseFloat(part.trim()))
    const [lng, lat, altitude = 0] = coordinates
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
      warnings.push(`Koordinat tidak valid: ${name}`)
      continue
    }

    const category = classify(name)
    counts[category] += 1
    const categoryDef = CATEGORIES[category]
    const id = `${categoryDef.prefix}-${String(counts[category]).padStart(2, '0')}`

    let slug = slugify(name) || id.toLowerCase()
    let suffix = 2
    while (usedSlugs.has(slug)) slug = `${slugify(name)}-${suffix++}`
    usedSlugs.add(slug)

    const photoHtml = findPhotoHtml(placemark.ExtendedData)
    const photoMatch = photoHtml.match(/<img[^>]+src=["']([^"']+)["']/i)
    const sourcePhoto = photoMatch ? photoMatch[1] : ''
    let photo = ''
    let thumb = ''

    if (sourcePhoto) {
      const entry = findEntry(sourcePhoto)
      if (!entry) {
        warnings.push(`Foto tidak ditemukan di KMZ: ${sourcePhoto} (${name})`)
      } else {
        const buffer = entry.getData()
        try {
          const fullName = `${slug}.webp`
          const thumbName = `${slug}.webp`
          await sharp(buffer)
            .rotate()
            .resize({ width: 1600, height: 1200, fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 78, effort: 4 })
            .toFile(path.join(imagesDir, fullName))
          await sharp(buffer)
            .rotate()
            .resize({ width: 520, height: 390, fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 72, effort: 4 })
            .toFile(path.join(thumbsDir, thumbName))
          photo = `images/${fullName}`
          thumb = `images/thumbs/${thumbName}`
          optimized += 1
        } catch (error) {
          const originalExt = path.extname(sourcePhoto).toLowerCase() || '.jpg'
          const fallbackName = `${slug}${originalExt}`
          await fs.writeFile(path.join(imagesDir, fallbackName), buffer)
          photo = `images/${fallbackName}`
          thumb = `images/${fallbackName}`
          fallback += 1
          warnings.push(`Optimasi gagal, memakai foto asli: ${name} (${error.message})`)
        }
      }
    } else {
      warnings.push(`Tidak ada foto: ${name}`)
    }

    const timestamp = textOf(placemark?.TimeStamp?.when)

    features.push({
      type: 'Feature',
      id,
      geometry: {
        type: 'Point',
        coordinates: [Number(lng.toFixed(7)), Number(lat.toFixed(7)), Number((altitude || 0).toFixed(2))],
      },
      properties: {
        id,
        name,
        category,
        categoryLabel: categoryDef.label,
        photo,
        thumb,
        sourcePhoto,
        timestamp,
        altitude: Number((altitude || 0).toFixed(2)),
      },
    })
  }

  const geoJson = {
    type: 'FeatureCollection',
    name: 'GeoSurvei Pekanbaru — Fasilitas Pejalan Kaki & Transit',
    crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' } },
    generatedAt: new Date().toISOString(),
    features,
  }

  await fs.writeFile(path.join(dataDir, 'survey.geojson'), JSON.stringify(geoJson, null, 2), 'utf8')

  const lngs = features.map((feature) => feature.geometry.coordinates[0])
  const lats = features.map((feature) => feature.geometry.coordinates[1])
  const summary = {
    total: features.length,
    withPhoto: features.filter((feature) => feature.properties.photo).length,
    counts,
    categories: CATEGORIES,
    bounds: {
      west: Math.min(...lngs),
      south: Math.min(...lats),
      east: Math.max(...lngs),
      north: Math.max(...lats),
    },
    generatedAt: geoJson.generatedAt,
  }
  await fs.writeFile(path.join(dataDir, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8')

  console.log('--- Ringkasan ---')
  console.log(`Total titik      : ${summary.total}`)
  console.log(`Foto tersedia    : ${summary.withPhoto}`)
  console.log(`Foto dioptimasi  : ${optimized}`)
  console.log(`Fallback JPEG    : ${fallback}`)
  console.log('Kategori         :', counts)
  console.log('Bounds           :', summary.bounds)
  if (warnings.length) {
    console.log(`\nPeringatan (${warnings.length}):`)
    warnings.forEach((message) => console.log(` - ${message}`))
  }
}

run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
