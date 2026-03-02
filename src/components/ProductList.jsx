import React, { useEffect, useState } from 'react'
import { apiFetch } from '../utils/api'
import { Package } from 'lucide-react'

export default function ProductList() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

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
      setProducts(data)
    } catch (err) {
      console.error('Failed to fetch products', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
        <Package className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        Products
      </h2>
      {loading ? (
        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
          <span className="spinner"></span>
          <span className="text-sm">Loading...</span>
        </div>
      ) : products.length === 0 ? (
        <p className="text-slate-500 dark:text-slate-400 text-sm">No products yet.</p>
      ) : (
        <ul className="space-y-3">
          {products.map((p) => (
            <li key={p._id} className="bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <strong className="text-slate-800 dark:text-white text-sm">{p.name}</strong>
                  <span className="text-slate-500 dark:text-slate-400 ml-2 text-sm">— {p.origin}</span>
                </div>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-2 flex items-center gap-2">
                <span>ID: {p.productId}</span>
                <span>·</span>
                <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-medium bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400">
                  {p.status}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
