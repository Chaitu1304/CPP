import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { getAuthHeader } from '../auth'
import { apiFetch } from '../utils/api'
import { LayoutDashboard, Factory, Truck, Store, Package, Settings, ArrowRight, Users, ArrowRightLeft, TrendingUp, Activity, ShoppingBag, RefreshCw, Plus, Send, Inbox, CheckCircle, QrCode, ClipboardList, ShoppingCart, Search, Clock, AlertCircle } from 'lucide-react'

const ROLE_ICONS = {
  manufacturer: Factory,
  distributor: Truck,
  retailer: Store,
  consumer: ShoppingBag,
  admin: Users
}

const ROLE_INFO = {
  admin: {
    icon: Settings,
    gradient: 'from-purple-600 to-purple-700',
    title: 'Admin Dashboard',
    description: 'Manage users, approve registrations, and oversee platform operations.',
    actions: ['Manage Users', 'Approve Products', 'View Analytics']
  },
  manufacturer: {
    icon: Factory,
    gradient: 'from-blue-600 to-blue-700',
    title: 'Manufacturer Hub',
    description: 'Create blockchain-verified products and initiate transfers to distributors.',
    actions: ['Create Products', 'Transfer to Distributor', 'Track Inventory']
  },
  distributor: {
    icon: Truck,
    gradient: 'from-green-600 to-green-700',
    title: 'Distributor Center',
    description: 'Receive shipments, verify authenticity, and manage logistics.',
    actions: ['Incoming Shipments', 'Verify Products', 'Transfer to Retailer']
  },
  retailer: {
    icon: Store,
    gradient: 'from-orange-600 to-orange-700',
    title: 'Retailer Dashboard',
    description: 'Manage store inventory, process transfers, and complete sales.',
    actions: ['View Inventory', 'Process Transfers', 'Record Sales']
  },
  consumer: {
    icon: Package,
    gradient: 'from-indigo-600 to-indigo-700',
    title: 'Consumer Portal',
    description: 'Verify product authenticity and trace supply chain history.',
    actions: ['Verify Products', 'View History', 'Report Issues']
  }
}

