import React, { useEffect, useMemo, useState } from 'react'
import { ethers } from 'ethers'
import QRCode from 'qrcode'
import { getAuthHeader } from '../../auth'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../utils/api'

// Manufacturer panel covers create + dispatch
export default function ManufactureForm({ user, lockedView }){
  const [createForm, setCreateForm] = useState({
    name: '',
    description: '',
    origin: '',
    batchNumber: '',
    manufacturedAt: '',
    expiryDate: '',
    rawMaterials: ''
  })
  const [certFiles, setCertFiles] = useState([])
  const [qcFiles, setQcFiles] = useState([])
  const [createStatus, setCreateStatus] = useState('')
  const [qrDataUrl, setQrDataUrl] = useState(null)
  const [latestProduct, setLatestProduct] = useState(null)

  const [myProducts, setMyProducts] = useState([])
  const [distributors, setDistributors] = useState([])
  const [dispatchForm, setDispatchForm] = useState({
    productId: '',
    distributorId: '',
    distributorAddress: '',
    vehicle: '',
    driver: '',
    logisticsProvider: '',
    departureTime: '',
    arrivalEta: '',
    notes: ''
  })
  const [dispatchStatus, setDispatchStatus] = useState('')
  const { showToast } = useToast()

  useEffect(() => {
    loadMine()
    loadDistributors()
  }, [])

  function updateCreate(field, value){
    setCreateForm(prev => ({ ...prev, [field]: value }))
  }

  function updateDispatch(field, value){
    setDispatchForm(prev => ({ ...prev, [field]: value }))
  }

  async function loadMine(){
    try{
      const res = await apiFetch('/api/products/mine', { headers: { ...getAuthHeader() } })
      if (!res.ok) return
      const data = await res.json()
      setMyProducts(data)
    }catch(err){ console.error(err) }
  }

  async function refreshProduct(productId){
    try{
      const res = await apiFetch(`/api/products/detail/${productId}`, { headers: { ...getAuthHeader() } })
      if (!res.ok) return null
      const updated = await res.json()
      setMyProducts(prev => prev.map(p => p.productId === productId ? updated : p))
      return updated
    }catch(err){
      console.error('Failed to refresh product', err)
      return null
    }
  }

  async function loadDistributors(){
    try{
      const res = await apiFetch('/api/users?role=distributor', { headers: { ...getAuthHeader() } })
      if (!res.ok) return
      const data = await res.json()
      setDistributors(data.users || [])
    }catch(err){ console.error(err) }
  }

  const dispatchableProducts = useMemo(() => {
    return myProducts.filter(p => {
      const baseEligible = p.status === 'Created' || p.productionStatus === 'Manufactured'
      const hasPendingRequest = (p.transferRequests || []).some(r => r.status === 'Pending')
      return baseEligible && !hasPendingRequest
    })
  }, [myProducts])

  async function handleCreate(e){
    e.preventDefault()
    try{
      if (!window.ethereum) throw new Error('MetaMask not detected')
      setCreateStatus('Preparing MetaMask transaction...')
      const productId = `P-${Date.now()}`

      const cfgRes = await apiFetch('/api/config')
      if (!cfgRes.ok) throw new Error('Unable to load contract config')
      const cfg = await cfgRes.json()
      if (!cfg.address) throw new Error('Contract address missing')

      const provider = new ethers.providers.Web3Provider(window.ethereum)
      await provider.send('eth_requestAccounts', [])
      const signer = provider.getSigner()
      const contract = new ethers.Contract(cfg.address, cfg.abi, signer)

      const tx = await contract.addProduct(productId, createForm.name, createForm.origin || 'Unknown')
      setCreateStatus('Waiting for confirmation... ' + tx.hash)
      const receipt = await tx.wait()
      const addedEvent = receipt.events?.find(e => e.event === 'ProductAdded')
      const contractId = addedEvent?.args?.id ? Number(addedEvent.args.id) : undefined

      const metadataPayload = {
        productId,
        batchNumber: createForm.batchNumber,
        manufacturedAt: createForm.manufacturedAt,
        expiryDate: createForm.expiryDate
      }
      const metadataHash = ethers.utils.id(JSON.stringify(metadataPayload))

      const fd = new FormData()
      fd.append('productId', productId)
      fd.append('name', createForm.name)
      if (createForm.description) fd.append('description', createForm.description)
      if (createForm.origin) fd.append('origin', createForm.origin)
      if (createForm.batchNumber) fd.append('batchNumber', createForm.batchNumber)
      if (createForm.manufacturedAt) fd.append('manufacturedAt', createForm.manufacturedAt)
      if (createForm.expiryDate) fd.append('expiryDate', createForm.expiryDate)
      if (createForm.rawMaterials) fd.append('rawMaterials', createForm.rawMaterials)
      fd.append('metadataHash', metadataHash)
      fd.append('createTxHash', tx.hash)
      if (contractId !== undefined) fd.append('contractId', String(contractId))
      if (certFiles?.length) [...certFiles].forEach(f => fd.append('certifications', f))
      if (qcFiles?.length) [...qcFiles].forEach(f => fd.append('qcReports', f))

      const res = await apiFetch('/api/products/manufacture', {
        method: 'POST',
        headers: { ...getAuthHeader() },
        body: fd
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to persist product')

      const successMessage = 'Created product ' + data.product.productId
      setCreateStatus(successMessage)
      showToast(successMessage, 'success')
      setLatestProduct(data.product)
      const finalHash = data.metadataHash || metadataHash
      const qrPayload = JSON.stringify({ productId: data.product.productId, metadataHash: finalHash, contractId })
      const qr = await QRCode.toDataURL(qrPayload, { width: 240 })
      setQrDataUrl(qr)

      setCreateForm({ name: '', description: '', origin: '', batchNumber: '', manufacturedAt: '', expiryDate: '', rawMaterials: '' })
      setCertFiles([])
      setQcFiles([])
      window.dispatchEvent(new Event('product:created'))
      loadMine()
    }catch(err){
      console.error(err)
      const detail = err?.error?.message || err?.data?.message || err?.reason || err.message || 'Failed to create product'
      setCreateStatus('Error: ' + detail)
      showToast(detail, 'error')
    }
  }

  const manufacturerAddress = user?.ethAddress || ''

  async function handleDispatch(e){
    e.preventDefault()
    try{
      if (!window.ethereum) throw new Error('MetaMask not detected')
      const product = myProducts.find(p => p.productId === dispatchForm.productId)
      if (!product) throw new Error('Select a product to dispatch')
      let contractProduct = product
      if (!contractProduct.contractId) {
        const refreshed = await refreshProduct(product.productId)
        if (refreshed && refreshed.contractId) {
          contractProduct = refreshed
        }
      }
      if (!contractProduct.contractId) throw new Error('Product missing contract id')
      const distributor = distributors.find(d => d._id === dispatchForm.distributorId)
      if (!distributor) throw new Error('Select a distributor')
      let overrideAddress = (dispatchForm.distributorAddress || '').trim()
      if (overrideAddress && !overrideAddress.startsWith('0x')) {
        overrideAddress = '0x' + overrideAddress
      }
      if (overrideAddress && overrideAddress.length !== 42) {
        throw new Error('Override address must be a 42-character 0x-prefixed value')
      }
      const distributorAddress = (overrideAddress || distributor.ethAddress || '').toLowerCase()
      if (!distributorAddress) throw new Error('Distributor missing Ethereum address. Provide an override address to proceed.')
      if (!distributorAddress) throw new Error('Distributor missing Ethereum address. Provide an override address to proceed.')

      setDispatchStatus('Sending dispatch transaction...')
      const cfgRes = await apiFetch('/api/config')
      const cfg = await cfgRes.json()
      const provider = new ethers.providers.Web3Provider(window.ethereum)
      await provider.send('eth_requestAccounts', [])
      const signer = provider.getSigner()
      const signerAddress = (await signer.getAddress()).toLowerCase()
      const contract = new ethers.Contract(cfg.address, cfg.abi, signer)
      let onchainOwner = ''
      try {
        const onchain = await contract.getProduct(contractProduct.contractId)
        onchainOwner = (onchain?.[5] || '').toLowerCase()
      } catch (lookupErr) {
        console.warn('Unable to read on-chain owner', lookupErr)
      }
      let ownerDisplay = contractProduct.ownerAddress || manufacturerAddress || ''
      const ownerAddress = ownerDisplay ? ownerDisplay.toLowerCase() : ''
      if (!ownerDisplay && onchainOwner) {
        ownerDisplay = onchainOwner
      }
      const normalizedOwner = ownerDisplay ? ownerDisplay.toLowerCase() : ''
      if (!normalizedOwner) {
        throw new Error('Link your manufacturer wallet (Dashboard → Wallet Link) before dispatching so we know which MetaMask account should sign.')
      }
      if (signerAddress !== normalizedOwner) {
        throw new Error(`Switch MetaMask to ${ownerDisplay} (manufacturer wallet) before requesting a transfer.`)
      }
      if (onchainOwner && onchainOwner !== signerAddress) {
        throw new Error(`On-chain owner is ${onchainOwner}. Finish the previous distributor handover or switch to that wallet.`)
      }

      const logisticsPayload = JSON.stringify({
        productId: product.productId,
        distributor: distributorAddress,
        vehicle: dispatchForm.vehicle,
        departureTime: dispatchForm.departureTime,
        arrivalEta: dispatchForm.arrivalEta
      })
      const logisticsHash = ethers.utils.id(logisticsPayload)

      const tx = await contract.requestTransfer(contractProduct.contractId, distributorAddress, logisticsHash)
      setDispatchStatus('Waiting for request confirmation... ' + tx.hash)
      const receipt = await tx.wait()
      const requestedEvent = receipt.events?.find(e => e.event === 'TransferRequested')
      let requestId = requestedEvent?.args?.requestId ? Number(requestedEvent.args.requestId) : undefined
      if (!requestId) {
        const count = await contract.transferRequestCount()
        requestId = Number(count)
      }

      const res = await apiFetch(`/api/products/${product.productId}/transfer-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({
          requestId,
          distributorId: distributor._id,
          distributorAddress,
          vehicle: dispatchForm.vehicle,
          driver: dispatchForm.driver,
          logisticsProvider: dispatchForm.logisticsProvider,
          departureTime: dispatchForm.departureTime,
          arrivalEta: dispatchForm.arrivalEta,
          notes: dispatchForm.notes,
          requestTxHash: tx.hash,
          logisticsHash
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to persist transfer request')
      const successMessage = 'Transfer request recorded for ' + data.product.productId + '. Waiting for distributor confirmation.'
      setDispatchStatus(successMessage)
      showToast(successMessage, 'success')
      setDispatchForm({ productId: '', distributorId: '', distributorAddress: '', vehicle: '', driver: '', logisticsProvider: '', departureTime: '', arrivalEta: '', notes: '' })
      loadMine()
    }catch(err){
      console.error(err)
      const detail = err?.error?.message || err?.data?.message || err?.reason || err.message || 'Failed to dispatch product'
      setDispatchStatus('Error: ' + detail)
      showToast(detail, 'error')
    }
  }

  const navItems = useMemo(() => ([
    { id: 'manufacturer-create', label: 'Create Product' },
    { id: 'manufacturer-transfer', label: 'Dispatch Request' }
  ]), [])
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
  const panelStyle = (viewId) => ({ display: (lockedView ? lockedView === viewId : activeView === viewId) ? 'block' : 'none' })

  return (
    <section className="max-w-6xl mx-auto p-5 space-y-6">
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm" id="manufacturer-create" style={panelStyle('manufacturer-create')}>
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-6">Create Product (On-Chain)</h3>
        <form onSubmit={handleCreate} className="space-y-4">
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Name</span>
            <input value={createForm.name} onChange={e=>updateCreate('name', e.target.value)} required className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Description</span>
            <input value={createForm.description} onChange={e=>updateCreate('description', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Origin</span>
            <input value={createForm.origin} onChange={e=>updateCreate('origin', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Batch #</span>
            <input value={createForm.batchNumber} onChange={e=>updateCreate('batchNumber', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Manufactured At</span>
            <input type="date" value={createForm.manufacturedAt} onChange={e=>updateCreate('manufacturedAt', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Expiry Date</span>
            <input type="date" value={createForm.expiryDate} onChange={e=>updateCreate('expiryDate', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Raw Materials</span>
            <input value={createForm.rawMaterials} onChange={e=>updateCreate('rawMaterials', e.target.value)} placeholder="comma separated or JSON" className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Certifications</span>
            <input type="file" multiple onChange={e=>setCertFiles(e.target.files)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors file:mr-4 file:py-1 file:px-3 file:rounded file:border-0 file:bg-blue-600 file:text-white file:font-semibold hover:file:bg-blue-700" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">QC Reports</span>
            <input type="file" multiple onChange={e=>setQcFiles(e.target.files)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors file:mr-4 file:py-1 file:px-3 file:rounded file:border-0 file:bg-blue-600 file:text-white file:font-semibold hover:file:bg-blue-700" />
          </label>
          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition-colors">Register Product</button>
        </form>
        {createStatus && <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{createStatus}</p>}
        {qrDataUrl && latestProduct && (
          <div className="mt-6 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-center shadow-sm">
            <h4 className="text-base font-semibold text-slate-800 dark:text-white mb-3">Product QR</h4>
            <img src={qrDataUrl} alt="product qr" className="mx-auto mb-2" />
            <small className="text-slate-400 dark:text-slate-500">ID: {latestProduct.productId}</small>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm" id="manufacturer-transfer" style={panelStyle('manufacturer-transfer')}>
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-6">Request Distributor Transfer</h3>
        <form onSubmit={handleDispatch} className="space-y-4">
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Product</span>
            <select value={dispatchForm.productId} onChange={e=>updateDispatch('productId', e.target.value)} required className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors">
              <option value="">Select product</option>
              {dispatchableProducts.map(p => (
                <option key={p.productId} value={p.productId}>{p.productId} — {p.name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Distributor</span>
            <select value={dispatchForm.distributorId} onChange={e=>updateDispatch('distributorId', e.target.value)} required className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors">
              <option value="">Select distributor</option>
              {distributors.map(d => (
                <option key={d._id} value={d._id}>
                  {d.name}{d.ethAddress ? ` - ${d.ethAddress.slice(0,6)}...${d.ethAddress.slice(-4)}` : ' - wallet not linked'}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Distributor Wallet Override</span>
            <input value={dispatchForm.distributorAddress} onChange={e=>updateDispatch('distributorAddress', e.target.value)} placeholder="0x..." className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          {distributors.some(d => !d.ethAddress) && (
            <p className="text-slate-400 dark:text-slate-500 text-sm">If a distributor has no wallet linked, paste their Ethereum address above to override for this dispatch.</p>
          )}
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Vehicle</span>
            <input value={dispatchForm.vehicle} onChange={e=>updateDispatch('vehicle', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Driver</span>
            <input value={dispatchForm.driver} onChange={e=>updateDispatch('driver', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Logistics Provider</span>
            <input value={dispatchForm.logisticsProvider} onChange={e=>updateDispatch('logisticsProvider', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Departure</span>
            <input type="datetime-local" value={dispatchForm.departureTime} onChange={e=>updateDispatch('departureTime', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Arrival ETA</span>
            <input type="datetime-local" value={dispatchForm.arrivalEta} onChange={e=>updateDispatch('arrivalEta', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors" />
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-1.5 block">Notes</span>
            <textarea value={dispatchForm.notes} onChange={e=>updateDispatch('notes', e.target.value)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors h-24 resize-none" />
          </label>
          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition-colors">Request Transfer</button>
        </form>
        {dispatchStatus && <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{dispatchStatus}</p>}
      </div>
    </section>
  )
}

