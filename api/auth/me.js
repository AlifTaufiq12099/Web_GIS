import { readAdminSession } from '../_lib/auth.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    res.status(405).json({ error: 'Method tidak diizinkan.' })
    return
  }

  const session = readAdminSession(req)
  if (!session) {
    res.status(401).json({ authenticated: false })
    return
  }

  res.status(200).json({ authenticated: true, username: session.username })
}
