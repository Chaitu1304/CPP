import React, { useState } from 'react'
import { ethers } from 'ethers'
import { getAuthHeader, getToken } from '../auth'
import { useToast } from '../contexts/ToastContext'
import { apiFetch } from '../utils/api'
import { Plus, Package, FileText, MapPin, Wallet } from 'lucide-react'

export default function CreateProduct() {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [origin, setOrigin] = useState('')
  const [loading, setLoading] = useState(false)
  const [useMetaMask, setUseMetaMask] = useState(false)
  const { showToast } = useToast()

  async function handleSubmit(e) {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    showToast('Submitting product...', 'info')

    // generate a productId that matches server format
    const productId = 'P-' + Date.now()

    try {
      if (useMetaMask) {
        if (!window.ethereum) throw new Error('MetaMask not detected')

        // fetch contract config (address + abi)
        const cfgRes = await apiFetch('/api/config')
        if (!cfgRes.ok) throw new Error('Failed to load contract config')
        const cfg = await cfgRes.json()
        if (!cfg.address || !cfg.abi) throw new Error('Contract not configured')

        // request accounts and send transaction via MetaMask
        await window.ethereum.request({ method: 'eth_requestAccounts' })
        const provider = new ethers.providers.Web3Provider(window.ethereum)
        const signer = provider.getSigner()
        const contract = new ethers.Contract(cfg.address, cfg.abi, signer)

        const tx = await contract.addProduct(productId, name, origin)
        showToast('Waiting for transaction... ' + tx.hash, 'info')
        await tx.wait()
        showToast('On-chain transaction mined: ' + tx.hash, 'info')

        // After successful on-chain registration, save to backend with same productId
        const headers = { 'Content-Type': 'application/json', ...getAuthHeader() }
        const res = await apiFetch('/api/products', {
          method: 'POST',
          headers,
          body: JSON.stringify({ productId, name, description, origin })
        })
        if (!res.ok) {
          const err = await res.json().catch(()=>({error:'Backend save failed'}))
          throw new Error(err.error || 'Backend save failed')
        }
        const data = await res.json()
        showToast('Created: ' + data.productId, 'success')
      } else {
        // server-only flow
        const headers = { 'Content-Type': 'application/json', ...getAuthHeader() }
        const res = await apiFetch('/api/products', {
          method: 'POST',
          headers,
          body: JSON.stringify({ name, description, origin })
        })
        if (!res.ok) {
          const err = await res.json().catch(()=>({error:'Request failed'}))
          throw new Error(err.error || 'Request failed')
        }
        const data = await res.json()
        showToast('Created: ' + data.productId, 'success')
      }

      setName('')
      setDescription('')
      setOrigin('')
      window.dispatchEvent(new Event('product:created'))
    } catch (err) {
      console.error(err)
      showToast(err.message || 'Failed to create product', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-600 to-emerald-500 flex items-center justify-center">
            <Plus className="w-4 h-4 text-white" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">Create Product</h2>
        </div>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Register a new product on the blockchain</p>
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
            <input 
              type="checkbox" 
              checked={useMetaMask} 
              onChange={(e)=>setUseMetaMask(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-600 text-blue-600 focus:ring-blue-500 focus:ring-offset-0"
            />
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-amber-500" />
              <span className="text-slate-700 dark:text-slate-300 text-sm font-medium">Use MetaMask (send on-chain first)</span>
            </div>
          </label>
          
          <label className="block">
            <span className="text-slate-700 dark:text-slate-300 text-sm font-medium mb-1.5 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-slate-400" />
              Name *
            </span>
            <input 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              required
              placeholder="Enter product name"
              className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2.5 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all text-sm"
            />
          </label>
          
          <label className="block">
            <span className="text-slate-700 dark:text-slate-300 text-sm font-medium mb-1.5 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              Description
            </span>
            <textarea 
              value={description} 
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Product description"
              className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2.5 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all text-sm resize-none"
            />
          </label>
          
          <label className="block">
            <span className="text-slate-700 dark:text-slate-300 text-sm font-medium mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              Origin
            </span>
            <input 
              value={origin} 
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="Manufacturing location"
              className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2.5 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all text-sm"
            />
          </label>
          
          <div className="pt-2">
            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Create Product
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
