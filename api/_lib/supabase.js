const BUCKET = 'survey-photos'

export function getSupabaseConfig() {
  const url = String(process.env.SUPABASE_URL ?? '').replace(/\/+$/, '')
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim()
  if (!url || !key) {
    throw new Error('Konfigurasi SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diisi di Vercel.')
  }
  return { url, key }
}

export function hasSupabaseConfig() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
}

function buildSupabaseHeaders(key, extra = {}) {
  const headers = {
    apikey: key,
    ...extra,
  }
  if (!key.startsWith('sb_')) {
    headers.Authorization = `Bearer ${key}`
  }
  return headers
}

export async function supabaseRest(path, options = {}) {
  const { url, key } = getSupabaseConfig()
  const headers = buildSupabaseHeaders(key, {
    'Content-Type': 'application/json',
    ...(options.headers ?? {}),
  })
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers,
  })
  if (response.status === 204) return null
  const text = await response.text()
  const payload = text ? JSON.parse(text) : null
  if (!response.ok) {
    const message = payload?.message || payload?.error || `Supabase error (${response.status})`
    throw new Error(message)
  }
  return payload
}

export async function uploadStorageObject(objectPath, buffer, contentType = 'image/webp') {
  const { url, key } = getSupabaseConfig()
  const cleanPath = objectPath.replace(/^\/+/, '')
  const response = await fetch(`${url}/storage/v1/object/${BUCKET}/${cleanPath}`, {
    method: 'POST',
    headers: buildSupabaseHeaders(key, {
      'Content-Type': contentType,
      'x-upsert': 'true',
    }),
    body: buffer,
  })
  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new Error(`Gagal mengunggah foto ke Supabase Storage (${response.status}): ${text}`)
  }
  return `${url}/storage/v1/object/public/${BUCKET}/${cleanPath}`
}

export async function removeStorageObjects(publicUrls) {
  if (!publicUrls?.length || !hasSupabaseConfig()) return
  const { url, key } = getSupabaseConfig()
  const prefix = `${url}/storage/v1/object/public/${BUCKET}/`
  const paths = publicUrls
    .filter((item) => typeof item === 'string' && item.startsWith(prefix))
    .map((item) => item.slice(prefix.length))
  if (!paths.length) return
  await fetch(`${url}/storage/v1/object/${BUCKET}`, {
    method: 'DELETE',
    headers: buildSupabaseHeaders(key, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ prefixes: paths }),
  }).catch(() => {})
}
