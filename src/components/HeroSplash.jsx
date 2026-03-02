import React from 'react'
import { Shield, Truck, Package, CheckCircle, ArrowRight, Box, Users, Zap, Lock, Eye, BarChart3, Store, Globe, Factory, ShoppingBag } from 'lucide-react'

export default function HeroSplash({ onGetStarted }){
  return (
    <div className="min-h-screen bg-white overflow-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/25">
              <Box className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <span className="text-lg sm:text-xl font-bold text-slate-900">SupplyChain</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <button 
              onClick={onGetStarted}
              className="text-slate-600 hover:text-slate-900 text-sm font-medium transition-colors hidden sm:block"
            >
              Login
            </button>
            <button 
              onClick={onGetStarted}
              className="px-4 sm:px-5 py-2 sm:py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-full shadow-lg transition-all hover:-translate-y-0.5"
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-24 sm:pt-28 pb-8 sm:pb-0 px-4 sm:px-6 relative">
        {/* SVG Background Pattern */}
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <svg className="absolute top-0 left-0 w-full h-full opacity-[0.03]" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="currentColor" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#grid)" className="text-slate-900"/>
          </svg>
          {/* Gradient Orbs */}
          <div className="absolute top-20 left-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-blue-400/20 rounded-full blur-3xl"></div>
          <div className="absolute top-40 right-1/4 w-56 sm:w-80 h-56 sm:h-80 bg-cyan-400/20 rounded-full blur-3xl"></div>
        </div>
        
        <div className="max-w-7xl mx-auto">
          {/* Text Content - Centered */}
          <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
            <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-blue-50 text-blue-700 rounded-full text-xs sm:text-sm font-medium mb-4 sm:mb-6">
              <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              Blockchain-Powered Security
            </div>
            
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-slate-900 mb-4 sm:mb-6 leading-tight tracking-tight">
              Supply Chain
              <br />
              <span className="bg-gradient-to-r from-blue-600 to-cyan-500 text-transparent bg-clip-text">
                Transparency
              </span>
            </h1>
            
            <p className="text-base sm:text-lg text-slate-600 mb-6 sm:mb-8 leading-relaxed max-w-xl mx-auto px-4">
              Track, verify, and authenticate products from manufacturer to consumer. 
              Real-time visibility with immutable blockchain records.
            </p>
            

          </div>

          {/* Dashboard Preview */}
          <div className="relative max-w-5xl mx-auto animate-float">
            {/* Dashboard Frame */}
            <div className="bg-white rounded-xl sm:rounded-2xl shadow-2xl shadow-slate-900/10 border border-slate-200 overflow-hidden">
              {/* Browser Chrome */}
              <div className="bg-slate-100 border-b border-slate-200 px-3 sm:px-4 py-2 sm:py-3 flex items-center gap-2 sm:gap-3">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-red-400"></div>
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-amber-400"></div>
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-green-400"></div>
                </div>
                <div className="flex-1 bg-white rounded-lg px-3 py-1 text-xs text-slate-500 flex items-center gap-2 border border-slate-200">
                  <Lock className="w-3 h-3 text-green-600" />
                  <span className="truncate">supplychain.app/dashboard</span>
                </div>
              </div>
              
              {/* Dashboard Content */}
              <div className="p-4 sm:p-6 bg-slate-50">
                {/* Welcome Card */}
                <div className="bg-gradient-to-r from-purple-600 to-purple-700 rounded-xl p-4 mb-4 sm:mb-6">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-white/20 flex items-center justify-center">
                      <Users className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-white/70 text-[10px] sm:text-xs font-medium uppercase tracking-wide">Admin Dashboard</p>
                      <h3 className="text-sm sm:text-base font-semibold text-white">Welcome back, Admin</h3>
                    </div>
                  </div>
                  <p className="text-white/80 text-xs sm:text-sm hidden sm:block">Manage users, approve registrations, and oversee platform operations.</p>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 mb-4 sm:mb-6">
                  {[
                    { icon: Package, label: 'Total Products', value: '2,847', subtext: '12 today', color: 'from-blue-500 to-blue-600' },
                    { icon: Users, label: 'Active Users', value: '486', subtext: '5 pending', color: 'from-green-500 to-emerald-600' },
                    { icon: Truck, label: 'Total Transfers', value: '1,234', subtext: '28 today', color: 'from-violet-500 to-purple-600' },
                    { icon: BarChart3, label: 'Weekly Activity', value: '89', subtext: '47 products', color: 'from-amber-500 to-orange-600' },
                  ].map(({ icon: Icon, label, value, subtext, color }) => (
                    <div key={label} className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-4 border border-slate-100">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-slate-500 text-[10px] sm:text-sm block mb-0.5 sm:mb-1">{label}</span>
                          <strong className="text-base sm:text-2xl font-bold text-slate-800 block">{value}</strong>
                          <span className="text-slate-400 text-[10px] sm:text-xs hidden sm:block">{subtext}</span>
                        </div>
                        <div className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-gradient-to-br ${color} shadow-lg flex items-center justify-center shrink-0`}>
                          <Icon className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-white" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                  {/* Activity Chart */}
                  <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-4 border border-slate-100">
                    <div className="flex items-center justify-between mb-2 sm:mb-4">
                      <div>
                        <h4 className="text-xs sm:text-sm font-semibold text-slate-900">Weekly Activity</h4>
                        <p className="text-[10px] sm:text-xs text-slate-500 hidden sm:block">Products & transfers over 7 days</p>
                      </div>
                      <div className="flex items-center gap-1.5 text-green-600 text-[10px] sm:text-xs font-medium">
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                        Live
                      </div>
                    </div>
                    <div className="h-20 sm:h-32 flex items-end justify-around gap-1 sm:gap-2">
                      {[40, 65, 45, 80, 55, 90, 70].map((h, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center">
                          <span className="text-[8px] sm:text-xs text-slate-500 mb-1 hidden sm:block">{Math.round(h * 0.3)}</span>
                          <div className="w-full bg-gradient-to-t from-blue-600 to-cyan-400 rounded-t transition-all hover:opacity-80" style={{height: `${h}%`}}></div>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-around mt-1 sm:mt-2">
                      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => (
                        <span key={i} className="text-[8px] sm:text-xs text-slate-400">{d.slice(0, 1)}</span>
                      ))}
                    </div>
                  </div>

                  {/* Product Status */}
                  <div className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-4 border border-slate-100">
                    <div className="mb-2 sm:mb-4">
                      <h4 className="text-xs sm:text-sm font-semibold text-slate-900">Product Status</h4>
                      <p className="text-[10px] sm:text-xs text-slate-500 hidden sm:block">Distribution by current status</p>
                    </div>
                    <div className="space-y-2 sm:space-y-3">
                      {[
                        { label: 'Manufactured', percent: 42, color: 'from-blue-500 to-blue-600' },
                        { label: 'In Transit', percent: 28, color: 'from-amber-500 to-orange-500' },
                        { label: 'Delivered', percent: 18, color: 'from-green-500 to-emerald-500' },
                        { label: 'At Retailer', percent: 12, color: 'from-violet-500 to-purple-500' },
                      ].map(({ label, percent, color }) => (
                        <div key={label}>
                          <div className="flex justify-between items-center mb-0.5 sm:mb-1">
                            <span className="text-[10px] sm:text-xs text-slate-600">{label}</span>
                            <span className="text-[10px] sm:text-xs font-semibold text-slate-900">{percent}%</span>
                          </div>
                          <div className="h-1.5 sm:h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className={`h-full bg-gradient-to-r ${color} rounded-full`} style={{ width: `${percent}%` }}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Floating notification cards */}
            <div className="hidden md:block absolute -left-12 bottom-20 animate-float-slow">
              <div className="bg-white rounded-xl shadow-xl shadow-slate-200/50 border border-slate-100 p-3 w-48">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-7 h-7 rounded-lg bg-green-100 flex items-center justify-center">
                    <CheckCircle className="w-3.5 h-3.5 text-green-600" />
                  </div>
                  <p className="text-xs font-medium text-slate-900">Product Verified</p>
                </div>
                <p className="text-[10px] text-slate-500">Batch #SC-2026-0847</p>
              </div>
            </div>

            <div className="hidden md:block absolute -right-8 bottom-32 animate-float-delayed">
              <div className="bg-white rounded-xl shadow-xl shadow-slate-200/50 border border-slate-100 p-3 w-44">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center">
                    <Truck className="w-3.5 h-3.5 text-blue-600" />
                  </div>
                  <p className="text-xs font-medium text-slate-900">In Transit</p>
                </div>
                <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full w-3/4 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SVG Wave */}
        <div className="mt-8 sm:mt-16">
          <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
            <path d="M0 120L48 110C96 100 192 80 288 75C384 70 480 80 576 85C672 90 768 90 864 85C960 80 1056 70 1152 70C1248 70 1344 80 1392 85L1440 90V120H1392C1344 120 1248 120 1152 120C1056 120 960 120 864 120C768 120 672 120 576 120C480 120 384 120 288 120C192 120 96 120 48 120H0Z" fill="#f8fafc"/>
          </svg>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-12 sm:py-20 px-4 sm:px-6 bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10 sm:mb-16">
            <p className="text-blue-600 font-semibold mb-2 sm:mb-3 uppercase tracking-wide text-xs sm:text-sm">Features</p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-3 sm:mb-4">Everything you need</h2>
            <p className="text-sm sm:text-lg text-slate-600 max-w-xl mx-auto px-4">Complete supply chain management in one powerful platform</p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
            {[
              { icon: Shield, title: 'Blockchain Security', desc: 'Immutable records ensure data integrity', color: 'from-blue-500 to-blue-600' },
              { icon: Eye, title: 'Full Transparency', desc: 'Real-time visibility from origin to destination', color: 'from-green-500 to-emerald-600' },
              { icon: Zap, title: 'Instant Verification', desc: 'Verify product authenticity in seconds', color: 'from-amber-500 to-orange-600' },
              { icon: BarChart3, title: 'Analytics Dashboard', desc: 'Deep insights into your supply chain', color: 'from-violet-500 to-purple-600' },
              { icon: Lock, title: 'Tamper-Proof', desc: 'Cryptographic proof prevents counterfeiting', color: 'from-rose-500 to-pink-600' },
              { icon: Users, title: 'Role-Based Access', desc: 'Custom dashboards for every stakeholder', color: 'from-cyan-500 to-teal-600' },
            ].map(({ icon: Icon, title, desc, color }) => (
              <div key={title} className="group p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-white border border-slate-200 hover:border-slate-300 hover:shadow-lg transition-all duration-300">
                <div className={`w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br ${color} rounded-lg sm:rounded-xl flex items-center justify-center mb-3 sm:mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                  <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <h3 className="text-sm sm:text-lg font-bold text-slate-900 mb-1 sm:mb-2">{title}</h3>
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed hidden sm:block">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-12 sm:py-20 px-4 sm:px-6 bg-white relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0">
          <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
            <path d="M0 0L48 5C96 10 192 20 288 25C384 30 480 30 576 25C672 20 768 10 864 10C960 10 1056 20 1152 25C1248 30 1344 30 1392 30L1440 30V0H1392C1344 0 1248 0 1152 0C1056 0 960 0 864 0C768 0 672 0 576 0C480 0 384 0 288 0C192 0 96 0 48 0H0Z" fill="#f8fafc"/>
          </svg>
        </div>

        <div className="max-w-6xl mx-auto pt-4 sm:pt-8">
          <div className="text-center mb-10 sm:mb-16">
            <p className="text-blue-600 font-semibold mb-2 sm:mb-3 uppercase tracking-wide text-xs sm:text-sm">How it works</p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-3 sm:mb-4">Simple yet powerful</h2>
            <p className="text-sm sm:text-lg text-slate-600 max-w-xl mx-auto px-4">Track products through every stage</p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-8 relative">
            <div className="hidden md:block absolute top-12 sm:top-16 left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-blue-200 via-cyan-200 to-green-200"></div>
            
            {[
              { step: '01', icon: Package, title: 'Manufacture', desc: 'Register on blockchain' },
              { step: '02', icon: Truck, title: 'Distribute', desc: 'Track logistics' },
              { step: '03', icon: Store, title: 'Retail', desc: 'Manage inventory' },
              { step: '04', icon: CheckCircle, title: 'Verify', desc: 'Consumer auth' },
            ].map(({ step, icon: Icon, title, desc }) => (
              <div key={step} className="relative text-center">
                <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 rounded-xl sm:rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/25 relative z-10">
                  <Icon className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                </div>
                <p className="text-blue-600 text-[10px] sm:text-xs font-bold mb-1 sm:mb-2 uppercase tracking-wider">Step {step}</p>
                <h3 className="text-sm sm:text-lg font-bold text-slate-900 mb-0.5 sm:mb-1">{title}</h3>
                <p className="text-slate-500 text-xs sm:text-sm hidden sm:block">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 sm:py-20 px-4 sm:px-6 bg-slate-50 relative overflow-hidden">
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-3 sm:mb-4">Ready to get started?</h2>
          <p className="text-slate-600 text-sm sm:text-lg mb-6 sm:mb-8 max-w-lg mx-auto px-4">Join companies transforming their supply chain with blockchain.</p>
          <button 
            onClick={onGetStarted}
            className="group inline-flex items-center gap-2 px-6 sm:px-8 py-3 sm:py-4 bg-slate-900 hover:bg-slate-800 text-white text-sm sm:text-base font-semibold rounded-full shadow-xl transition-all hover:-translate-y-0.5"
          >
            Get Started Free
            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
        
        <svg className="absolute bottom-0 left-0 right-0 text-white" viewBox="0 0 1440 100" fill="currentColor">
          <path d="M0 50L60 45C120 40 240 30 360 35C480 40 600 60 720 65C840 70 960 60 1080 50C1200 40 1320 30 1380 25L1440 20V100H1380C1320 100 1200 100 1080 100C960 100 840 100 720 100C600 100 480 100 360 100C240 100 120 100 60 100H0V50Z"/>
        </svg>
      </section>

      {/* Footer */}
      <footer className="py-6 sm:py-8 px-4 sm:px-6 bg-white border-t border-slate-100">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center">
              <Box className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
            </div>
            <span className="font-bold text-slate-900 text-sm sm:text-base">SupplyChain</span>
          </div>
          <p className="text-slate-400 text-xs sm:text-sm">© 2026 SupplyChain. All rights reserved.</p>
        </div>
      </footer>

      {/* Custom Animation Styles */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-12px); }
        }
        @keyframes float-slow {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
        @keyframes float-delayed {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        .animate-float {
          animation: float 5s ease-in-out infinite;
        }
        .animate-float-slow {
          animation: float-slow 6s ease-in-out infinite;
        }
        .animate-float-delayed {
          animation: float-delayed 5.5s ease-in-out infinite 0.5s;
        }
      `}</style>
    </div>
  )
}
