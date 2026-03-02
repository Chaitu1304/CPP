import React, { useEffect, useState } from 'react'
import { apiFetch } from '../utils/api'
import { Package, Search, Globe, ExternalLink, Clock, MapPin, RefreshCw, ChevronRight, X, ArrowRight, Factory, Truck, Store, ShoppingBag, CheckCircle, Copy, Check } from 'lucide-react'

export default function PublicProducts(){
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    fetchProducts()
    function onCreated(){ fetchProducts() }
    window.addEventListener('product:created', onCreated)
    return ()=> window.removeEventListener('product:created', onCreated)
  }, [])

  async function fetchProducts() {
    setLoading(true)
    try {
      const res = await apiFetch('/api/products')
      const data = await res.json()
      setProducts(Array.isArray(data) ? data : (data.products || []))
    } catch (err) {
      console.error('Failed to fetch products', err)
    } finally {
      setLoading(false)
    }
  }

  const filteredProducts = products.filter(p => {
    const term = search.toLowerCase()
    return (
      p.name?.toLowerCase().includes(term) ||
      p.productId?.toLowerCase().includes(term) ||
      p.origin?.toLowerCase().includes(term) ||
      p.status?.toLowerCase().includes(term)
    )
  })

  const statusColors = {
    'Manufactured': 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300',
    'In Transit': 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300',
    'Delivered': 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300',
    'At Retailer': 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300',
    'Sold': 'bg-cyan-100 dark:bg-cyan-900/40 text-cyan-700 dark:text-cyan-300',
    'default': 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
  }

  function formatDate(value){
    if (!value) return null
    try {
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return null
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    } catch { return null }
  }

  function formatDateTime(value){
    if (!value) return '—'
    try {
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return '—'
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' at ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } catch { return '—' }
  }

  function copyProductId(id){
    navigator.clipboard.writeText(id)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const historyIcons = {
    manufacturer: Factory,
    distributor: Truck,
    retailer: Store,
    consumer: ShoppingBag,
    default: Package
  }

  return (
    <section className="max-w-6xl mx-auto" id="public-products">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center">
              <Globe className="w-4 h-4 text-white" />
            </div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">Public Products</h2>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Browse and verify blockchain-tracked products</p>
        </div>
        <button 
          type="button" 
          onClick={fetchProducts}
          className="flex items-center gap-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-medium py-2 px-4 rounded-lg transition-colors text-sm"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search by name, ID, origin, or status..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-11 pr-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
        />
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <span className="spinner"></span>
          <span className="ml-3 text-slate-500 dark:text-slate-400 text-sm">Loading products...</span>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-12 text-center">
          <Package className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-slate-600 dark:text-slate-400 font-medium mb-1">
            {search ? 'No matching products found' : 'No products available'}
          </p>
          <p className="text-slate-400 dark:text-slate-500 text-sm">
            {search ? 'Try adjusting your search terms' : 'Products will appear here once created'}
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-500 dark:text-slate-400 text-sm">
              Showing <strong className="text-slate-700 dark:text-slate-300">{filteredProducts.length}</strong> product{filteredProducts.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProducts.map(product => (
              <div key={product._id || product.productId} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden hover:shadow-lg transition-shadow group">
                {/* Card Header */}
                <div className="p-4 border-b border-slate-100 dark:border-slate-700">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shrink-0">
                        <Package className="w-5 h-5 text-white" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-slate-800 dark:text-white truncate">{product.name || 'Unnamed Product'}</h3>
                        <p className="text-xs text-slate-400 dark:text-slate-500 font-mono truncate">{product.productId}</p>
                      </div>
                    </div>
                    <span className={`shrink-0 px-2 py-1 rounded-md text-xs font-medium ${statusColors[product.status] || statusColors.default}`}>
                      {product.status || 'Unknown'}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-3">
                  {product.origin && (
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-600 dark:text-slate-300">{product.origin}</span>
                    </div>
                  )}
                  {product.createdAt && (
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-600 dark:text-slate-300">{formatDate(product.createdAt)}</span>
                    </div>
                  )}
                  {product.history && product.history.length > 0 && (
                    <div className="flex items-center gap-2 text-sm">
                      <ExternalLink className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-600 dark:text-slate-300">{product.history.length} transfer{product.history.length !== 1 ? 's' : ''}</span>
                    </div>
                  )}
                </div>

                {/* Card Footer */}
                <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-700">
                  <button 
                    type="button"
                    onClick={() => setSelectedProduct(product)}
                    className="w-full flex items-center justify-center gap-2 text-blue-600 dark:text-blue-400 text-sm font-medium hover:text-blue-700 dark:hover:text-blue-300 transition-colors group-hover:gap-3"
                  >
                    View Details
                    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Product Details Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setSelectedProduct(null)}>
          <div 
            className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-600 to-cyan-500 p-5 relative">
              <button 
                onClick={() => setSelectedProduct(null)}
                className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-white/20 flex items-center justify-center">
                  <Package className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">{selectedProduct.name || 'Unnamed Product'}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-white/80 text-sm font-mono">{selectedProduct.productId}</span>
                    <button 
                      onClick={() => copyProductId(selectedProduct.productId)}
                      className="p-1 rounded hover:bg-white/20 transition-colors"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5 text-white/70" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-5 overflow-y-auto max-h-[60vh]">
              {/* Status & Info */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4">
                  <span className="text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wide">Status</span>
                  <div className="mt-1">
                    <span className={`inline-flex px-3 py-1 rounded-lg text-sm font-medium ${statusColors[selectedProduct.status] || statusColors.default}`}>
                      {selectedProduct.status || 'Unknown'}
                    </span>
                  </div>
                </div>
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4">
                  <span className="text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wide">Origin</span>
                  <p className="text-slate-800 dark:text-white font-medium mt-1 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    {selectedProduct.origin || '—'}
                  </p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4">
                  <span className="text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wide">Created</span>
                  <p className="text-slate-800 dark:text-white font-medium mt-1 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-400" />
                    {formatDateTime(selectedProduct.createdAt)}
                  </p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4">
                  <span className="text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wide">Transfers</span>
                  <p className="text-slate-800 dark:text-white font-medium mt-1 flex items-center gap-2">
                    <ExternalLink className="w-4 h-4 text-slate-400" />
                    {selectedProduct.history?.length || 0} transfer{(selectedProduct.history?.length || 0) !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>

              {/* Description */}
              {selectedProduct.description && (
                <div className="mb-6">
                  <h4 className="text-sm font-semibold text-slate-800 dark:text-white mb-2">Description</h4>
                  <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">{selectedProduct.description}</p>
                </div>
              )}

              {/* Supply Chain History */}
              <div>
                <h4 className="text-sm font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                  <Truck className="w-4 h-4 text-slate-400" />
                  Supply Chain History
                </h4>
                {selectedProduct.history && selectedProduct.history.length > 0 ? (
                  <div className="relative">
                    {/* Timeline Line */}
                    <div className="absolute left-5 top-8 bottom-8 w-0.5 bg-slate-200 dark:bg-slate-700"></div>
                    
                    <div className="space-y-4">
                      {selectedProduct.history.map((entry, index) => {
                        const role = entry.role?.toLowerCase() || entry.action?.toLowerCase() || 'default'
                        const Icon = historyIcons[role] || historyIcons.default
                        const isLast = index === selectedProduct.history.length - 1
                        return (
                          <div key={index} className="relative flex gap-4">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 z-10 ${
                              isLast 
                                ? 'bg-gradient-to-br from-green-500 to-emerald-600' 
                                : 'bg-slate-100 dark:bg-slate-700'
                            }`}>
                              {isLast ? (
                                <CheckCircle className="w-5 h-5 text-white" />
                              ) : (
                                <Icon className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                              )}
                            </div>
                            <div className="flex-1 bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="font-medium text-slate-800 dark:text-white text-sm">
                                    {entry.action || entry.status || 'Status Update'}
                                  </p>
                                  {entry.actor && (
                                    <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                                      by {typeof entry.actor === 'string' ? entry.actor : (entry.actor.name || entry.actor.email || 'Unknown')}
                                    </p>
                                  )}
                                </div>
                                <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
                                  {formatDateTime(entry.timestamp || entry.date || entry.createdAt)}
                                </span>
                              </div>
                              {entry.location && (
                                <p className="text-slate-500 dark:text-slate-400 text-xs mt-2 flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  {entry.location}
                                </p>
                              )}
                              {entry.notes && (
                                <p className="text-slate-600 dark:text-slate-300 text-xs mt-2 italic">"{entry.notes}"</p>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-6 text-center">
                    <Package className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                    <p className="text-slate-500 dark:text-slate-400 text-sm">No transfer history recorded yet</p>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                  Verified on blockchain
                </p>
                <button 
                  onClick={() => setSelectedProduct(null)}
                  className="px-4 py-2 bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
