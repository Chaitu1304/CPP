import React, { useEffect, useMemo, useState } from 'react'
import { getAuthHeader } from '../../auth'
import { useToast } from '../../contexts/ToastContext'
import { apiFetch } from '../../utils/api'
import { RefreshCw, Users, Package, ArrowRightLeft, Truck, Factory, Store, ShoppingBag } from 'lucide-react'

const ROLE_OPTIONS = ['manufacturer','distributor','retailer','consumer','admin']
const ROLE_ICONS = {
  manufacturer: Factory,
  distributor: Truck,
  retailer: Store,
  consumer: ShoppingBag,
  admin: Users
}

export default function AdminPanel({ user }){
  const [products, setProducts] = useState([])
  const [users, setUsers] = useState([])
  const [roleDrafts, setRoleDrafts] = useState({})
  const [productStatus, setProductStatus] = useState('')
  const [userStatus, setUserStatus] = useState('')
  const [newUser, setNewUser] = useState({ name:'', email:'', password:'', role:'manufacturer' })
  const [creatingUser, setCreatingUser] = useState(false)
  const [activeTab, setActiveTab] = useState('products')
  const adminId = user?._id || user?.id
  const { showToast } = useToast()

  useEffect(() => {
    refreshProducts()
    refreshUsers()
  }, [])

  async function refreshProducts(){
    try {
      setProductStatus('Loading products...')
      const res = await apiFetch('/api/products?includeHidden=true', { headers: getAuthHeader() })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Unable to load products')
      setProducts(Array.isArray(data) ? data : (data.products || []))
      setProductStatus('')
    } catch (err) {
      console.error(err)
      setProductStatus('Error: ' + (err.message || err))
    }
  }

  async function refreshUsers(){
    try {
      setUserStatus('Loading users...')
      const res = await apiFetch('/api/users?includePending=true', { headers: getAuthHeader() })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Unable to load users')
      setUsers(data.users || [])
      setUserStatus('')
    } catch (err) {
      console.error(err)
      setUserStatus('Error: ' + (err.message || err))
    }
  }

  const productStatusSummary = useMemo(() => summarizeStatus(products), [products])
  const approvedUsers = useMemo(() => users.filter(u => u.approved), [users])
  const pendingUsers = useMemo(() => users.filter(u => !u.approved), [users])

  function handleRoleDraft(userId, nextRole){
    setRoleDrafts(prev => ({ ...prev, [userId]: nextRole }))
  }

  async function applyRole(userId){
    const userRecord = users.find(u => u._id === userId)
    const nextRole = roleDrafts[userId] ?? userRecord?.role
    if (!userRecord || !nextRole || nextRole === userRecord.role) return
    try {
      setUserStatus(`Updating role for ${userRecord.name}...`)
      const res = await apiFetch(`/api/users/${userId}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ role: nextRole })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Unable to update role')
      setRoleDrafts(prev => {
        const clone = { ...prev }
        delete clone[userId]
        return clone
      })
      setUserStatus('Role updated successfully')
      refreshUsers()
    } catch (err) {
      console.error(err)
      setUserStatus('Error: ' + (err.message || err))
    }
  }

  function handleNewUserField(field, value){
    setNewUser(prev => ({ ...prev, [field]: value }))
  }

  async function handleCreateUser(e){
    e.preventDefault()
    if (!newUser.name || !newUser.email || !newUser.password) {
      setUserStatus('Provide name, email, and password for the new user')
      return
    }
    try {
      setCreatingUser(true)
      setUserStatus(`Creating user ${newUser.name}...`)
      const res = await apiFetch('/api/users', {
        method:'POST',
        headers:{ 'Content-Type':'application/json', ...getAuthHeader() },
        body: JSON.stringify(newUser)
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Unable to create user')
      showToast(`User ${data.user?.email || newUser.email} created`, 'success')
      setNewUser({ name:'', email:'', password:'', role:'manufacturer' })
      setUserStatus('New user added successfully')
      refreshUsers()
    } catch (err) {
      console.error(err)
      setUserStatus('Error: ' + (err.message || err))
      showToast(err.message || 'Unable to create user', 'error')
    } finally {
      setCreatingUser(false)
    }
  }

  async function removeUser(userId){
    const userRecord = users.find(u => u._id === userId)
    if (!userRecord) return
    if (userId === adminId) {
      setUserStatus('You cannot delete your own account')
      showToast('You cannot delete your own account', 'warning')
      return
    }
    const confirmed = window.confirm(`Remove user ${userRecord.name || userRecord.email}?`)
    if (!confirmed) return
    try {
      setUserStatus(`Removing ${userRecord.name || userRecord.email}...`)
      const res = await apiFetch(`/api/users/${userId}`, {
        method:'DELETE',
        headers: getAuthHeader()
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Unable to remove user')
      showToast(`Removed ${userRecord.email}`, 'info')
      setUserStatus('User removed')
      refreshUsers()
    } catch (err) {
      console.error(err)
      setUserStatus('Error: ' + (err.message || err))
      showToast(err.message || 'Unable to remove user', 'error')
    }
  }

  async function approveUser(userId){
    const userRecord = users.find(u => u._id === userId)
    if (!userRecord) return
    try {
      setUserStatus(`Approving ${userRecord.name || userRecord.email}...`)
      const res = await apiFetch(`/api/users/${userId}/approve`, {
        method:'POST',
        headers: getAuthHeader()
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Unable to approve user')
      showToast(`Approved ${userRecord.email}`, 'success')
      setUserStatus('User approved')
      refreshUsers()
    } catch (err) {
      console.error(err)
      setUserStatus('Error: ' + (err.message || err))
      showToast(err.message || 'Unable to approve user', 'error')
    }
  }

  function refreshAll(){
    refreshProducts()
    refreshUsers()
  }

  const tabs = [
    { id: 'products', label: 'Products', icon: Package },
    { id: 'users', label: 'Users', icon: Users },
  ]

  return (
    <section className="max-w-7xl mx-auto p-4 sm:p-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-purple-500 flex items-center justify-center">
              <Users className="w-4 h-4 text-white" />
            </div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">Admin Panel</h2>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Manage products and users</p>
        </div>
        <button 
          type="button" 
          onClick={refreshAll} 
          className="flex items-center gap-2 bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors text-sm"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl mb-6 overflow-x-auto">
        {tabs.map(tab => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Products Tab */}
      {activeTab === 'products' && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-1">All Products</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm">{products.length} total products tracked</p>
            </div>
            <button type="button" onClick={refreshProducts} className="flex items-center gap-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-semibold py-1.5 px-3 rounded-lg transition-colors text-sm">
              <RefreshCw className="w-3.5 h-3.5" />
              Reload
            </button>
          </div>
          {productStatus && <p className="text-slate-500 dark:text-slate-400 text-sm mb-4">{productStatus}</p>}
          
          {/* Status Summary Pills */}
          <div className="flex flex-wrap gap-2 mb-4">
            {productStatusSummary.map(([status, count]) => (
              <span key={status} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                {status}: <strong>{count}</strong>
              </span>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  <th className="text-left py-3 px-2 text-slate-600 dark:text-slate-300 font-semibold text-sm">Product</th>
                  <th className="text-left py-3 px-2 text-slate-600 dark:text-slate-300 font-semibold text-sm">Status</th>
                  <th className="text-left py-3 px-2 text-slate-600 dark:text-slate-300 font-semibold text-sm">Owner</th>
                  <th className="text-left py-3 px-2 text-slate-600 dark:text-slate-300 font-semibold text-sm">Transfers</th>
                  <th className="text-left py-3 px-2 text-slate-600 dark:text-slate-300 font-semibold text-sm">Updated</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-slate-500 dark:text-slate-400 py-4 px-2">No products to display.</td>
                  </tr>
                )}
                {products.map(product => (
                  <tr key={product._id || product.productId} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                    <td className="py-3 px-2">
                      <strong className="text-slate-800 dark:text-white text-sm">{product.name || product.productId}</strong>
                      <p className="text-slate-400 dark:text-slate-500 text-xs font-mono">{product.productId}</p>
                    </td>
                    <td className="py-3 px-2">
                      <span className="inline-flex px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                        {product.status || product.productionStatus || 'Unknown'}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-slate-600 dark:text-slate-300 text-sm">{formatOwner(product.owner)}</td>
                    <td className="py-3 px-2">
                      <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 text-sm">
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        {product.history?.length || 0}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-slate-500 dark:text-slate-400 text-xs">{formatDate(product.updatedAt || product.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-1">User Management</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm">{approvedUsers.length} active, {pendingUsers.length} pending approval</p>
            </div>
            <button type="button" onClick={refreshUsers} className="flex items-center gap-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-semibold py-1.5 px-3 rounded-lg transition-colors text-sm">
              <RefreshCw className="w-3.5 h-3.5" />
              Reload
            </button>
          </div>
          {userStatus && <p className="text-slate-500 dark:text-slate-400 text-sm mb-4">{userStatus}</p>}
          
          {/* Create User Form */}
          <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 mb-6">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-white mb-3">Create New User</h4>
            <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                value={newUser.name}
                onChange={e => handleNewUserField('name', e.target.value)}
                placeholder="Name"
                required
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors text-sm"
              />
              <input
                type="email"
                value={newUser.email}
                onChange={e => handleNewUserField('email', e.target.value)}
                placeholder="Email"
                required
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors text-sm"
              />
              <input
                type="password"
                value={newUser.password}
                onChange={e => handleNewUserField('password', e.target.value)}
                placeholder="Password"
                minLength={6}
                required
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors text-sm"
              />
              <select 
                value={newUser.role} 
                onChange={e => handleNewUserField('role', e.target.value)} 
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors text-sm"
              >
                {ROLE_OPTIONS.map(role => <option key={role} value={role}>{role}</option>)}
              </select>
              <button 
                type="submit" 
                disabled={creatingUser} 
                className="md:col-span-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-semibold py-2 px-4 rounded-lg transition-colors text-sm"
              >
                {creatingUser ? 'Creating…' : 'Add User'}
              </button>
            </form>
          </div>

          {/* Active Users */}
          <h4 className="text-sm font-semibold text-slate-800 dark:text-white mb-3">Active Users ({approvedUsers.length})</h4>
          <div className="overflow-x-auto mb-6">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  <th className="text-left py-3 px-2 text-slate-600 dark:text-slate-300 font-semibold text-sm">User</th>
                  <th className="text-left py-3 px-2 text-slate-600 dark:text-slate-300 font-semibold text-sm">Role</th>
                  <th className="text-left py-3 px-2 text-slate-600 dark:text-slate-300 font-semibold text-sm hidden sm:table-cell">Wallet</th>
                  <th className="text-left py-3 px-2 text-slate-600 dark:text-slate-300 font-semibold text-sm">Actions</th>
                </tr>
              </thead>
              <tbody>
                {approvedUsers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="text-slate-500 dark:text-slate-400 py-4 px-2">No approved users yet.</td>
                  </tr>
                )}
                {approvedUsers.map(account => {
                  const draftRole = roleDrafts[account._id] ?? account.role
                  const dirty = draftRole !== account.role
                  const disableSelfChange = account._id === adminId
                  const RoleIcon = ROLE_ICONS[account.role] || Users
                  return (
                    <tr key={account._id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                            <RoleIcon className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                          </div>
                          <div>
                            <strong className="text-slate-800 dark:text-white text-sm">{account.name}</strong>
                            <p className="text-slate-400 dark:text-slate-500 text-xs">{account.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <select 
                          value={draftRole} 
                          onChange={e => handleRoleDraft(account._id, e.target.value)} 
                          disabled={disableSelfChange} 
                          className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1 text-slate-800 dark:text-white text-sm focus:border-blue-500 focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {ROLE_OPTIONS.map(role => <option key={role} value={role}>{role}</option>)}
                        </select>
                      </td>
                      <td className="py-3 px-2 text-slate-500 dark:text-slate-400 text-xs font-mono hidden sm:table-cell">{account.ethAddress ? account.ethAddress.slice(0, 10) + '...' : '—'}</td>
                      <td className="py-3 px-2">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => applyRole(account._id)}
                            disabled={!dirty || disableSelfChange}
                            className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 dark:disabled:bg-slate-600 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-semibold py-1 px-3 rounded-lg transition-colors text-xs"
                          >
                            Update
                          </button>
                          <button
                            type="button"
                            onClick={() => removeUser(account._id)}
                            disabled={disableSelfChange}
                            className="bg-red-100 dark:bg-red-900/50 hover:bg-red-200 dark:hover:bg-red-900 disabled:opacity-50 disabled:cursor-not-allowed border border-red-300 dark:border-red-800 text-red-600 dark:text-red-300 font-semibold py-1 px-3 rounded-lg transition-colors text-xs"
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Pending Users */}
          {pendingUsers.length > 0 && (
            <>
              <h4 className="text-sm font-semibold text-slate-800 dark:text-white mb-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                Pending Approval ({pendingUsers.length})
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className="text-left py-3 px-2 text-slate-600 dark:text-slate-300 font-semibold text-sm">User</th>
                      <th className="text-left py-3 px-2 text-slate-600 dark:text-slate-300 font-semibold text-sm">Requested Role</th>
                      <th className="text-left py-3 px-2 text-slate-600 dark:text-slate-300 font-semibold text-sm">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingUsers.map(account => {
                      const RoleIcon = ROLE_ICONS[account.role] || Users
                      return (
                        <tr key={account._id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                          <td className="py-3 px-2">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                                <RoleIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                              </div>
                              <div>
                                <strong className="text-slate-800 dark:text-white text-sm">{account.name}</strong>
                                <p className="text-slate-400 dark:text-slate-500 text-xs">{account.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-2">
                            <span className="inline-flex px-2 py-1 rounded-lg text-xs font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 capitalize">
                              {account.role}
                            </span>
                          </td>
                          <td className="py-3 px-2">
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => approveUser(account._id)}
                                className="flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-1 px-3 rounded-lg transition-colors text-xs"
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => removeUser(account._id)}
                                className="bg-red-100 dark:bg-red-900/50 hover:bg-red-200 dark:hover:bg-red-900 border border-red-300 dark:border-red-800 text-red-600 dark:text-red-300 font-semibold py-1 px-3 rounded-lg transition-colors text-xs"
                              >
                                Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}

function summarizeStatus(products){
  const map = {}
  products.forEach(product => {
    const key = product.status || product.productionStatus || 'Unknown'
    map[key] = (map[key] || 0) + 1
  })
  return Object.entries(map).sort((a, b) => b[1] - a[1])
}

function formatOwner(owner){
  if (!owner) return '—'
  if (typeof owner === 'string') return owner
  const parts = [owner.name, owner.role].filter(Boolean)
  return parts.join(' · ') || '—'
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
