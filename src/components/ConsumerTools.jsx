import React, { useMemo, useState } from 'react'
import { getAuthHeader } from '../auth'
import { DetailList, TimelineList, makeDetailSection, extractLogisticsSnapshot } from './TraceDetails'
import { useToast } from '../contexts/ToastContext'
import { apiFetch } from '../utils/api'
import { Search, CheckCircle, Package } from 'lucide-react'

export default function ConsumerTools() {
  const [productId, setProductId] = useState('')
  const [trace, setTrace] = useState(null)
  const { showToast } = useToast()

  async function handleTrace() {
    if (!productId) {
      showToast('Enter a product id first', 'warning')
      return
    }

    try {
      const res = await apiFetch(
        `/api/products/public/${productId}/trace`
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Trace failed')
      setTrace(data)
      showToast('Trace loaded', 'success')
    } catch (err) {
      console.error(err)
      const message = err.message || 'Trace failed'
      showToast(message, 'error')
      setTrace(null)
    }
  }

  async function logVerification(result) {
    if (!productId) {
      showToast('Enter product id first', 'warning')
      return
    }

    try {
      const res = await apiFetch(
        `/api/products/${productId}/verify`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader()
          },
          body: JSON.stringify({ result })
        }
      )

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Unable to log verification')

      showToast('Verification logged successfully', 'success')
    } catch (err) {
      console.error(err)
      const message = err.message || 'Unable to log verification'
      showToast(message, 'error')
    }
  }

  const presentation = useMemo(() => buildConsumerPresentation(trace), [trace])

  return (
    <section className="max-w-3xl mx-auto">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <Package className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <p className="text-blue-600 dark:text-blue-400 text-xs font-semibold uppercase tracking-wide">Customer Tools</p>
        </div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-1">Verify Product Authenticity</h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Scan or enter a product ID to retrieve provenance data.</p>
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm mb-4">
        <label className="block">
          <span className="text-slate-600 dark:text-slate-300 text-xs font-medium mb-1 block">Product / QR Code ID</span>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              value={productId}
              onChange={e => setProductId(e.target.value)}
              placeholder="Scan or enter product id"
              className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-md pl-8 pr-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors text-xs"
            />
          </div>
        </label>
      </div>

      {trace && (
        <div className="space-y-4 mb-4">
          {presentation.sections.map(section => (
            <DetailList key={section.title} title={section.title} data={section.data} />
          ))}
          {presentation.timeline && (
            <TimelineList title="Latest Activity" timeline={presentation.timeline} />
          )}
        </div>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={handleTrace}
          disabled={!productId}
          className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-medium py-2 px-4 rounded-md transition-colors text-xs"
        >
          <Search className="w-3.5 h-3.5" />
          Trace Product
        </button>
        <button
          type="button"
          onClick={() => logVerification('verified')}
          disabled={!productId}
          className="flex-1 flex items-center justify-center gap-2 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 border border-slate-200 dark:border-slate-600 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:cursor-not-allowed text-slate-700 dark:text-slate-200 font-medium py-2 px-4 rounded-md transition-colors text-xs"
        >
          <CheckCircle className="w-3.5 h-3.5" />
          Log Verification
        </button>
      </div>
    </section>
  )
}

function buildConsumerPresentation(trace) {
  if (!trace) return { sections: [], timeline: null }
  const product = trace.product || {}
  const timeline = trace.timeline || {}
  const sections = []
  const logisticsSnapshot = extractLogisticsSnapshot(product, timeline.logistics)

  const overview = makeDetailSection('Product Overview', {
    productId: product.productId,
    name: product.name,
    status: product.status || product.productionStatus,
    batchNumber: product.batchNumber,
    origin: product.origin
  })
  if (overview) sections.push(overview)

  const manufacturing = makeDetailSection('Manufacturing Details', {
    manufacturedAt: product.manufacturedAt,
    expiryDate: product.expiryDate,
    metadataHash: product.metadataHash,
    rawMaterials: product.rawMaterials
  })
  if (manufacturing) sections.push(manufacturing)

  const logistics = makeDetailSection('Current Logistics', logisticsSnapshot)
  if (logistics) sections.push(logistics)

  const distributor = makeDetailSection('Distributor Receipt', timeline.distributor?.receipt)
  if (distributor) sections.push(distributor)

  const retailer = makeDetailSection('Retailer Status', {
    inventory: timeline.retailer?.inventory,
    sale: timeline.retailer?.sale
  })
  if (retailer) sections.push(retailer)

  const onchain = makeDetailSection('On-Chain Proof', trace.onchain)
  if (onchain) sections.push(onchain)

  return {
    sections,
    timeline: buildConsumerTimeline(product, timeline, logisticsSnapshot)
  }
}

function buildConsumerTimeline(product, timeline, logisticsSnapshot) {
  const events = []
  if (timeline.manufacture?.manufacturedAt || product.manufacturedAt) {
    events.push({
      event: 'Manufactured',
      timestamp: timeline.manufacture?.manufacturedAt || product.manufacturedAt,
      details: timeline.manufacture?.batchNumber || product.batchNumber,
      metadata: {
        metadataHash: timeline.manufacture?.metadataHash || product.metadataHash,
        origin: product.origin
      }
    })
  }

  const logistics = logisticsSnapshot || timeline.logistics
  if (logistics && (logistics.departureTime || logistics.requestedAt)) {
    events.push({
      event: 'Dispatch & Transit',
      timestamp: logistics.departureTime || logistics.requestedAt,
      details: logistics.notes || logistics.logisticsProvider,
      metadata: logistics
    })
  }

  if (timeline.distributor?.receipt) {
    events.push({
      event: 'Distributor Receipt',
      timestamp: timeline.distributor.receipt.receivedAt,
      details: timeline.distributor.receipt.conditionNote,
      metadata: timeline.distributor.receipt
    })
  }

  if (timeline.retailer?.inventory) {
    events.push({
      event: 'Retail Inventory',
      timestamp: timeline.retailer.inventory.updatedAt,
      details: timeline.retailer.inventory.note,
      metadata: timeline.retailer.inventory
    })
  }

  if (timeline.retailer?.sale) {
    events.push({
      event: 'Customer Sale',
      timestamp: timeline.retailer.sale.soldAt,
      details: timeline.retailer.sale.customerName,
      metadata: timeline.retailer.sale
    })
  }

  return events.length ? events : null
}
