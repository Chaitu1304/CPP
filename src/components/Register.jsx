import React, { useState } from 'react'
import { setAuth } from '../auth'
import { useToast } from '../contexts/ToastContext'
import { apiFetch } from '../utils/api'
import { User, Mail, Lock, UserPlus, Factory, Truck, Store, ShoppingBag, ChevronDown } from 'lucide-react'

const roleIcons = {
  manufacturer: Factory,
  distributor: Truck,
  retailer: Store,
  consumer: ShoppingBag
}

export default function Register(){
  const [name,setName] = useState('')
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  const [role,setRole] = useState('manufacturer')
  const [loading, setLoading] = useState(false)
  const { showToast } = useToast()

  async function handleRegister(e){
    e.preventDefault()
    setLoading(true)
    try{
      const res = await apiFetch('/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,email,password,role})})
      const data = await res.json()
      if (!res.ok) throw new Error(data.error||'Register failed')
      setAuth(data.token, data.user)
      showToast('Registration successful', 'success')
    }catch(err){
      console.error(err)
      const message = err.message||'Registration failed'
      showToast(message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const RoleIcon = roleIcons[role]

  return (
    <div>
      <form onSubmit={handleRegister} className="space-y-3">
        {/* Name & Email Row */}
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-xs font-medium mb-1 block">Name</span>
            <div className="relative">
              <User className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input 
                value={name} 
                onChange={e=>setName(e.target.value)} 
                required
                placeholder="John Doe"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg pl-8 pr-2 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors text-sm"
              />
            </div>
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-xs font-medium mb-1 block">Email</span>
            <div className="relative">
              <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input 
                type="email"
                value={email} 
                onChange={e=>setEmail(e.target.value)} 
                required
                placeholder="you@email.com"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg pl-8 pr-2 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors text-sm"
              />
            </div>
          </label>
        </div>
        
        {/* Password & Role Row */}
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-xs font-medium mb-1 block">Password</span>
            <div className="relative">
              <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input 
                type="password" 
                value={password} 
                onChange={e=>setPassword(e.target.value)} 
                required
                placeholder="••••••••"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg pl-8 pr-2 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors text-sm"
              />
            </div>
          </label>
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 text-xs font-medium mb-1 block">Role</span>
            <div className="relative">
              <RoleIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-blue-500" />
              <select 
                value={role} 
                onChange={e=>setRole(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg pl-8 pr-6 py-2 text-slate-800 dark:text-white focus:border-blue-500 focus:outline-none transition-colors text-sm appearance-none cursor-pointer"
              >
                <option value="manufacturer">Manufacturer</option>
                <option value="distributor">Distributor</option>
                <option value="retailer">Retailer</option>
                <option value="consumer">Consumer</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none" />
            </div>
          </label>
        </div>

        <button 
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors disabled:opacity-60 text-sm mt-1"
        >
          {loading ? <span className="spinner"></span> : <><UserPlus className="w-4 h-4" /> Create Account</>}
        </button>
      </form>
    </div>
  )
}
