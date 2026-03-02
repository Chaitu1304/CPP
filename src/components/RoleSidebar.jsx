import React, { useEffect, useMemo, useState } from 'react'
import { 
  Home, Package, Wallet, Shield, Plus, Send, Inbox, Clock, 
  CheckCircle, FileCheck, Archive, ArrowRightLeft, Store, 
  PackageSearch, RefreshCw, ShoppingCart, Settings, Box,
  Factory, Truck, ChevronRight, User, LogOut
} from 'lucide-react'
import ThemeToggle from './ThemeToggle'
import { clearAuth } from '../auth'
import { useToast } from '../contexts/ToastContext'

const ICON_MAP = {
  'dashboard-home': Home,
  'public-products': Package,
  'wallet-link-card': Wallet,
  'account-security': Shield,
  'manufacturer-create': Plus,
  'manufacturer-transfer': Send,
  'dist-incoming': Inbox,
  'dist-pending': Clock,
  'dist-verify': CheckCircle,
  'dist-receive': FileCheck,
  'dist-logs': Archive,
  'dist-transfer': ArrowRightLeft,
  'retail-inventory': Store,
  'retail-pending': Clock,
  'retail-inspect': PackageSearch,
  'retail-update': RefreshCw,
  'retail-sale': ShoppingCart,
  'consumer-verify': PackageSearch,
  'admin-panel-nav': Settings
}

const ROLE_NAV = {
  manufacturer: {
    label: 'Manufacturer Desk',
    Icon: Factory,
    items: [
      { id: 'manufacturer-create', label: 'Create Product', page: 'manufacturer-create' },
      { id: 'manufacturer-transfer', label: 'Transfer Request', page: 'manufacturer-transfer' }
    ]
  },
  distributor: {
    label: 'Distributor Hub',
    Icon: Truck,
    items: [
      { id: 'dist-incoming', label: 'Incoming Shipments', page: 'dist-incoming' },
      { id: 'dist-pending', label: 'Pending Requests', page: 'dist-pending' },
      { id: 'dist-verify', label: 'Verify Shipment', page: 'dist-verify' },
      { id: 'dist-receive', label: 'Confirm Receipt', page: 'dist-receive' },
      { id: 'dist-logs', label: 'Storage Logs', page: 'dist-logs' },
      { id: 'dist-transfer', label: 'Transfer to Retailer', page: 'dist-transfer' }
    ]
  },
  retailer: {
    label: 'Retailer Desk',
    Icon: Store,
    items: [
      { id: 'retail-inventory', label: 'Store Inventory', page: 'retail-inventory' },
      { id: 'retail-pending', label: 'Pending Transfers', page: 'retail-pending' },
      { id: 'retail-inspect', label: 'Inspect Product', page: 'retail-inspect' },
      { id: 'retail-update', label: 'Update Stock', page: 'retail-update' },
      { id: 'retail-sale', label: 'Record Sale', page: 'retail-sale' }
    ]
  },
  consumer: {
    label: 'Consumer Tools',
    Icon: PackageSearch,
    items: [
      { id: 'consumer-verify', label: 'Verify Product', page: 'consumer-tools' }
    ]
  },
  admin: {
    label: 'Admin Controls',
    Icon: Settings,
    items: [
      { id: 'admin-panel-nav', label: 'Admin Panel', page: 'admin-panel' }
    ]
  }
}

function buildSections(role, hasWalletCard) {
  const sections = [
    {
      label: 'Overview',
      items: [
        { id: 'dashboard-home', label: 'Dashboard Home', targetId: 'dashboard-home', page: 'dashboard' },
        { id: 'public-products', label: 'Public Products', targetId: 'public-products', page: 'public-products' }
      ]
    }
  ]

  if (hasWalletCard) {
    sections[0].items.splice(1, 0, { id: 'wallet-link-card', label: 'Wallet Link', page: 'wallet-link' })
  }

  sections.push({
    label: 'Account',
    items: [
      { id: 'account-security', label: 'Account Security', page: 'account-security' }
    ]
  })

  const roleBlock = role ? ROLE_NAV[role.toLowerCase()] : null
  if (roleBlock) sections.push(roleBlock)
  return sections
}

export default function RoleSidebar({ user, isOpen = true, onClose, onToggle }) {
  const roleKey = user?.role?.toLowerCase?.() || user?.role
  const requiresWallet = ['manufacturer', 'distributor', 'retailer'].includes(roleKey)
  const sections = useMemo(() => buildSections(roleKey, requiresWallet), [roleKey, requiresWallet])
  const [activeId, setActiveId] = useState(sections[0].items[0]?.id)
  const { showToast } = useToast()

  useEffect(() => {
    const first = sections[0]?.items?.[0]?.id
    if (first) setActiveId(first)
  }, [sections])
  useEffect(() => {
    function syncFromPanels(e){
      const viewId = e.detail?.viewId
      if (viewId) {
        setActiveId(viewId)
      }
    }
    window.addEventListener('role-nav:set', syncFromPanels)
    return () => window.removeEventListener('role-nav:set', syncFromPanels)
  }, [])

  function handleNavigate(item) {
    setActiveId(item.id)
    const detail = {}
    if (item.viewId || item.targetId) detail.viewId = item.viewId || item.targetId
    if (item.page) detail.page = item.page
    if (detail.viewId || detail.page) {
      window.dispatchEvent(new CustomEvent('role-nav:set', { detail }))
    }
    const target = item.targetId || item.viewId
    if (target) {
      const el = document.getElementById(target)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
    if (onClose) onClose()
  }

  function handleLogout() {
    clearAuth()
    showToast('Logged out', 'info')
  }

  const RoleIcon = ROLE_NAV[roleKey]?.Icon || User

  return (
    <aside className={`flex-shrink-0 w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 flex flex-col h-[calc(100vh-56px)] fixed md:sticky top-14 left-0 z-40 overflow-hidden transition-all duration-300 ease-out ${isOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0 md:translate-x-0 md:opacity-100'}`}>
      {/* User Profile Header - Telegram Style */}
      <div className="bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-500 p-4 relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white rounded-full translate-y-1/2 -translate-x-1/2"></div>
        </div>
        
        <div className="relative flex items-start justify-between">
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <div className="w-11 h-11 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center ring-2 ring-white/30 shadow-lg">
              <RoleIcon className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-semibold text-sm truncate">{user?.name || 'User'}</p>
              <p className="text-white/70 text-xs capitalize">{roleKey}</p>
            </div>
          </div>
          <ThemeToggle compact />
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 min-h-0 overflow-y-auto py-2 px-2 sidebar-scroll">
        {sections.map(section => {
          const SectionIcon = section.Icon || null
          return (
            <div key={section.label} className="mb-2">
              <div className="flex items-center gap-1.5 px-3 py-2">
                {SectionIcon && <SectionIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />}
                <p className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold">{section.label}</p>
              </div>
              <ul className="list-none m-0 p-0 space-y-0.5">
                {section.items.map(item => {
                  const ItemIcon = ICON_MAP[item.id] || Package
                  const isActive = activeId === item.id
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleNavigate(item)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                          isActive
                            ? 'bg-blue-500 text-white shadow-md shadow-blue-500/25'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50'
                        }`}
                      >
                        <ItemIcon className={`w-4 h-4 flex-shrink-0 transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500'}`} />
                        <span className="flex-1 text-left truncate">{item.label}</span>
                        {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white/80 animate-pulse"></div>}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </div>

      {/* Bottom Section - Logout */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-700">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-500 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 transition-all duration-200 group"
        >
          <LogOut className="w-4 h-4 group-hover:scale-110 transition-transform duration-200" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  )
}
