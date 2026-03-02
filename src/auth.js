// Simple auth helper: stores token and user in localStorage and exposes helper functions
const TOKEN_KEY = 'sc_token'
const USER_KEY = 'sc_user'

export function setAuth(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
  window.dispatchEvent(new Event('auth:changed'))
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  window.dispatchEvent(new Event('auth:changed'))
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function getUser() {
  const s = localStorage.getItem(USER_KEY)
  try { return s ? JSON.parse(s) : null } catch { return null }
}

export function getAuthHeader() {
  const t = getToken()
  return t ? { Authorization: 'Bearer ' + t } : {}
}

export default { setAuth, clearAuth, getToken, getUser, getAuthHeader }
