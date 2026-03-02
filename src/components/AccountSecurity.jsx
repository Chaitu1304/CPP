import React, { useState } from 'react'
import { getAuthHeader } from '../auth'
import { useToast } from '../contexts/ToastContext'
import { apiFetch } from '../utils/api'
import { Shield, Lock } from 'lucide-react'

export default function AccountSecurity({ user }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('')
  const [statusTone, setStatusTone] = useState('')
  const { showToast } = useToast()

  async function handleSubmit(e) {
    e.preventDefault()
    if (!currentPassword || !newPassword || !confirmPassword) {
      setStatus('Fill in all password fields to continue')
      setStatusTone('warning')
      showToast('Fill in all password fields to continue', 'warning')
      return
    }
    if (newPassword.length < 6) {
      setStatus('New password must be at least 6 characters long')
      setStatusTone('warning')
      showToast('New password must be at least 6 characters', 'warning')
      return
    }
    if (newPassword !== confirmPassword) {
      setStatus('New password and confirmation do not match')
      setStatusTone('warning')
      showToast('Passwords do not match', 'warning')
      return
    }
    try {
      setLoading(true)
      setStatus('Updating password...')
      setStatusTone('info')
      const res = await apiFetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ currentPassword, newPassword })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Unable to update password')
      setStatus('Password updated successfully')
      setStatusTone('success')
      showToast('Password updated successfully', 'success')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      console.error(err)
      const message = err.message || 'Unable to update password'
      setStatus(message)
      setStatusTone('error')
      showToast(message, 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="max-w-lg mx-auto">
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
        <header className="mb-5">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <p className="text-blue-600 dark:text-blue-400 text-xs font-semibold uppercase tracking-wide">Account Security</p>
          </div>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-1">Manage your password</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            Update the password for <strong className="text-slate-700 dark:text-slate-300">{user?.email}</strong>
          </p>
        </header>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-xs font-medium mb-1 block">Current password</span>
            <div className="relative">
              <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="password"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                placeholder="Enter your existing password"
                required
                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-md pl-8 pr-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors text-xs"
              />
            </div>
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-xs font-medium mb-1 block">New password</span>
            <div className="relative">
              <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Choose a new password"
                minLength={6}
                required
                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-md pl-8 pr-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors text-xs"
              />
            </div>
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-xs font-medium mb-1 block">Confirm new password</span>
            <div className="relative">
              <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Repeat the new password"
                minLength={6}
                required
                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-md pl-8 pr-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors text-xs"
              />
            </div>
          </label>
          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-medium py-2 px-4 rounded-md transition-colors text-xs"
          >
            {loading ? 'Saving...' : 'Save password'}
          </button>
        </form>
        {status && (
          <p className={`mt-4 text-xs ${
            statusTone === 'success' ? 'text-green-600 dark:text-green-400' : 
            statusTone === 'warning' ? 'text-yellow-600 dark:text-yellow-400' : 
            statusTone === 'error' ? 'text-red-600 dark:text-red-400' : 
            'text-slate-500 dark:text-slate-400'
          }`}>
            {status}
          </p>
        )}
        <p className="mt-4 text-slate-400 dark:text-slate-500 text-xs">
          Tip: Use a unique password and consider a password manager for better security.
        </p>
      </div>
    </section>
  )
}
