import { useEffect, useRef, useCallback } from 'react'

// Simple auth helper: stores token and user in localStorage and exposes helper functions
const TOKEN_KEY = 'sc_token'
const USER_KEY = 'sc_user'
const LAST_ACTIVITY_KEY = 'sc_last_activity'

// Auto-logout timeout: 5 minutes in milliseconds
const AUTO_LOGOUT_TIMEOUT = 5 * 60 * 1000

export function setAuth(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
  localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString())
  window.dispatchEvent(new Event('auth:changed'))
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  localStorage.removeItem(LAST_ACTIVITY_KEY)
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

// Custom hook for auto-logout after 5 minutes of inactivity
export function useAutoLogout(isLoggedIn) {
  const timeoutRef = useRef(null)
  const warningTimeoutRef = useRef(null)

  const logout = useCallback(() => {
    clearAuth()
    window.dispatchEvent(new CustomEvent('auth:auto-logout', { 
      detail: { message: 'You have been logged out due to inactivity' } 
    }))
  }, [])

  const resetTimer = useCallback(() => {
    if (!isLoggedIn) return

    // Clear existing timers
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    if (warningTimeoutRef.current) clearTimeout(warningTimeoutRef.current)

    // Update last activity timestamp
    localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString())

    // Set new timeout for auto-logout
    timeoutRef.current = setTimeout(() => {
      logout()
    }, AUTO_LOGOUT_TIMEOUT)
  }, [isLoggedIn, logout])

  useEffect(() => {
    if (!isLoggedIn) {
      // Clear timers when logged out
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
      if (warningTimeoutRef.current) clearTimeout(warningTimeoutRef.current)
      return
    }

    // Check if session has already expired on mount
    const lastActivity = localStorage.getItem(LAST_ACTIVITY_KEY)
    if (lastActivity) {
      const elapsed = Date.now() - parseInt(lastActivity, 10)
      if (elapsed >= AUTO_LOGOUT_TIMEOUT) {
        logout()
        return
      }
    }

    // Activity events to track
    const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click']

    // Throttle activity tracking to avoid excessive updates
    let lastUpdate = 0
    const throttleMs = 1000

    const handleActivity = () => {
      const now = Date.now()
      if (now - lastUpdate >= throttleMs) {
        lastUpdate = now
        resetTimer()
      }
    }

    // Add event listeners
    events.forEach(event => {
      window.addEventListener(event, handleActivity, { passive: true })
    })

    // Initialize timer
    resetTimer()

    // Cleanup
    return () => {
      events.forEach(event => {
        window.removeEventListener(event, handleActivity)
      })
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
      if (warningTimeoutRef.current) clearTimeout(warningTimeoutRef.current)
    }
  }, [isLoggedIn, resetTimer, logout])
}

export default { setAuth, clearAuth, getToken, getUser, getAuthHeader, useAutoLogout }
