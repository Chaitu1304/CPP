import React, { useEffect, useMemo, useState } from 'react'
import { ethers } from 'ethers'
import { getAuthHeader } from '../../auth'
import { DetailList, TimelineList, makeDetailSection, extractLogisticsSnapshot } from '../TraceDetails'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../utils/api'

const NAV_ITEMS = [
  { id: 'dist-incoming', label: 'Incoming' },
  { id: 'dist-pending', label: 'Pending Requests' },
  { id: 'dist-verify', label: 'Verify Shipment' },
  { id: 'dist-receive', label: 'Confirm Receipt' },
  { id: 'dist-logs', label: 'Storage Logs' },
  { id: 'dist-transfer', label: 'Transfer to Retailer' }
]

export default function DistributorPanel({ lockedView }){
  const [shipments, setShipments] = useState([])
  const [retailers, setRetailers] = useState([])
  const [pendingTransfers, setPendingTransfers] = useState([])
  const [handoverNotes, setHandoverNotes] = useState({})
  const [verifyInput, setVerifyInput] = useState('')
  const [verifyResult, setVerifyResult] = useState(null)

  const [receiveForm, setReceiveForm] = useState({ productId: '', conditionNote: '' })
  const [receiveStatus, setReceiveStatus] = useState('')

  const [logForm, setLogForm] = useState({ productId: '', location: '', statusNote: '', condition: '', damageReport: '' })
  const [logStatus, setLogStatus] = useState('')

  const [transferForm, setTransferForm] = useState({ productId: '', retailerId: '', retailerAddress: '', notes: '' })
  const [transferStatus, setTransferStatus] = useState('')
  const [pendingStatus, setPendingStatus] = useState('')
  const { showToast } = useToast()
  const { sections: verifySections, timeline: verifyTimeline } = useMemo(
    () => buildDistributorVerifyDisplay(verifyResult),
    [verifyResult]
  )

  useEffect(() => {
    loadShipments()
    loadRetailers()
    loadPendingTransfers()
  }, [])

  async function loadShipments(){
    try{
      const res = await apiFetch('/api/products/mine', { headers: { ...getAuthHeader() } })
      if (!res.ok) return
      const data = await res.json()
      setShipments(data)
    }catch(err){ console.error(err) }
  }

  async function loadRetailers(){
    try{
      const res = await apiFetch('/api/users?role=retailer', { headers: { ...getAuthHeader() } })
      if (!res.ok) return
      const data = await res.json()
      setRetailers(data.users || [])
    }catch(err){ console.error(err) }
  }

  async function loadPendingTransfers(){
    try{
      setPendingStatus('')
      const res = await apiFetch('/api/products/distributor/pending', { headers: { ...getAuthHeader() } })
      if (!res.ok) return
      const data = await res.json()
      setPendingTransfers(data.pending || [])
    }catch(err){ console.error(err) }
  }

  const pendingReceipts = useMemo(() => shipments.filter(p => p.status === 'InTransit' || p.productionStatus === 'Dispatched'), [shipments])
  const transferable = useMemo(() => shipments.filter(p => p.status === 'AtDistributor' || p.productionStatus === 'AtDistributor'), [shipments])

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

  async function handleVerify(e){
    e.preventDefault()
    if (!verifyInput) return
    try{
      const detailRes = await apiFetch(`/api/products/detail/${verifyInput}`, { headers: { ...getAuthHeader() } })
      if (!detailRes.ok) throw new Error('Product not found')
      const detail = await detailRes.json()
      let onchain = null
      let onchainError = ''
      if (!detail.contractId) {
        onchainError = 'Product is not registered on-chain yet.'
      } else {
        try {
          const cfgRes = await apiFetch('/api/config')
          const cfg = await cfgRes.json()
          if (!cfg.address) {
            throw new Error('SupplyChain contract address not configured. Run migrations again.')
          }
          const provider = new ethers.providers.JsonRpcProvider('http://127.0.0.1:7545')
          const contract = new ethers.Contract(cfg.address, cfg.abi, provider)
          const total = Number(await contract.productCount())
          if (Number(detail.contractId) > total) {
            onchainError = `On-chain record #${detail.contractId} not found (last id ${total}).`
          } else {
            const result = await contract.getProduct(detail.contractId)
            onchain = {
              id: Number(result[0]),
              productId: result[1],
              owner: result[5],
              status: Number(result[6])
            }
          }
        } catch (chainErr) {
          console.error('On-chain lookup failed', chainErr)
          onchainError = chainErr?.reason || chainErr?.data || chainErr?.message || 'Unable to load on-chain data'
        }
      }
      setVerifyResult({ detail, onchain, onchainError })
    }catch(err){
      console.error(err)
      const message = err.message || 'Verification failed'
      setVerifyResult({ error: message })
      showToast(message, 'error')
    }
  }

  async function submitReceive(e){
    e.preventDefault()
    try{
      const product = shipments.find(p => p.productId === receiveForm.productId)
      if (!product) throw new Error('Select a product to receive')
      if (!product.contractId) throw new Error('Contract id missing on product')
      setReceiveStatus('Sending confirmReceipt transaction...')
      const { contract } = await getContract()
      const payload = JSON.stringify({ productId: product.productId, condition: receiveForm.conditionNote, ts: Date.now() })
      const conditionHash = ethers.utils.id(payload)
      const tx = await contract.confirmReceipt(product.contractId, conditionHash)
      await tx.wait()

      const res = await apiFetch(`/api/products/${product.productId}/receive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ conditionNote: receiveForm.conditionNote, conditionHash, receiveTxHash: tx.hash })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save receipt')
        const successMessage = 'Receipt confirmed for ' + data.product.productId
        setReceiveStatus(successMessage)
        showToast(successMessage, 'success')
      setReceiveForm({ productId: '', conditionNote: '' })
      loadShipments()
    }catch(err){
      console.error(err)
        const message = err?.error?.message || err?.data?.message || err?.reason || err.message || 'Failed to confirm receipt'
        setReceiveStatus('Error: ' + message)
        showToast(message, 'error')
    }
  }

  async function submitLog(e){
    e.preventDefault()
    try{
      const product = shipments.find(p => p.productId === logForm.productId)
      if (!product) throw new Error('Select product')
      let metadataHash = null
      if (window.ethereum && product.contractId){
        const payload = JSON.stringify({ productId: product.productId, location: logForm.location, status: logForm.statusNote, ts: Date.now() })
        metadataHash = ethers.utils.id(payload)
        try{
          const { contract } = await getContract()
          await (await contract.recordDistributorReport(product.contractId, metadataHash)).wait()
        }catch(err){
          console.warn('On-chain report skipped:', err.message || err)
        }
      }
      const res = await apiFetch(`/api/products/${product.productId}/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ ...logForm, metadataHash })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save log')
        const successMessage = 'Log recorded for ' + data.product.productId
        setLogStatus(successMessage)
        showToast(successMessage, 'success')
      setLogForm({ productId: '', location: '', statusNote: '', condition: '', damageReport: '' })
      loadShipments()
    }catch(err){
      console.error(err)
        const message = err?.error?.message || err?.data?.message || err?.reason || err.message || 'Failed to save log'
        setLogStatus('Error: ' + message)
        showToast(message, 'error')
    }
  }

  async function submitTransfer(e){
    e.preventDefault()
    try{
      const product = shipments.find(p => p.productId === transferForm.productId)
      if (!product) throw new Error('Select product')
      const retailer = retailers.find(r => r._id === transferForm.retailerId)
      if (!retailer) throw new Error('Select retailer')
      const overrideAddress = (transferForm.retailerAddress || '').trim()
      const targetAddress = overrideAddress || retailer.ethAddress || ''
      if (!targetAddress) throw new Error('Provide retailer wallet address')
      if (!ethers.utils.isAddress(targetAddress)) throw new Error('Invalid retailer wallet address')
      const payload = JSON.stringify({
        productId: product.productId,
        retailer: targetAddress,
        notes: transferForm.notes,
        ts: Date.now()
      })
      setTransferStatus('Requesting retailer confirmation...')
      const { contract, signer } = await getContract()
      const signerAddr = (await signer.getAddress()).toLowerCase()
      const onchain = await contract.getProduct(product.contractId)
      const onchainOwner = (onchain[5] || '').toLowerCase()
      if (onchainOwner !== signerAddr) {
        throw new Error(`On-chain owner is ${onchain[5]}. Switch MetaMask to that wallet or finish the previous transfer first.`)
      }
      const logisticsHash = ethers.utils.id(payload)
      const tx = await contract.requestTransfer(product.contractId, targetAddress, logisticsHash)
      const receipt = await tx.wait()
      let requestId = receipt.events?.find(e => e.event === 'TransferRequested')?.args?.requestId
      if (!requestId) {
        const count = await contract.transferRequestCount()
        requestId = count
      }
      const numericRequestId = Number(requestId)

      const res = await apiFetch(`/api/products/${product.productId}/transfer-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({
          requestId: numericRequestId,
          retailerId: retailer._id,
          retailerAddress: targetAddress,
          notes: transferForm.notes,
          requestTxHash: tx.hash,
          logisticsHash
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to persist transfer request')
      const successMessage = 'Transfer request recorded for ' + data.product.productId
      setTransferStatus(successMessage)
      showToast(successMessage, 'success')
      setTransferForm({ productId: '', retailerId: '', retailerAddress: '', notes: '' })
      loadShipments()
    }catch(err){
      console.error(err)
      const detail = err?.error?.message || err?.data?.message || err?.reason || err.message || 'Failed to submit transfer'
      setTransferStatus('Error: ' + detail)
      showToast(detail, 'error')
    }
  }

  async function confirmPending(requestBundle){
    try{
      const product = requestBundle.product
      const request = requestBundle.request
      if (!request?.requestId) throw new Error('Missing request id for this transfer')
      if (!product?.contractId) throw new Error('Contract id missing on product')
      const note = handoverNotes[request.requestId] || ''
      setPendingStatus(`Confirming request ${request.requestId}...`)
      const { contract, signer } = await getContract()
      const signerAddr = (await signer.getAddress()).toLowerCase()
      if (request.distributorAddress && signerAddr !== request.distributorAddress.toLowerCase()) {
        throw new Error(`Switch MetaMask to ${request.distributorAddress} to confirm this transfer.`)
      }
      const payload = JSON.stringify({
        productId: product.productId,
        requestId: request.requestId,
        note,
        ts: Date.now()
      })
      const handoverHash = ethers.utils.id(payload)
      const tx = await contract.confirmTransfer(Number(request.requestId), handoverHash)
      await tx.wait()

      const res = await apiFetch(`/api/products/${product.productId}/transfer-request/${request.requestId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ confirmTxHash: tx.hash, handoverHash, distributorAddress: signerAddr })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to persist confirmation')

      const successMessage = `Transfer confirmed for ${data.product.productId}`
      setPendingStatus(successMessage)
      showToast(successMessage, 'success')
      setHandoverNotes(prev => ({ ...prev, [request.requestId]: '' }))
      loadShipments()
      loadPendingTransfers()
    }catch(err){
      console.error(err)
      const message = err.message || 'Transfer confirmation failed'
      setPendingStatus('Error: ' + message)
      showToast(message, 'error')
    }
  }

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

  return (
    <section className="max-w-6xl mx-auto p-5">
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5 mb-6" id="dist-incoming" style={viewStyle('dist-incoming')}>
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Incoming Shipments</h3>
        {shipments.length === 0 && <p className="text-slate-500 dark:text-slate-400">No shipments assigned.</p>}
        <ul className="space-y-3">
          {shipments.map(p => (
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
              {p.logistics?.vehicle && <span className="text-slate-400 dark:text-slate-500 text-sm mt-1 block">· vehicle {p.logistics.vehicle}</span>}
            </li>
          ))}
        </ul>
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5 mb-6" id="dist-pending" style={viewStyle('dist-pending')}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Pending Transfer Requests</h3>
          <button type="button" onClick={loadPendingTransfers} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-1.5 px-3 rounded transition-colors text-sm">Refresh</button>
        </div>
        {pendingTransfers.length === 0 && <p className="text-slate-500 dark:text-slate-400">No pending transfer requests.</p>}
        <ul className="space-y-4">
          {pendingTransfers.map(entry => {
            const product = entry.product || {}
            const request = entry.request || {}
            return (
              <li key={`${product.productId}-${request.requestId}`} className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg p-4">
                <div className="mb-3">
                  <strong className="text-slate-800 dark:text-white">{product.productId}</strong>
                  <span className="text-slate-500 dark:text-slate-400 text-sm ml-2">— owner {product.owner?.name || 'Manufacturer'} · request #{request.requestId}</span>
                </div>
                <div className="text-slate-500 dark:text-slate-400 text-sm mb-3">
                  Logistics: {request.logistics?.logisticsProvider || 'n/a'} · vehicle {request.logistics?.vehicle || 'n/a'}
                </div>
                <label className="block mb-3">
                  <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Handover Note / OTP</span>
                  <input value={handoverNotes[request.requestId] || ''} onChange={e=>setHandoverNotes(prev => ({ ...prev, [request.requestId]: e.target.value }))} className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
                </label>
                <button type="button" onClick={()=>confirmPending(entry)} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition-colors">Confirm Transfer</button>
              </li>
            )
          })}
        </ul>
        {pendingStatus && <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{pendingStatus}</p>}
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5 mb-6" id="dist-verify" style={viewStyle('dist-verify')}>
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Verify Shipment</h3>
        <form onSubmit={handleVerify} className="space-y-4 mb-6">
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Product / QR ID</span>
            <input value={verifyInput} onChange={e=>setVerifyInput(e.target.value)} placeholder="Scan/enter product ID" className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition-colors">Verify</button>
        </form>
        {verifyResult?.error && <p className="text-red-500 dark:text-red-400 text-sm">{verifyResult.error}</p>}
        {!verifyResult?.error && verifyResult?.onchainError && (
          <p className="text-yellow-600 dark:text-yellow-400 text-sm">{verifyResult.onchainError}</p>
        )}
        {!verifyResult?.error && verifySections.length > 0 && (
          <div className="space-y-4">
            {verifySections.map(section => (
              <DetailList key={section.title} title={section.title} data={section.data} />
            ))}
            {verifyTimeline && <TimelineList title="Shipment Timeline" timeline={verifyTimeline} />}
          </div>
        )}
        {!verifyResult?.error && verifyResult && verifySections.length === 0 && (
          <p className="text-slate-500 dark:text-slate-400">No structured shipment data available.</p>
        )}
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5 mb-6" id="dist-receive" style={viewStyle('dist-receive')}>
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Confirm Receipt</h3>
        <form onSubmit={submitReceive} className="space-y-4">
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Product</span>
            <select value={receiveForm.productId} onChange={e=>setReceiveForm(prev => ({ ...prev, productId: e.target.value }))} required className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors">
              <option value="">Select pending shipment</option>
              {pendingReceipts.map(p => <option key={p.productId} value={p.productId}>{p.productId}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Condition Notes</span>
            <textarea value={receiveForm.conditionNote} onChange={e=>setReceiveForm(prev => ({ ...prev, conditionNote: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors h-24 resize-none" />
          </label>
          <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition-colors">Confirm Receive</button>
        </form>
        {receiveStatus && <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{receiveStatus}</p>}
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5 mb-6" id="dist-logs" style={viewStyle('dist-logs')}>
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Update Storage / Transit</h3>
        <form onSubmit={submitLog} className="space-y-4">
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Product</span>
            <select value={logForm.productId} onChange={e=>setLogForm(prev => ({ ...prev, productId: e.target.value }))} required className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors">
              <option value="">Select product</option>
              {shipments.map(p => <option key={p.productId} value={p.productId}>{p.productId}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Location</span>
            <input value={logForm.location} onChange={e=>setLogForm(prev => ({ ...prev, location: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Status</span>
            <input value={logForm.statusNote} onChange={e=>setLogForm(prev => ({ ...prev, statusNote: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Condition</span>
            <input value={logForm.condition} onChange={e=>setLogForm(prev => ({ ...prev, condition: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Damage Report</span>
            <textarea value={logForm.damageReport} onChange={e=>setLogForm(prev => ({ ...prev, damageReport: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors h-24 resize-none" />
          </label>
          <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition-colors">Save Log</button>
        </form>
        {logStatus && <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{logStatus}</p>}
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5" id="dist-transfer" style={viewStyle('dist-transfer')}>
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Transfer to Retailer</h3>
        <form onSubmit={submitTransfer} className="space-y-4">
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Product</span>
            <select value={transferForm.productId} onChange={e=>setTransferForm(prev => ({ ...prev, productId: e.target.value }))} required className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors">
              <option value="">Select product</option>
              {transferable.map(p => <option key={p.productId} value={p.productId}>{p.productId}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Retailer</span>
            <select value={transferForm.retailerId} onChange={e=>setTransferForm(prev => ({ ...prev, retailerId: e.target.value }))} required className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors">
              <option value="">Select retailer</option>
              {retailers.map(r => (
                <option key={r._id} value={r._id}>
                  {r.name}{r.ethAddress ? ` - ${r.ethAddress.slice(0,6)}...${r.ethAddress.slice(-4)}` : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Retailer Wallet Override</span>
            <input
              value={transferForm.retailerAddress}
              onChange={e=>setTransferForm(prev => ({ ...prev, retailerAddress: e.target.value }))}
              placeholder="Provide wallet if retailer missing one"
              className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors"
            />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Notes</span>
            <textarea value={transferForm.notes} onChange={e=>setTransferForm(prev => ({ ...prev, notes: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors h-24 resize-none" />
          </label>
          <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition-colors">Transfer</button>
        </form>
        {transferStatus && <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{transferStatus}</p>}
      </div>
    </section>
  )
}

function buildDistributorVerifyDisplay(result){
  if (!result || result.error) return { sections: [], timeline: null }
  const detail = result.detail || result
  const sections = []

  const ownerLine = formatOwner(detail.owner)
  const overview = makeDetailSection('Product Overview', {
    productId: detail.productId,
    name: detail.name,
    status: detail.status || detail.productionStatus,
    owner: ownerLine,
    batchNumber: detail.batchNumber,
    contractId: detail.contractId
  })
  if (overview) sections.push(overview)

  const manufacturing = makeDetailSection('Manufacturing Details', {
    origin: detail.origin,
    manufacturedAt: detail.manufacturedAt,
    expiryDate: detail.expiryDate,
    rawMaterials: detail.rawMaterials
  })
  if (manufacturing) sections.push(manufacturing)

  const logisticsSnapshot = extractLogisticsSnapshot(detail)
  const logistics = makeDetailSection('Current Logistics', logisticsSnapshot)
  if (logistics) sections.push(logistics)

  const distributor = makeDetailSection('Distributor Status', {
    receipt: detail.distributorReceipt,
    latestLog: Array.isArray(detail.distributorLogs) && detail.distributorLogs.length
      ? detail.distributorLogs[detail.distributorLogs.length - 1]
      : null
  })
  if (distributor) sections.push(distributor)

  const retailer = makeDetailSection('Retailer Status', {
    inventory: detail.retailerInventory,
    sale: detail.sale
  })
  if (retailer) sections.push(retailer)

  if (result.onchain) {
    const onchainSection = makeDetailSection('On-Chain Record', {
      id: result.onchain.id,
      productId: result.onchain.productId,
      owner: result.onchain.owner,
      status: result.onchain.status
    })
    if (onchainSection) sections.push(onchainSection)
  }

  const timeline = buildDistributorTimeline(detail, logisticsSnapshot)
  return { sections, timeline }
}

function buildDistributorTimeline(detail, logisticsSnapshot){
  if (!detail) return null
  const steps = []

  if (detail.manufacturedAt) {
    steps.push({
      event: 'Manufactured',
      timestamp: detail.manufacturedAt,
      details: detail.batchNumber,
      metadata: {
        origin: detail.origin,
        metadataHash: detail.metadataHash
      }
    })
  }

  const logistics = logisticsSnapshot || detail.logistics
  if (logistics?.departureTime || logistics?.requestedAt) {
    steps.push({
      event: 'Dispatched',
      timestamp: logistics.departureTime || logistics.requestedAt,
      details: logistics.notes || logistics.logisticsProvider,
      metadata: logistics
    })
  }

  if (detail.distributorReceipt?.receivedAt) {
    steps.push({
      event: 'Distributor Receipt',
      timestamp: detail.distributorReceipt.receivedAt,
      details: detail.distributorReceipt.conditionNote,
      metadata: detail.distributorReceipt
    })
  }

  if (Array.isArray(detail.distributorLogs) && detail.distributorLogs.length) {
    const latestLog = detail.distributorLogs[detail.distributorLogs.length - 1]
    steps.push({
      event: 'Storage Update',
      timestamp: latestLog.timestamp,
      details: latestLog.statusNote || latestLog.location,
      metadata: latestLog
    })
  }

  if (detail.retailerInventory?.updatedAt) {
    steps.push({
      event: 'Retail Inventory',
      timestamp: detail.retailerInventory.updatedAt,
      details: detail.retailerInventory.note,
      metadata: detail.retailerInventory
    })
  }

  if (detail.sale?.soldAt) {
    steps.push({
      event: 'Customer Sale',
      timestamp: detail.sale.soldAt,
      details: detail.sale.customerName,
      metadata: detail.sale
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
