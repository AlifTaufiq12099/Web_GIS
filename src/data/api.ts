import type { SurveyData, SurveyFeature } from './survey'

const API_BASE = String(import.meta.env.VITE_API_BASE ?? '').replace(/\/+$/, '')
const TOKEN_STORAGE_KEY = 'geosurvei_admin_token'

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`
}

export function getAuthToken(): string {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

export function setAuthToken(token: string | null) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // ignore storage errors
  }
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getAuthToken()
  return {
    ...(extra ?? {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null)
  if (!response.ok || payload === null) {
    if (response.status === 401) {
      setAuthToken(null)
    }
    throw new Error(payload?.error ?? `Permintaan gagal (${response.status})`)
  }
  return payload as T
}

export interface LoginResponse {
  token: string
  username: string
  expiresAt: string
}

export async function loginAdmin(username: string, password: string): Promise<LoginResponse> {
  let response: Response
  try {
    response = await fetch(apiUrl('/api/auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ username, password }),
    })
  } catch {
    throw new Error('Server API tidak dapat dijangkau. Pastikan backend Express berjalan.')
  }
  if (response.status === 404) {
    throw new Error('Backend API belum aktif di server ini. Deploy backend (server/index.mjs) untuk mengaktifkan CRUD & login.')
  }
  return parseResponse<LoginResponse>(response)
}

export async function checkAdminSession(): Promise<{ authenticated: boolean; username?: string }> {
  const token = getAuthToken()
  if (!token) return { authenticated: false }
  try {
    const response = await fetch(apiUrl('/api/auth/me'), {
      headers: authHeaders({ Accept: 'application/json' }),
    })
    if (!response.ok) {
      setAuthToken(null)
      return { authenticated: false }
    }
    const payload = await response.json().catch(() => null)
    if (!payload?.authenticated) {
      setAuthToken(null)
      return { authenticated: false }
    }
    return { authenticated: true, username: String(payload.username ?? 'admin') }
  } catch {
    return { authenticated: false }
  }
}

export async function fetchSites(): Promise<SurveyData> {
  const response = await fetch(apiUrl('/api/sites'), { headers: { Accept: 'application/json' } })
  return parseResponse<SurveyData>(response)
}

export async function fetchSite(code: string): Promise<SurveyFeature> {
  const response = await fetch(apiUrl(`/api/sites/${encodeURIComponent(code)}`), {
    headers: { Accept: 'application/json' },
  })
  return parseResponse<SurveyFeature>(response)
}

export async function createSite(formData: FormData): Promise<SurveyFeature> {
  const response = await fetch(apiUrl('/api/sites'), {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  })
  return parseResponse<SurveyFeature>(response)
}

export async function updateSite(code: string, formData: FormData): Promise<SurveyFeature> {
  const response = await fetch(apiUrl(`/api/sites/${encodeURIComponent(code)}`), {
    method: 'PUT',
    headers: authHeaders(),
    body: formData,
  })
  return parseResponse<SurveyFeature>(response)
}

export async function deleteSite(code: string): Promise<void> {
  const response = await fetch(apiUrl(`/api/sites/${encodeURIComponent(code)}`), {
    method: 'DELETE',
    headers: authHeaders(),
  })
  await parseResponse<{ ok: boolean }>(response)
}
