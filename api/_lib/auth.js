import { createHmac, timingSafeEqual } from 'node:crypto'

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000

export function getAuthConfig() {
  const username = String(process.env.ADMIN_USERNAME ?? 'admin').trim()
  const password = String(process.env.ADMIN_PASSWORD ?? 'geosurvei2026')
  const secret =
    String(process.env.AUTH_SECRET ?? '').trim() ||
    createHmac('sha256', 'geosurvei-pekanbaru-auth').update(`${username}:${password}`).digest('hex')
  return { username, password, secret }
}

export function safeEqual(a, b) {
  const bufA = Buffer.from(String(a ?? ''), 'utf8')
  const bufB = Buffer.from(String(b ?? ''), 'utf8')
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

export function signToken(username) {
  const { secret } = getAuthConfig()
  const exp = Date.now() + TOKEN_TTL_MS
  const payload = Buffer.from(JSON.stringify({ sub: username, exp }), 'utf8').toString('base64url')
  const sig = createHmac('sha256', secret).update(payload).digest('base64url')
  return { token: `${payload}.${sig}`, expiresAt: new Date(exp).toISOString() }
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const { secret } = getAuthConfig()
  const [payload, sig] = parts
  const expected = createHmac('sha256', secret).update(payload).digest('base64url')
  if (!safeEqual(sig, expected)) return null
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (!parsed?.sub || !parsed?.exp || Date.now() > Number(parsed.exp)) return null
    return { username: String(parsed.sub), exp: Number(parsed.exp) }
  } catch {
    return null
  }
}

export function readAdminSession(req) {
  const header = String(req.headers?.authorization ?? '')
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  return verifyToken(token)
}
