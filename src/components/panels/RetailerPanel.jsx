import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { ethers } from 'ethers'
import { getAuthHeader } from '../../auth'
import { DetailList, TimelineList, makeDetailSection, extractLogisticsSnapshot } from '../TraceDetails'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../utils/api'

const NAV_ITEMS = [
  { id: 'retail-inventory', label: 'Inventory' },
  { id: 'retail-pending', label: 'Pending Transfers' },
  { id: 'retail-inspect', label: 'Inspect Product' },
  { id: 'retail-update', label: 'Update Stock' },
  { id: 'retail-sale', label: 'Record Sale' }
]

export default function RetailerPanel({ lockedView }){
  const [inventory, setInventory] = useState([])
  const [pendingRequests, setPendingRequests] = useState([])
  const [handoverNotes, setHandoverNotes] = useState({})
  const [inspectId, setInspectId] = useState('')
  const [inspectResult, setInspectResult] = useState(null)
  const { showToast } = useToast()

  const [inventoryForm, setInventoryForm] = useState({ productId: '', note: '' })
  const [inventoryStatus, setInventoryStatus] = useState('')

  const [saleForm, setSaleForm] = useState({ productId: '', customerName: '', customerWallet: '', receiptUrl: '' })
  const [saleStatus, setSaleStatus] = useState('')
  const [pendingStatus, setPendingStatus] = useState('')
  const inspectPresentation = useMemo(() => buildRetailInspectPresentation(inspectResult), [inspectResult])

  const navItems = useMemo(() => NAV_ITEMS, [])
  const [activeView, setActiveView] = useState(() => lockedView || navItems[0].id)
  useEffect(() => {
    if (lockedView) {
      setActiveView(lockedView)
      return undefined
    }
    function handleExternalNav(e){
      const viewId = e.detail?.viewId
      if (navItems.some(item => item.id === viewId)) {
        setActiveView(viewId)
      }
    }
    window.addEventListener('role-nav:set', handleExternalNav)
    return () => window.removeEventListener('role-nav:set', handleExternalNav)
  }, [navItems, lockedView])
  const viewStyle = (viewId) => ({ display: (lockedView || activeView) === viewId ? 'block' : 'none' })

  const availableProducts = useMemo(() => inventory.filter(p => p.contractId), [inventory])

  const loadInventory = useCallback(async () => {
    try{
      const res = await apiFetch('/api/products/mine', { headers: getAuthHeader() })
      if (!res.ok) throw new Error('Failed to load inventory')
      const data = await res.json()
      setInventory(Array.isArray(data) ? data : data.products || [])
    }catch(err){
      console.error('loadInventory failed', err)
    }
  }, [])

  const loadPending = useCallback(async () => {
    try{
      const res = await apiFetch('/api/products/retailer/pending', { headers: getAuthHeader() })
      if (!res.ok) throw new Error('Failed to load pending transfers')
      const data = await res.json()
      setPendingRequests(data.pending || [])
    }catch(err){
      console.error('loadPending failed', err)
    }
  }, [])

  useEffect(() => {
    loadInventory()
    loadPending()
  }, [loadInventory, loadPending])

  async function getContract(){
    const cfgRes = await apiFetch('/api/config')
    if (!cfgRes.ok) throw new Error('Unable to load contract config')
    const cfg = await cfgRes.json()
    if (!cfg.address) throw new Error('Contract not configured')
    if (!window.ethereum) throw new Error('MetaMask not detected')
    const provider = new ethers.providers.Web3Provider(window.ethereum)
    await provider.send('eth_requestAccounts', [])
    const signer = provider.getSigner()
    return { cfg, contract: new ethers.Contract(cfg.address, cfg.abi, signer), signer }
  }

  async function ensureRetailerOnchainOwnership(contract, signer, product){
    const signerAddr = (await signer.getAddress()).toLowerCase()
    const onchain = await contract.getProduct(product.contractId)
    const onchainOwner = (onchain?.[5] || '').toLowerCase()
    const statusCode = Number(onchain?.[6] || 0)
    if (onchainOwner !== signerAddr) {
      throw new Error(`On-chain owner is ${onchain[5]}. Switch MetaMask to that wallet or finish pending transfers first.`)
    }
    if (statusCode === 0) {
      throw new Error('Product is still in Created state on-chain. Complete manufacturer dispatch first.')
    }
    if (statusCode === 4) {
      throw new Error('Product already marked Delivered on-chain; inventory updates are locked.')
    }
  }
  
  async function confirmRequest(entry){
    try{
      const product = entry.product
      const request = entry.request
      if (!product?.contractId) throw new Error('Product missing contract id')
      if (!request?.requestId) throw new Error('Missing request identifier')
      const note = handoverNotes[request.requestId] || ''
      setPendingStatus(`Confirming request ${request.requestId}...`)
      const { contract, signer } = await getContract()
      const signerAddr = (await signer.getAddress()).toLowerCase()
      const requiredAddr = (request.recipientAddress || request.distributorAddress || '').toLowerCase()
      if (requiredAddr && signerAddr !== requiredAddr) {
        throw new Error(`Switch MetaMask to ${request.recipientAddress || request.distributorAddress} to confirm this transfer.`)
      }
      const payload = JSON.stringify({ productId: product.productId, requestId: request.requestId, note, ts: Date.now() })
      const handoverHash = ethers.utils.id(payload)
      const tx = await contract.confirmTransfer(Number(request.requestId), handoverHash)
      await tx.wait()

      const res = await apiFetch(`/api/products/${product.productId}/transfer-request/${request.requestId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ confirmTxHash: tx.hash, handoverHash, recipientAddress: signerAddr })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to persist confirmation')

      const successMessage = `Transfer confirmed for ${data.product.productId}`
      setPendingStatus(successMessage)
      showToast(successMessage, 'success')
      setHandoverNotes(prev => ({ ...prev, [request.requestId]: '' }))
      loadInventory()
      loadPending()
    }catch(err){
      console.error(err)
      const message = err.message || 'Transfer confirmation failed'
      setPendingStatus('Error: ' + message)
      showToast(message, 'error')
    }
  }

  async function handleInspect(e){
    e.preventDefault()
    if (!inspectId) return
    try{
      const res = await apiFetch(`/api/products/detail/${inspectId}`, { headers: { ...getAuthHeader() } })
      if (!res.ok) throw new Error('Product not found')
      setInspectResult(await res.json())
    }catch(err){
      console.error(err)
      const message = err.message || 'Inspect failed'
      setInspectResult({ error: message })
      showToast(message, 'error')
    }
  }

  async function handleInventoryUpdate(e){
    e.preventDefault()
    try{
      const product = inventory.find(p => p.productId === inventoryForm.productId)
      if (!product) throw new Error('Select a product')
      if (!product.contractId) throw new Error('Product missing contract id')
      setInventoryStatus('Submitting inventory update...')
      const { contract, signer } = await getContract()
      await ensureRetailerOnchainOwnership(contract, signer, product)
      const payload = JSON.stringify({ productId: product.productId, note: inventoryForm.note, ts: Date.now() })
      const inventoryHash = ethers.utils.id(payload)
      const tx = await contract.retailerUpdateInventory(product.contractId, inventoryHash)
      await tx.wait()
      const res = await apiFetch(`/api/products/${product.productId}/retailer/inventory`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ note: inventoryForm.note, inventoryHash, txHash: tx.hash })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save inventory update')
      const successMessage = 'Inventory updated for ' + data.product.productId
      setInventoryStatus(successMessage)
      showToast(successMessage, 'success')
      setInventoryForm({ productId: '', note: '' })
      loadInventory()
    }catch(err){
      console.error(err)
      const detail = err?.error?.message || err?.data?.message || err?.reason || err.message || 'Failed to update inventory'
      setInventoryStatus('Error: ' + detail)
      showToast(detail, 'error')
    }
  }

  async function handleSale(e){
    e.preventDefault()
    try{
      const product = inventory.find(p => p.productId === saleForm.productId)
      if (!product) throw new Error('Select a product')
      if (!product.contractId) throw new Error('Product missing contract id')
      setSaleStatus('Sending sale transaction...')
      const { contract, signer } = await getContract()
      await ensureRetailerOnchainOwnership(contract, signer, product)
      const customerInput = (saleForm.customerWallet || '').trim()
      const normalizedWallet = customerInput && ethers.utils.isAddress(customerInput) ? ethers.utils.getAddress(customerInput) : ''
      const payload = JSON.stringify({ productId: product.productId, customer: normalizedWallet || null, ts: Date.now() })
      const saleHash = ethers.utils.id(payload)
      const customerWallet = normalizedWallet || ethers.constants.AddressZero
      const tx = await contract.retailerSell(product.contractId, customerWallet, saleHash)
      await tx.wait()
      const res = await apiFetch(`/api/products/${product.productId}/sell`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({
          customerName: saleForm.customerName,
          customerWallet: normalizedWallet || null,
          receiptUrl: saleForm.receiptUrl,
          saleHash,
          saleTxHash: tx.hash
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to persist sale')
      const successMessage = 'Sale recorded for ' + data.product.productId
      setSaleStatus(successMessage)
      showToast(successMessage, 'success')
      setSaleForm({ productId: '', customerName: '', customerWallet: '', receiptUrl: '' })
      loadInventory()
    }catch(err){
      console.error(err)
      const detail = err?.error?.message || err?.data?.message || err?.reason || err.message || 'Failed to record sale'
      setSaleStatus('Error: ' + detail)
      showToast(detail, 'error')
    }
  }

  return (
    <section className="max-w-6xl mx-auto p-5">
      {!lockedView && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5 mb-6">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-2">Retailer Actions</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-4">Manage retail operations and transfer products to consumers.</p>
          <div className="flex flex-wrap gap-2">
            {navItems.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`px-4 py-2 rounded font-medium transition-colors ${
                  activeView === item.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-600 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5 mb-6" id="retail-inventory" style={viewStyle('retail-inventory')}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white">My Store Inventory</h3>
          <button type="button" onClick={loadInventory} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-1.5 px-3 rounded transition-colors text-sm">Refresh</button>
        </div>
        {inventory.length === 0 && <p className="text-slate-500 dark:text-slate-400">No products assigned yet.</p>}
        <ul className="space-y-3">
          {inventory.map(p => (
            <li key={p.productId} className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <strong className="text-slate-800 dark:text-white text-base">{p.productId}</strong>
                  <span className="text-slate-500 dark:text-slate-400 ml-2">— {p.name}</span>
                </div>
                <span className="inline-flex px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                  {p.status}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5 mb-6" id="retail-pending" style={viewStyle('retail-pending')}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Pending Transfer Requests</h3>
          <button type="button" onClick={loadPending} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-1.5 px-3 rounded transition-colors text-sm">Refresh</button>
        </div>
        {pendingRequests.length === 0 && <p className="text-slate-500 dark:text-slate-400">No pending requests.</p>}
        <ul className="space-y-4">
          {pendingRequests.map(entry => {
            const product = entry.product || {}
            const request = entry.request || {}
            return (
              <li key={`${product.productId}-${request.requestId}`} className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg p-4">
                <div className="mb-3">
                  <strong className="text-slate-800 dark:text-white">{product.productId}</strong>
                  <span className="text-slate-500 dark:text-slate-400 text-sm ml-2">— from {product.owner?.name || 'Distributor'} · request #{request.requestId}</span>
                </div>
                <label className="block mb-3">
                  <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Handover Note / OTP</span>
                  <input value={handoverNotes[request.requestId] || ''} onChange={e=>setHandoverNotes(prev => ({ ...prev, [request.requestId]: e.target.value }))} className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
                </label>
                <button type="button" onClick={()=>confirmRequest(entry)} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition-colors">Confirm Transfer</button>
              </li>
            )
          })}
        </ul>
        {pendingStatus && <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{pendingStatus}</p>}
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5 mb-6" id="retail-inspect" style={viewStyle('retail-inspect')}>
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Inspect Product</h3>
        <form onSubmit={handleInspect} className="space-y-4 mb-4">
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Product ID</span>
            <input value={inspectId} onChange={e=>setInspectId(e.target.value)} placeholder="Scan or enter" className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition-colors">Inspect</button>
        </form>
        {inspectResult?.error && <p className="text-red-500 dark:text-red-400 text-sm">{inspectResult.error}</p>}
        {!inspectResult?.error && inspectPresentation.sections.length > 0 && (
          <div className="space-y-4">
            {inspectPresentation.sections.map(section => (
              <DetailList key={section.title} title={section.title} data={section.data} />
            ))}
            {inspectPresentation.timeline && (
              <TimelineList title="Product Journey" timeline={inspectPresentation.timeline} />
            )}
          </div>
        )}
        {!inspectResult?.error && inspectResult && inspectPresentation.sections.length === 0 && (
          <p className="text-slate-500 dark:text-slate-400">No structured data available for this product.</p>
        )}
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5 mb-6" id="retail-update" style={viewStyle('retail-update')}>
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Update Inventory</h3>
        <form onSubmit={handleInventoryUpdate} className="space-y-4">
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Product</span>
            <select value={inventoryForm.productId} onChange={e=>setInventoryForm(prev => ({ ...prev, productId: e.target.value }))} required className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors">
              <option value="">Select product</option>
              {availableProducts.map(p => (
                <option key={p.productId} value={p.productId}>{p.productId}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Note</span>
            <textarea value={inventoryForm.note} onChange={e=>setInventoryForm(prev => ({ ...prev, note: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors h-24 resize-none" />
          </label>
          <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition-colors">Update Inventory</button>
        </form>
        {inventoryStatus && <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{inventoryStatus}</p>}
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5" id="retail-sale" style={viewStyle('retail-sale')}>
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Record Final Sale</h3>
        <form onSubmit={handleSale} className="space-y-4">
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Product</span>
            <select value={saleForm.productId} onChange={e=>setSaleForm(prev => ({ ...prev, productId: e.target.value }))} required className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors">
              <option value="">Select product</option>
              {availableProducts.map(p => (
                <option key={p.productId} value={p.productId}>{p.productId}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Customer Name</span>
            <input value={saleForm.customerName} onChange={e=>setSaleForm(prev => ({ ...prev, customerName: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Customer Wallet</span>
            <input value={saleForm.customerWallet} onChange={e=>setSaleForm(prev => ({ ...prev, customerWallet: e.target.value }))} placeholder="optional 0x..." className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Receipt URL</span>
            <input value={saleForm.receiptUrl} onChange={e=>setSaleForm(prev => ({ ...prev, receiptUrl: e.target.value }))} placeholder="link to receipt" className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition-colors">Record Sale</button>
        </form>
        {saleStatus && <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{saleStatus}</p>}
      </div>
    </section>
  )
}

function buildRetailInspectPresentation(product){
  if (!product || product.error) return { sections: [], timeline: null }
  const sections = []
  const logisticsSnapshot = extractLogisticsSnapshot(product)

  const ownerLine = formatOwner(product.owner)
  const overview = makeDetailSection('Product Overview', {
    productId: product.productId,
    name: product.name,
    status: product.status || product.productionStatus,
    owner: ownerLine,
    batchNumber: product.batchNumber
  })
  if (overview) sections.push(overview)

  const manufacturing = makeDetailSection('Manufacturing Details', {
    origin: product.origin,
    manufacturedAt: product.manufacturedAt,
    expiryDate: product.expiryDate,
    rawMaterials: product.rawMaterials
  })
  if (manufacturing) sections.push(manufacturing)

  const logistics = makeDetailSection('Current Logistics', logisticsSnapshot)
  if (logistics) sections.push(logistics)

  const distributor = makeDetailSection('Distributor Receipt', product.distributorReceipt)
  if (distributor) sections.push(distributor)

  const retailer = makeDetailSection('Retailer Status', {
    inventory: product.retailerInventory,
    sale: product.sale
  })
  if (retailer) sections.push(retailer)

  return {
    sections,
    timeline: buildRetailInspectTimeline(product, logisticsSnapshot)
  }
}

function buildRetailInspectTimeline(product, logisticsSnapshot) {
  if (!product) return null
  const steps = []

  if (product.manufacturedAt) {
    steps.push({
      event: 'Manufactured',
      timestamp: product.manufacturedAt,
      details: product.batchNumber,
      metadata: {
        origin: product.origin,
        metadataHash: product.metadataHash
      }
    })
  }

  const logistics = logisticsSnapshot || product.logistics
  if (logistics && (logistics.departureTime || logistics.requestedAt)) {
    steps.push({
      event: 'Dispatched',
      timestamp: logistics.departureTime || logistics.requestedAt,
      details: logistics.notes || logistics.logisticsProvider,
      metadata: logistics
    })
  }

  if (product.distributorReceipt?.receivedAt) {
    steps.push({
      event: 'Distributor Receipt',
      timestamp: product.distributorReceipt.receivedAt,
      details: product.distributorReceipt.conditionNote,
      metadata: product.distributorReceipt
    })
  }

  if (product.retailerInventory?.updatedAt) {
    steps.push({
      event: 'Inventory Update',
      timestamp: product.retailerInventory.updatedAt,
      details: product.retailerInventory.note,
      metadata: product.retailerInventory
    })
  }

  if (product.sale?.soldAt) {
    steps.push({
      event: 'Customer Sale',
      timestamp: product.sale.soldAt,
      details: product.sale.customerName,
      metadata: product.sale
    })
  }

  return steps.length ? steps : null
}

function formatOwner(owner){
  if (!owner) return null
  if (typeof owner === 'string') return owner
  const parts = [owner.name, owner.role].filter(Boolean)
  return parts.join(' · ') || null
}
