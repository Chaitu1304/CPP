import React, { useEffect, useState } from 'react'
import Login from './components/Login'
import Register from './components/Register'
import Dashboard from './components/Dashboard'
import RoleSidebar from './components/RoleSidebar'
import { getUser, useAutoLogout } from './auth'
import PublicProducts from './components/PublicProducts'
import WalletConnector from './components/WalletConnector'
import ConsumerTools from './components/ConsumerTools'
import AdminPanel from './components/panels/AdminPanel'
import ManufactureForm from './components/manufacture/ManufactureForm'
import RetailerPanel from './components/panels/RetailerPanel'
import DistributorPanel from './components/panels/DistributorPanel'
import HeroSplash from './components/HeroSplash'
import ThemeToggle from './components/ThemeToggle'
import AccountSecurity from './components/AccountSecurity'
import { Menu, Box, User } from 'lucide-react'

export default function App() {
  const getIsDesktop = () => (typeof window !== 'undefined' ? window.innerWidth > 960 : true)
  const [user, setUser] = useState(() => getUser())
  const [authView, setAuthView] = useState('login')
  const [showAuth, setShowAuth] = useState(false) // New state for landing → auth flow
  const [activePage, setActivePage] = useState('dashboard')
  const [isDesktop, setIsDesktop] = useState(getIsDesktop)
  const [sidebarOpen, setSidebarOpen] = useState(getIsDesktop)
  const [autoLogoutMessage, setAutoLogoutMessage] = useState('')

  // Auto-logout after 5 minutes of inactivity
  useAutoLogout(!!user)

  useEffect(() => {
    const handler = () => setUser(getUser())
    window.addEventListener('auth:changed', handler)
    function handlePageChange(e){
      const page = e.detail?.page
      if (page) setActivePage(page)
    }
    window.addEventListener('role-nav:set', handlePageChange)
    
    // Listen for auto-logout event to show message
    const handleAutoLogout = (e) => {
      setAutoLogoutMessage(e.detail?.message || 'Session expired')
      setShowAuth(true)
      // Clear message after 5 seconds
      setTimeout(() => setAutoLogoutMessage(''), 5000)
    }
    window.addEventListener('auth:auto-logout', handleAutoLogout)
    
    return () => {
      window.removeEventListener('auth:changed', handler)
      window.removeEventListener('role-nav:set', handlePageChange)
      window.removeEventListener('auth:auto-logout', handleAutoLogout)
    }
  }, [])

  useEffect(() => {
    setActivePage('dashboard')
    const desktop = getIsDesktop()
    setIsDesktop(desktop)
    setSidebarOpen(desktop)
  }, [user])

  useEffect(() => {
    function handleResize(){
      const desktop = getIsDesktop()
      setIsDesktop(desktop)
      // Only auto-open on transition from mobile to desktop if sidebar was closed
      // Don't force open if user manually closed it on desktop
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Landing page (no user, not showing auth)
  if (!user && !showAuth) {
    return <HeroSplash onGetStarted={() => setShowAuth(true)} />
  }

  // Auth page (no user, showing auth)
  if (!user && showAuth) {
    return (
      <div className="min-h-screen h-screen bg-slate-50 dark:bg-slate-900 flex overflow-hidden">
        {/* Left Side - Image/Branding */}
        <div className="hidden lg:flex lg:w-1/2 xl:w-[55%] relative bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-500 overflow-hidden">
          {/* Background Pattern */}
          <div className="absolute inset-0">
            <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-80 h-80 bg-cyan-400/20 rounded-full translate-y-1/2 -translate-x-1/2 blur-3xl"></div>
            <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-blue-400/20 rounded-full -translate-x-1/2 -translate-y-1/2 blur-2xl"></div>
          </div>
          
          {/* Grid Pattern */}
          <div className="absolute inset-0 opacity-10">
            <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <pattern id="auth-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="white" strokeWidth="0.5"/>
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#auth-grid)"/>
            </svg>
          </div>

          {/* Content */}
          <div className="relative z-10 flex flex-col justify-between p-12 w-full">
            {/* Logo */}
            <button 
              onClick={() => setShowAuth(false)}
              className="flex items-center gap-3 group"
            >
              <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-lg ring-2 ring-white/20 group-hover:ring-white/40 transition-all">
                <Box className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-white">SupplyChain</span>
            </button>

            {/* Main Text */}
            <div className="flex-1 flex flex-col justify-center max-w-lg">
              <h1 className="text-4xl xl:text-5xl font-bold text-white leading-tight mb-6">
                Track Every Step of Your
                <span className="block text-cyan-200">Supply Chain</span>
              </h1>
              <p className="text-blue-100 text-lg leading-relaxed mb-8">
                Blockchain-powered transparency from manufacturer to consumer. 
                Verify authenticity, track shipments, and build trust with immutable records.
              </p>
              
              {/* Feature Pills */}
              <div className="flex flex-wrap gap-3">
                {['Real-time Tracking', 'Blockchain Verified', 'Multi-role Access', 'QR Authentication'].map(feature => (
                  <span key={feature} className="px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full text-white text-sm font-medium border border-white/20">
                    {feature}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Auth Form */}
        <div className="flex-1 flex flex-col min-h-screen">
          {/* Mobile Header */}
          <header className="lg:hidden bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 shrink-0">
            <div className="px-6 py-4 flex items-center justify-between">
              <button 
                onClick={() => setShowAuth(false)}
                className="flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/25">
                  <Box className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-slate-900 dark:text-white">SupplyChain</span>
              </button>
              <ThemeToggle />
            </div>
          </header>

          {/* Form Container */}
          <div className="flex-1 flex items-center justify-center p-6 lg:p-12 overflow-auto">
            <div className="w-full max-w-md">
              {/* Desktop Theme Toggle */}
              <div className="hidden lg:flex justify-end mb-6">
                <ThemeToggle />
              </div>

              {/* Welcome Text */}
              <div className="mb-8">
                <h2 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white mb-2">
                  {authView === 'login' ? 'Welcome back' : 'Create your account'}
                </h2>
                <p className="text-slate-500 dark:text-slate-400">
                  {authView === 'login' ? 'Sign in to continue to your dashboard' : 'Join the supply chain revolution'}
                </p>
              </div>

              {/* Auto-logout notification */}
              {autoLogoutMessage && (
                <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded-xl flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-800 flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <p className="text-sm text-amber-800 dark:text-amber-200">{autoLogoutMessage}</p>
                </div>
              )}
              
              {/* Tab Toggle */}
              <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl mb-6">
                <button 
                  type="button" 
                  className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                    authView==='login'
                      ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                  }`} 
                  onClick={()=>setAuthView('login')}
                >
                  Sign In
                </button>
                <button 
                  type="button" 
                  className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                    authView==='register'
                      ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                  }`} 
                  onClick={()=>setAuthView('register')}
                >
                  Create Account
                </button>
              </div>
              
              {/* Auth Form */}
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 lg:p-8 border border-slate-200 dark:border-slate-700 shadow-xl shadow-slate-200/50 dark:shadow-none">
                {authView === 'login' ? <Login /> : <Register />}
              </div>

              {/* Footer */}
              <p className="text-center text-slate-400 dark:text-slate-500 text-xs mt-6">
                By continuing, you agree to our Terms of Service and Privacy Policy
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const roleKey = (user?.role || '').toLowerCase()

  const pageTitle = {
    'public-products': 'Public Catalog',
    'consumer-tools': 'Verify Product',
    'manufacturer-create': 'Create Product',
    'manufacturer-transfer': 'Transfer Request',
    'dist-incoming': 'Incoming Shipments',
    'dist-pending': 'Pending Requests',
    'dist-verify': 'Verify Shipment',
    'dist-receive': 'Confirm Receipt',
    'dist-logs': 'Storage Logs',
    'dist-transfer': 'Transfer to Retailer',
    'retail-inventory': 'Inventory',
    'retail-pending': 'Pending Transfers',
    'retail-inspect': 'Inspect Product',
    'retail-update': 'Update Stock',
    'retail-sale': 'Record Sale',
    'admin-panel': 'Admin Panel',
    'account-security': 'Account Security',
    'dashboard': 'Dashboard'
  }[activePage] || 'Dashboard'

  return (
    <div className="h-screen bg-slate-50 dark:bg-slate-900 flex flex-col overflow-hidden transition-colors duration-300">
      <header className="flex items-center justify-between px-5 h-14 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-100 transition-colors duration-300" id="dashboard-home">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-600 flex items-center justify-center bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            onClick={() => setSidebarOpen(open => !open)}
            aria-label={sidebarOpen ? "Close navigation" : "Open navigation"}
          >
            <Menu className="w-4 h-4 text-slate-700 dark:text-slate-300" />
          </button>
          <div className="w-7 h-7 rounded-md bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center shadow-md">
            <Box className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-slate-800 dark:text-white">{pageTitle}</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-700 px-3 py-1.5 rounded-lg transition-colors duration-300">
            <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
              <User className="w-3 h-3 text-blue-600 dark:text-blue-400" />
            </div>
            <span className="capitalize text-xs font-medium text-slate-600 dark:text-slate-300 hidden sm:block">{user.name || user.role}</span>
          </div>
        </div>
      </header>
      {!isDesktop && !sidebarOpen && (
        <button
          type="button"
          className="fixed bottom-4 left-4 z-[160] w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-600 flex items-center justify-center bg-white dark:bg-slate-800 shadow-md hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open navigation"
        >
          <Menu className="w-4 h-4 text-slate-700 dark:text-slate-300" />
        </button>
      )}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {sidebarOpen && (
          <RoleSidebar
            user={user}
            isOpen
            onClose={() => setSidebarOpen(false)}
            onToggle={() => setSidebarOpen(open => !open)}
          />
        )}
        {!isDesktop && sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/40 z-30 opacity-100 transition-opacity duration-200"
            onClick={() => setSidebarOpen(false)}
          ></div>
        )}
        <main className="flex-1 p-6 flex flex-col gap-5 overflow-y-auto bg-slate-50 dark:bg-slate-900">
          {activePage === 'public-products' && <PublicProducts />}
          {activePage === 'consumer-tools' && <ConsumerTools />}
          {activePage === 'wallet-link' && (
            <section className="wallet-link-page">
              <WalletConnector user={user} />
            </section>
          )}
          {activePage === 'admin-panel' && roleKey === 'admin' && (
            <section id="admin-panel">
              <AdminPanel user={user} />
            </section>
          )}
          {activePage === 'manufacturer-create' && roleKey === 'manufacturer' && (
            <section id="manufacturer-create">
              <ManufactureForm user={user} lockedView="manufacturer-create" />
            </section>
          )}
          {activePage === 'manufacturer-transfer' && roleKey === 'manufacturer' && (
            <section id="manufacturer-transfer">
              <ManufactureForm user={user} lockedView="manufacturer-transfer" />
            </section>
          )}
          {activePage === 'dist-incoming' && roleKey === 'distributor' && (
            <section id="dist-incoming">
              <DistributorPanel lockedView="dist-incoming" />
            </section>
          )}
          {activePage === 'dist-pending' && roleKey === 'distributor' && (
            <section id="dist-pending">
              <DistributorPanel lockedView="dist-pending" />
            </section>
          )}
          {activePage === 'dist-verify' && roleKey === 'distributor' && (
            <section id="dist-verify">
              <DistributorPanel lockedView="dist-verify" />
            </section>
          )}
          {activePage === 'dist-receive' && roleKey === 'distributor' && (
            <section id="dist-receive">
              <DistributorPanel lockedView="dist-receive" />
            </section>
          )}
          {activePage === 'dist-logs' && roleKey === 'distributor' && (
            <section id="dist-logs">
              <DistributorPanel lockedView="dist-logs" />
            </section>
          )}
          {activePage === 'dist-transfer' && roleKey === 'distributor' && (
            <section id="dist-transfer">
              <DistributorPanel lockedView="dist-transfer" />
            </section>
          )}
          {activePage === 'retail-inventory' && roleKey === 'retailer' && (
            <section id="retail-inventory">
              <RetailerPanel lockedView="retail-inventory" />
            </section>
          )}
          {activePage === 'retail-pending' && roleKey === 'retailer' && (
            <section id="retail-pending">
              <RetailerPanel lockedView="retail-pending" />
            </section>
          )}
          {activePage === 'retail-inspect' && roleKey === 'retailer' && (
            <section id="retail-inspect">
              <RetailerPanel lockedView="retail-inspect" />
            </section>
          )}
          {activePage === 'retail-update' && roleKey === 'retailer' && (
            <section id="retail-update">
              <RetailerPanel lockedView="retail-update" />
            </section>
          )}
          {activePage === 'retail-sale' && roleKey === 'retailer' && (
            <section id="retail-sale">
              <RetailerPanel lockedView="retail-sale" />
            </section>
          )}
          {activePage === 'account-security' && (
            <section id="account-security">
              <AccountSecurity user={user} />
            </section>
          )}
          {activePage === 'dashboard' && <Dashboard />}
        </main>
      </div>
    </div>
  )
}
