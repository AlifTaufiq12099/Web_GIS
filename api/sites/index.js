import { readAdminSession } from '../_lib/auth.js'
import {
  ensureSeededSites,
  firstPhoto,
  nextCodeForCategory,
  parseMultipart,
  readPayload,
  savePhotoToSupabase,
  toFeature,
} from '../_lib/sites.js'
import { hasSupabaseConfig, supabaseRest } from '../_lib/supabase.js'

export const config = {
  api: {
    bodyParser: false,
  },
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      if (!hasSupabaseConfig()) {
        res.status(503).json({ error: 'Supabase belum dikonfigurasi.' })
        return
      }
      await ensureSeededSites()
      const rows = await supabaseRest('sites?select=*&order=id.asc')
      res.status(200).json({
        type: 'FeatureCollection',
        name: 'GeoSurvei Pekanbaru — Walkability & Fasilitas Pejalan Kaki',
        generatedAt: new Date().toISOString(),
        features: (rows ?? []).map(toFeature),
      })
      return
    }

    if (req.method === 'POST') {
      const session = readAdminSession(req)
      if (!session) {
        res.status(401).json({ error: 'Akses ditolak. Silakan login sebagai admin terlebih dahulu.' })
        return
      }
      if (!hasSupabaseConfig()) {
        res.status(503).json({ error: 'SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum diatur di Vercel.' })
        return
      }

      await parseMultipart(req, res)
      await ensureSeededSites()
      const payload = readPayload(req.body)
      const files = req.files ?? []
      if (files.length > 8) throw new Error('Maksimal 8 foto per titik.')

      const photoItems = await Promise.all(
        files.map((file) => savePhotoToSupabase(file.buffer, payload.name, file.originalname)),
      )
      const code = await nextCodeForCategory(payload.category)
      const now = new Date().toISOString()
      const primary = firstPhoto(photoItems)

      const inserted = await supabaseRest('sites', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          code,
          name: payload.name,
          category: payload.category,
          latitude: payload.latitude,
          longitude: payload.longitude,
          altitude: payload.altitude,
          description: payload.description,
          timestamp: payload.timestamp,
          photo: primary.photo,
          thumb: primary.thumb,
          source_photo: primary.sourcePhoto,
          is_custom: 1,
          kawasan_kode: payload.kawasanKode,
          kondisi: payload.kondisi,
          nilai_wi: payload.nilaiWi,
          kelas_wi: payload.kelasWi,
          k1: payload.k1,
          k2: payload.k2,
          k3: payload.k3,
          k4: payload.k4,
          total: payload.total,
          photos: photoItems,
          dataset: 'custom',
          created_at: now,
          updated_at: now,
        }),
      })

      const row = Array.isArray(inserted) ? inserted[0] : inserted
      res.status(201).json(toFeature(row))
      return
    }

    res.setHeader('Allow', 'GET, POST')
    res.status(405).json({ error: 'Method tidak diizinkan.' })
  } catch (error) {
    console.error('API /api/sites error:', error)
    res.status(500).json({ error: error instanceof Error ? error.message : 'Terjadi kesalahan pada server.' })
  }
}
