import React from 'react'
import { getAuthHeader, getToken, getUser, setAuth } from '../auth'
import { useToast } from '../contexts/ToastContext'
import { apiFetch } from '../utils/api'
import { Wallet, Link } from 'lucide-react'

export default function WalletConnector({ user, onUpdated }) {
  const { showToast } = useToast()

  async function handleLink() {
    try {
      if (!window.ethereum) throw new Error('MetaMask not detected')
      showToast('Requesting MetaMask account...', 'info')
      const [account] = await window.ethereum.request({ method: 'eth_requestAccounts' })
      if (!account) throw new Error('No account returned')

      const res = await apiFetch('/api/users/me/address', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ ethAddress: account })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save wallet address')

      const token = getToken()
      const storedUser = getUser() || user
      if (token && storedUser) {
        setAuth(token, { ...storedUser, ethAddress: account })
      }

      showToast(`Wallet linked: ${account}`, 'success')
      if (typeof onUpdated === 'function') onUpdated(account)
    } catch (err) {
      console.error(err)
      showToast(err.message || 'Failed to link wallet', 'error')
    }
  }

  const displayAddress = user?.ethAddress ? `${user.ethAddress}` : 'Not linked'

  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm" id="wallet-link-card">
      <div className="flex items-center gap-2 mb-3">
        <Wallet className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Wallet Link</h3>
      </div>
      <p className="text-slate-600 dark:text-slate-300 text-sm mb-2">
        Current Ethereum address: <span className="text-blue-600 dark:text-blue-400 font-mono text-xs">{displayAddress}</span>
      </p>
      <p className="text-slate-500 dark:text-slate-400 text-xs mb-4">
        We use this address for on-chain ownership checks. Link the MetaMask account you dispatch or receive with.
      </p>
      <button 
        type="button" 
        onClick={handleLink}
        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition-colors text-xs"
      >
        <Link className="w-3.5 h-3.5" />
        Link MetaMask Address
      </button>
    </div>
  )
}