export default function Dashboard(){
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [products, setProducts] = useState([])
  const [users, setUsers] = useState([])
  const [roleStats, setRoleStats] = useState({ products: 0, transfers: 0, activity: 0, pending: 0, recentItems: [], pendingItems: [] })

  const loadProfile = useCallback(async () => {
    setLoading(true)
    try{
      const res = await apiFetch('/api/auth/me',{ headers: getAuthHeader() })
      if (!res.ok) throw new Error('Not authenticated')
      const j = await res.json()
      setUser(j.user)
    }catch(err){
      setUser(null)
    }finally{ setLoading(false) }
  },[])

  const loadAdminData = useCallback(async () => {
    try {
      const [prodRes, userRes] = await Promise.all([
        apiFetch('/api/products?includeHidden=true', { headers: getAuthHeader() }),
        apiFetch('/api/users?includePending=true', { headers: getAuthHeader() })
      ])
      if (prodRes.ok) {
        const data = await prodRes.json()
        setProducts(Array.isArray(data) ? data : (data.products || []))
      }
      if (userRes.ok) {
        const data = await userRes.json()
        setUsers(data.users || [])
      }
    } catch (err) {
      console.error('Failed to load admin data', err)
    }
  },[])

  const loadRoleStats = useCallback(async () => {
    try {
      const res = await apiFetch('/api/products/stats', { headers: getAuthHeader() })
      if (res.ok) {
        const data = await res.json()
        setRoleStats(data)
      }
    } catch (err) {
      console.error('Failed to load role stats', err)
    }
  },[])

  useEffect(()=>{
    loadProfile()
    function onAuth(){ loadProfile() }
    window.addEventListener('auth:changed', onAuth)
    return ()=> window.removeEventListener('auth:changed', onAuth)
  },[loadProfile])

  useEffect(() => {
    if (user?.role?.toLowerCase() === 'admin') {
      loadAdminData()
    } else if (user) {
      loadRoleStats()
    }
  }, [user, loadAdminData, loadRoleStats])

  // Analytics for admin
  const analytics = useMemo(() => {
    if (!products.length) return null
    
    let totalTransfers = 0
    let todayTransfers = 0
    let weekTransfers = 0
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const weekAgo = new Date(today)
    weekAgo.setDate(weekAgo.getDate() - 7)

    products.forEach(p => {
      if (p.history && Array.isArray(p.history)) {
        totalTransfers += p.history.length
        p.history.forEach(h => {
          const historyDate = new Date(h.timestamp || h.date || h.createdAt)
          if (historyDate >= today) todayTransfers++
          if (historyDate >= weekAgo) weekTransfers++
        })
      }
    })

    const statusCounts = {}
    products.forEach(p => {
      const status = p.status || p.productionStatus || 'Unknown'
      statusCounts[status] = (statusCounts[status] || 0) + 1
    })

    const roleCounts = {}
    users.forEach(u => {
      if (u.approved) {
        const role = u.role || 'unknown'
        roleCounts[role] = (roleCounts[role] || 0) + 1
      }
    })

    const dailyActivity = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      date.setHours(0, 0, 0, 0)
      const nextDate = new Date(date)
      nextDate.setDate(nextDate.getDate() + 1)
      
      let count = 0
      products.forEach(p => {
        const created = new Date(p.createdAt)
        if (created >= date && created < nextDate) count++
        if (p.history && Array.isArray(p.history)) {
          p.history.forEach(h => {
            const historyDate = new Date(h.timestamp || h.date || h.createdAt)
            if (historyDate >= date && historyDate < nextDate) count++
          })
        }
      })
      
      dailyActivity.push({
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
        count
      })
    }

    let todayProducts = 0
    let weekProducts = 0
    products.forEach(p => {
      const created = new Date(p.createdAt)
      if (created >= today) todayProducts++
      if (created >= weekAgo) weekProducts++
    })

    return {
      totalTransfers,
      todayTransfers,
      weekTransfers,
      statusCounts,
      roleCounts,
      dailyActivity,
      todayProducts,
      weekProducts,
      maxDailyActivity: Math.max(...dailyActivity.map(d => d.count), 1)
    }
  }, [products, users])

  const approvedUsers = useMemo(() => users.filter(u => u.approved), [users])
  const pendingUsers = useMemo(() => users.filter(u => !u.approved), [users])
  const recentProducts = useMemo(() => products.slice(0, 5), [products])
  const productStatusSummary = useMemo(() => {
    const map = {}
    products.forEach(p => {
      const key = p.status || p.productionStatus || 'Unknown'
      map[key] = (map[key] || 0) + 1
    })
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [products])

  if (loading) return (
    <div className="flex items-center justify-center min-h-[300px]">
      <span className="spinner"></span>
      <span className="ml-2 text-slate-500 dark:text-slate-400 text-sm">Loading...</span>
    </div>
  )
  
  if (!user) return (
    <div className="flex flex-col items-center justify-center min-h-[300px] text-slate-500 dark:text-slate-400">
      <Package className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-3" />
      <p className="text-sm">Please login to see your dashboard</p>
    </div>
  )

  const role = user.role?.toLowerCase() || 'consumer'
  const info = ROLE_INFO[role] || ROLE_INFO.consumer
  const IconComponent = info.icon

  return (
    <section className="flex flex-col gap-5">
      {/* Welcome Card */}
      <section className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm" id="dashboard-home-card">
        <div className={`bg-gradient-to-r ${info.gradient} p-5`}>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
              <IconComponent className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-white/70 text-xs font-medium uppercase tracking-wide">{info.title}</p>
              <h2 className="text-base font-semibold text-white">Welcome back, {user.name}</h2>
            </div>
          </div>
          <p className="text-white/80 text-sm leading-relaxed">
            {info.description}
          </p>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-700">
          <div className="flex flex-wrap gap-2">
            {info.actions.map((action, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-700 rounded-md border border-slate-200 dark:border-slate-600 text-xs font-medium text-slate-600 dark:text-slate-300">
                <ArrowRight className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                {action}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Admin Overview Analytics */}
      {role === 'admin' && analytics && (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard 
              icon={Package} 
              label="Total Products" 
              value={products.length} 
              subtext={`${analytics.todayProducts} today`}
              color="blue"
            />
            <StatCard 
              icon={Users} 
              label="Active Users" 
              value={approvedUsers.length} 
              subtext={`${pendingUsers.length} pending`}
              color="green"
            />
            <StatCard 
              icon={ArrowRightLeft} 
              label="Total Transfers" 
              value={analytics.totalTransfers} 
              subtext={`${analytics.todayTransfers} today`}
              color="violet"
            />
            <StatCard 
              icon={TrendingUp} 
              label="Weekly Activity" 
              value={analytics.weekTransfers} 
              subtext={`${analytics.weekProducts} products`}
              color="amber"
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Activity Chart */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Weekly Activity</h3>
                  <p className="text-slate-500 dark:text-slate-400 text-sm">Products & transfers over 7 days</p>
                </div>
                <div className="flex items-center gap-1.5 text-green-600 dark:text-green-400 text-sm font-medium">
                  <Activity className="w-4 h-4" />
                  Live
                </div>
              </div>
              <div className="h-48 flex items-end justify-between gap-2">
                {analytics.dailyActivity.map((day, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full flex flex-col items-center justify-end h-36">
                      <span className="text-xs text-slate-600 dark:text-slate-300 font-medium mb-1">
                        {day.count > 0 ? day.count : ''}
                      </span>
                      <div 
                        className="w-full max-w-[40px] bg-gradient-to-t from-blue-600 to-cyan-400 rounded-t-md transition-all hover:opacity-80"
                        style={{ height: `${Math.max((day.count / analytics.maxDailyActivity) * 100, 4)}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{day.day}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Product Status Distribution */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Product Status</h3>
                  <p className="text-slate-500 dark:text-slate-400 text-sm">Distribution by current status</p>
                </div>
              </div>
              <div className="space-y-3">
                {productStatusSummary.length > 0 ? (
                  productStatusSummary.slice(0, 5).map(([status, count]) => {
                    const percentage = products.length > 0 ? Math.round((count / products.length) * 100) : 0
                    const statusColors = {
                      'Manufactured': 'from-blue-500 to-blue-600',
                      'In Transit': 'from-amber-500 to-orange-500',
                      'Delivered': 'from-green-500 to-emerald-500',
                      'At Retailer': 'from-violet-500 to-purple-500',
                      'Sold': 'from-cyan-500 to-teal-500',
                      'default': 'from-slate-400 to-slate-500'
                    }
                    const color = statusColors[status] || statusColors.default
                    return (
                      <div key={status}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm text-slate-700 dark:text-slate-300">{status}</span>
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">{count} ({percentage}%)</span>
                        </div>
                        <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div 
                            className={`h-full bg-gradient-to-r ${color} rounded-full transition-all`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <p className="text-slate-500 dark:text-slate-400 text-center py-8">No products found</p>
                )}
              </div>
            </div>
          </div>

          {/* Users by Role & Recent Products */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Users by Role</h3>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(analytics.roleCounts).map(([r, count]) => {
                  const Icon = ROLE_ICONS[r] || Users
                  const colors = {
                    manufacturer: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
                    distributor: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
                    retailer: 'bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400',
                    consumer: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
                    admin: 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400'
                  }
                  return (
                    <div key={r} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colors[r] || 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-lg font-bold text-slate-900 dark:text-white">{count}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{r}s</p>
                      </div>
                    </div>
                  )
                })}
                {Object.keys(analytics.roleCounts).length === 0 && (
                  <p className="col-span-2 text-slate-500 dark:text-slate-400 text-center py-4">No users found</p>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Recent Products</h3>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {recentProducts.map(product => (
                  <div key={product._id || product.productId} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shrink-0">
                      <Package className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{product.name || 'Unnamed'}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{formatDate(product.createdAt)}</p>
                    </div>
                    <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 shrink-0">
                      {product.status || product.productionStatus || 'New'}
                    </span>
                  </div>
                ))}
                {recentProducts.length === 0 && (
                  <p className="text-slate-500 dark:text-slate-400 text-center py-4">No products yet</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Non-admin Quick Stats */}
      {role !== 'admin' && (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
                  <Package className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400 text-xs">Products</p>
                  <p className="text-xl font-bold text-slate-800 dark:text-white">{roleStats.products}</p>
                </div>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/50 flex items-center justify-center">
                  <Truck className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400 text-xs">Transfers</p>
                  <p className="text-xl font-bold text-slate-800 dark:text-white">{roleStats.transfers}</p>
                </div>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400 text-xs">Pending</p>
                  <p className="text-xl font-bold text-slate-800 dark:text-white">{roleStats.pending}</p>
                </div>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center">
                  <Activity className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400 text-xs">Activity</p>
                  <p className="text-xl font-bold text-slate-800 dark:text-white">{roleStats.activity}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions by Role */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {role === 'manufacturer' && (
                <>
                  <QuickActionBtn icon={Plus} label="Create Product" page="manufacturer-create" color="blue" />
                  <QuickActionBtn icon={Send} label="Dispatch Product" page="manufacturer-transfer" color="green" />
                  <QuickActionBtn icon={ClipboardList} label="My Products" page="public-products" color="violet" />
                  <QuickActionBtn icon={Clock} label="Pending Transfers" page="manufacturer-transfer" color="amber" />
                </>
              )}
              {role === 'distributor' && (
                <>
                  <QuickActionBtn icon={Inbox} label="Incoming Shipments" page="dist-incoming" color="blue" />
                  <QuickActionBtn icon={CheckCircle} label="Confirm Receipt" page="dist-receive" color="green" />
                  <QuickActionBtn icon={Send} label="Transfer to Retailer" page="dist-transfer" color="violet" />
                  <QuickActionBtn icon={ClipboardList} label="Inventory" page="dist-logs" color="amber" />
                </>
              )}
              {role === 'retailer' && (
                <>
                  <QuickActionBtn icon={Inbox} label="Incoming Stock" page="retail-pending" color="blue" />
                  <QuickActionBtn icon={CheckCircle} label="Confirm Receipt" page="retail-pending" color="green" />
                  <QuickActionBtn icon={ShoppingCart} label="Record Sale" page="retail-sale" color="violet" />
                  <QuickActionBtn icon={ClipboardList} label="Inventory" page="retail-inventory" color="amber" />
                </>
              )}
              {role === 'consumer' && (
                <>
                  <QuickActionBtn icon={QrCode} label="Verify Product" page="consumer-tools" color="blue" />
                  <QuickActionBtn icon={Search} label="Search Products" page="public-products" color="green" />
                  <QuickActionBtn icon={ClipboardList} label="Browse Catalog" page="public-products" color="violet" />
                  <QuickActionBtn icon={AlertCircle} label="Account Settings" page="account-security" color="amber" />
                </>
              )}
            </div>
          </div>

          {/* Recent Items & Pending */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Items */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">
                {role === 'manufacturer' ? 'Recent Products' : role === 'consumer' ? 'Recent Verifications' : 'Recent Inventory'}
              </h3>
              <div className="space-y-3">
                {roleStats.recentItems && roleStats.recentItems.length > 0 ? (
                  roleStats.recentItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shrink-0">
                        <Package className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{item.name || item.productId || 'Product'}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{formatDate(item.date)}</p>
                      </div>
                      <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 shrink-0">
                        {item.status || 'Active'}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-500 dark:text-slate-400 text-center py-8">No recent items</p>
                )}
              </div>
            </div>

            {/* Pending Items */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">
                {role === 'manufacturer' ? 'Pending Dispatches' : role === 'consumer' ? 'Tracked Products' : 'Pending Transfers'}
              </h3>
              <div className="space-y-3">
                {roleStats.pendingItems && roleStats.pendingItems.length > 0 ? (
                  roleStats.pendingItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shrink-0">
                        <Clock className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{item.name || item.productId || 'Product'}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {item.from ? `From: ${item.from}` : item.type === 'transfer_pending' ? 'Awaiting confirmation' : formatDate(item.date)}
                        </p>
                      </div>
                      <span className="px-2 py-1 rounded text-xs font-medium bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 shrink-0">
                        Pending
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <CheckCircle className="w-10 h-10 text-green-400 dark:text-green-500 mx-auto mb-2" />
                    <p className="text-slate-500 dark:text-slate-400">No pending items</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  )
}

function StatCard({ icon: Icon, label, value, subtext, color = 'blue' }){
  const colors = {
    blue: 'from-blue-500 to-blue-600 shadow-blue-500/25',
    green: 'from-green-500 to-emerald-600 shadow-green-500/25',
    violet: 'from-violet-500 to-purple-600 shadow-violet-500/25',
    amber: 'from-amber-500 to-orange-600 shadow-amber-500/25',
  }
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
      <div className="flex items-start justify-between">
        <div>
          <span className="text-slate-500 dark:text-slate-400 text-sm block mb-1">{label}</span>
          <strong className="text-2xl font-bold text-slate-800 dark:text-white block">{value}</strong>
          <span className="text-slate-400 dark:text-slate-500 text-xs">{subtext}</span>
        </div>
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${colors[color]} shadow-lg flex items-center justify-center`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
    </div>
  )
}

function QuickActionBtn({ icon: Icon, label, page, color = 'blue' }){
  const colorClasses = {
    blue: 'bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    green: 'bg-green-50 dark:bg-green-900/30 hover:bg-green-100 dark:hover:bg-green-900/50 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800',
    violet: 'bg-violet-50 dark:bg-violet-900/30 hover:bg-violet-100 dark:hover:bg-violet-900/50 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800',
    amber: 'bg-amber-50 dark:bg-amber-900/30 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  }
  
  function handleClick(){
    window.dispatchEvent(new CustomEvent('role-nav:set', { detail: { page } }))
  }
  
  return (
    <button
      onClick={handleClick}
      className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${colorClasses[color]}`}
    >
      <Icon className="w-6 h-6" />
      <span className="text-xs font-medium text-center">{label}</span>
    </button>
  )
}

function formatDate(value){
  if (!value) return '—'
  try {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return '—'
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch (err) {
    return '—'
  }
}
