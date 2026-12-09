import { getAuthConfig, safeEqual, signToken } from '../_lib/auth.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    res.status(405).json({ error: 'Method tidak diizinkan.' })
    return
  }

  let body = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      body = {}
    }
  }

  const username = String(body?.username ?? '').trim()
  const password = String(body?.password ?? '')
  if (!username || !password) {
    res.status(400).json({ error: 'Username dan password wajib diisi.' })
    return
  }

  const config = getAuthConfig()
  if (!safeEqual(username, config.username) || !safeEqual(password, config.password)) {
    res.status(401).json({ error: 'Username atau password salah.' })
    return
  }

  const { token, expiresAt } = signToken(config.username)
  res.status(200).json({ token, username: config.username, expiresAt })
}
