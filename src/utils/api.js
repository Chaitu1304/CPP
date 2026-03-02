const FALLBACK_API_BASE_URL = 'http://localhost:4000'

const sanitizedBase = (import.meta.env.VITE_API_BASE_URL || FALLBACK_API_BASE_URL).replace(/\/+$/, '')

export const API_BASE_URL = sanitizedBase

export function buildApiUrl(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE_URL}${normalized}`
}

export function apiFetch(path, options) {
  return fetch(buildApiUrl(path), options)
}
