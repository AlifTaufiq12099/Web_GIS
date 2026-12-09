import type { SurveyData, SurveyFeature } from './survey'

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null)
  if (!response.ok || payload === null) {
    throw new Error(payload?.error ?? `Permintaan gagal (${response.status})`)
  }
  return payload as T
}

export async function fetchSites(): Promise<SurveyData> {
  const response = await fetch('/api/sites', { headers: { Accept: 'application/json' } })
  return parseResponse<SurveyData>(response)
}

export async function fetchSite(code: string): Promise<SurveyFeature> {
  const response = await fetch(`/api/sites/${encodeURIComponent(code)}`, {
    headers: { Accept: 'application/json' },
  })
  return parseResponse<SurveyFeature>(response)
}

export async function createSite(formData: FormData): Promise<SurveyFeature> {
  const response = await fetch('/api/sites', { method: 'POST', body: formData })
  return parseResponse<SurveyFeature>(response)
}

export async function updateSite(code: string, formData: FormData): Promise<SurveyFeature> {
  const response = await fetch(`/api/sites/${encodeURIComponent(code)}`, {
    method: 'PUT',
    body: formData,
  })
  return parseResponse<SurveyFeature>(response)
}

export async function deleteSite(code: string): Promise<void> {
  const response = await fetch(`/api/sites/${encodeURIComponent(code)}`, { method: 'DELETE' })
  await parseResponse<{ ok: boolean }>(response)
}
