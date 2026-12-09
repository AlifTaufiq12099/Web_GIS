import { readAdminSession } from '../_lib/auth.js'
import {
  ensureSeededSites,
  firstPhoto,
  parseMultipart,
  photosForRow,
  readPayload,
  removeUploadedPhotos,
  savePhotoToSupabase,
  toFeature,
} from '../_lib/sites.js'
import { hasSupabaseConfig, supabaseRest } from '../_lib/supabase.js'

export const config = {
  api: {
    bodyParser: false,
  },
}

async function findSiteByCode(code) {
  const rows = await supabaseRest(`sites?select=*&code=eq.${encodeURIComponent(code)}&limit=1`)
  return Array.isArray(rows) ? rows[0] ?? null : null
}

export default async function handler(req, res) {
  try {
    const code = String(req.query?.code ?? '').trim()
    if (!code) {
      res.status(400).json({ error: 'Kode titik tidak valid.' })
      return
    }
    if (!hasSupabaseConfig()) {
      res.status(503).json({ error: 'SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum diatur di Vercel.' })
      return
    }

    if (req.method === 'GET') {
      await ensureSeededSites()
      const existing = await findSiteByCode(code)
      if (!existing) {
        res.status(404).json({ error: 'Data survei tidak ditemukan.' })
        return
      }
      res.status(200).json(toFeature(existing))
      return
    }

    const session = readAdminSession(req)
    if (!session) {
      res.status(401).json({ error: 'Akses ditolak. Silakan login sebagai admin terlebih dahulu.' })
      return
    }

    if (req.method === 'PUT') {
      const existing = await findSiteByCode(code)
      if (!existing) {
        res.status(404).json({ error: 'Data survei tidak ditemukan.' })
        return
      }

      await parseMultipart(req, res)
      const payload = readPayload(req.body)
      const files = req.files ?? []
      const previousPhotos = photosForRow(existing)
      let keptPhotos = previousPhotos

      if (String(req.body?.removePhotos) === 'true') {
        keptPhotos = []
        await removeUploadedPhotos(previousPhotos)
      } else if (req.body?.existingPhotos != null) {
        let parsed
        try {
          parsed = JSON.parse(String(req.body.existingPhotos))
        } catch {
          throw new Error('Daftar foto lama tidak valid.')
        }
        if (Array.isArray(parsed)) {
          keptPhotos = parsed.filter((photo) => photo && photo.photo)
        }
        const removed = previousPhotos.filter(
          (photo) => !keptPhotos.some((kept) => kept.photo === photo.photo),
        )
        await removeUploadedPhotos(removed)
      }

      const uploadedPhotos = await Promise.all(
        files.map((file) => savePhotoToSupabase(file.buffer, payload.name, file.originalname)),
      )
      const allPhotos = [...keptPhotos, ...uploadedPhotos]
      if (allPhotos.length > 8) {
        await removeUploadedPhotos(uploadedPhotos)
        throw new Error('Maksimal 8 foto per titik.')
      }
      const primary = firstPhoto(allPhotos)

      const updated = await supabaseRest(`sites?code=eq.${encodeURIComponent(existing.code)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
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
          kawasan_kode: payload.kawasanKode,
          kondisi: payload.kondisi,
          nilai_wi: payload.nilaiWi,
          kelas_wi: payload.kelasWi,
          k1: payload.k1,
          k2: payload.k2,
          k3: payload.k3,
          k4: payload.k4,
          total: payload.total,
          photos: allPhotos,
          updated_at: new Date().toISOString(),
        }),
      })

      const row = Array.isArray(updated) ? updated[0] : updated
      res.status(200).json(toFeature(row))
      return
    }

    if (req.method === 'DELETE') {
      const existing = await findSiteByCode(code)
      if (!existing) {
        res.status(404).json({ error: 'Data survei tidak ditemukan.' })
        return
      }
      await supabaseRest(`sites?code=eq.${encodeURIComponent(existing.code)}`, {
        method: 'DELETE',
      })
      await removeUploadedPhotos(photosForRow(existing))
      res.status(200).json({ ok: true })
      return
    }

    res.setHeader('Allow', 'GET, PUT, DELETE')
    res.status(405).json({ error: 'Method tidak diizinkan.' })
  } catch (error) {
    console.error('API /api/sites/[code] error:', error)
    res.status(500).json({ error: error instanceof Error ? error.message : 'Terjadi kesalahan pada server.' })
  }
}
