import React, { useState } from 'react'
import { getAuthHeader } from '../auth'
import { useToast } from '../contexts/ToastContext'
import { apiFetch } from '../utils/api'
import { Factory, Package, FileText, Calendar, Layers, Upload } from 'lucide-react'

export default function Manufacture(){
  const [name,setName] = useState('')
  const [desc,setDesc] = useState('')
  const [batch,setBatch] = useState('')
  const [expiry,setExpiry] = useState('')
  const [rawMaterials,setRawMaterials] = useState('')
  const [certFiles,setCertFiles] = useState(null)
  const [qcFiles,setQcFiles] = useState(null)
  const [loading, setLoading] = useState(false)
  const { showToast } = useToast()

  async function handleSubmit(e){
    e.preventDefault()
    if (loading) return
    try{
      setLoading(true)
      const fd = new FormData()
      fd.append('name', name)
      fd.append('description', desc)
      fd.append('batchNumber', batch)
      fd.append('expiryDate', expiry)
      fd.append('rawMaterials', rawMaterials)
      if (certFiles) for (let i=0;i<certFiles.length;i++) fd.append('certifications', certFiles[i])
      if (qcFiles) for (let i=0;i<qcFiles.length;i++) fd.append('qcReports', qcFiles[i])

      const res = await apiFetch('/api/products/manufacture', { method: 'POST', headers: { ...getAuthHeader() }, body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Manufacture failed')
      showToast('Product created: ' + data.product.productId, 'success')
      window.dispatchEvent(new Event('product:created'))
      // Reset form
      setName('')
      setDesc('')
      setBatch('')
      setExpiry('')
      setRawMaterials('')
      setCertFiles(null)
      setQcFiles(null)
    }catch(err){
      console.error(err)
      showToast(err.message || 'Manufacture failed', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center">
            <Factory className="w-4 h-4 text-white" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">Manufacture Product</h2>
        </div>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Create a new blockchain-verified product</p>
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="text-slate-700 dark:text-slate-300 text-sm font-medium mb-1.5 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-slate-400" />
              Product Name *
            </span>
            <input 
              value={name} 
              onChange={e=>setName(e.target.value)} 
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
              value={desc} 
              onChange={e=>setDesc(e.target.value)}
              rows={3}
              placeholder="Product description"
              className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2.5 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all text-sm resize-none"
            />
          </label>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-slate-700 dark:text-slate-300 text-sm font-medium mb-1.5 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-slate-400" />
                Batch Number
              </span>
              <input 
                value={batch} 
                onChange={e=>setBatch(e.target.value)}
                placeholder="e.g., BATCH-2026-001"
                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2.5 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all text-sm"
              />
            </label>
            
            <label className="block">
              <span className="text-slate-700 dark:text-slate-300 text-sm font-medium mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Expiry Date
              </span>
              <input 
                type="date" 
                value={expiry} 
                onChange={e=>setExpiry(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2.5 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all text-sm"
              />
            </label>
          </div>
          
          <label className="block">
            <span className="text-slate-700 dark:text-slate-300 text-sm font-medium mb-1.5 block">Raw Materials</span>
            <input 
              value={rawMaterials} 
              onChange={e=>setRawMaterials(e.target.value)}
              placeholder="Comma-separated list of materials"
              className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2.5 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all text-sm"
            />
          </label>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-slate-700 dark:text-slate-300 text-sm font-medium mb-1.5 flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-slate-400" />
                Certifications
              </span>
              <div className="relative">
                <input 
                  type="file" 
                  multiple 
                  onChange={e=>setCertFiles(e.target.files)}
                  className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-all text-sm file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:bg-blue-600 file:text-white file:text-xs file:font-medium hover:file:bg-blue-700 file:cursor-pointer"
                />
              </div>
              {certFiles && <p className="text-xs text-slate-500 mt-1">{certFiles.length} file(s) selected</p>}
            </label>
            
            <label className="block">
              <span className="text-slate-700 dark:text-slate-300 text-sm font-medium mb-1.5 flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-slate-400" />
                QC Reports
              </span>
              <div className="relative">
                <input 
                  type="file" 
                  multiple 
                  onChange={e=>setQcFiles(e.target.files)}
                  className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-all text-sm file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:bg-blue-600 file:text-white file:text-xs file:font-medium hover:file:bg-blue-700 file:cursor-pointer"
                />
              </div>
              {qcFiles && <p className="text-xs text-slate-500 mt-1">{qcFiles.length} file(s) selected</p>}
            </label>
          </div>
          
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
                  <Factory className="w-4 h-4" />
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
