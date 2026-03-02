import React, { useState, useEffect } from 'react'
import { setAuth, clearAuth, getUser } from '../auth'
import { useToast } from '../contexts/ToastContext'
import { apiFetch } from '../utils/api'
import { Mail, Lock, LogIn, LogOut, User } from 'lucide-react'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [user, setUser] = useState(getUser())
  const [loading, setLoading] = useState(false)
  const { showToast } = useToast()

  useEffect(()=>{
    function onAuth(){ setUser(getUser()) }
    window.addEventListener('auth:changed', onAuth)
    return ()=> window.removeEventListener('auth:changed', onAuth)
  },[])

  async function handleLogin(e){
    e.preventDefault()
    setLoading(true)
    try{
      const res = await apiFetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})})
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')
      setAuth(data.token, data.user)
      showToast('Logged in successfully', 'success')
    }catch(err){
      console.error(err)
      const message = err.message||'Login failed'
      showToast(message, 'error')
    } finally {
      setLoading(false)
    }
  }

  function logout(){
    clearAuth()
    showToast('Logged out', 'info')
  }

  if (user) return (
    <div>
      <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600 mb-4">
        <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
          <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <p className="font-medium text-slate-800 dark:text-white text-sm">{user.name}</p>
          <p className="text-slate-500 dark:text-slate-400 text-xs capitalize">{user.role}</p>
        </div>
      </div>
      <button 
        onClick={logout}
        className="w-full flex items-center justify-center gap-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-medium py-2.5 px-4 rounded-lg transition-colors text-sm"
      >
        <LogOut className="w-4 h-4" />
        Sign Out
      </button>
    </div>
  )

  return (
    <div>
      <form onSubmit={handleLogin} className="space-y-3">
        <label className="block">
          <span className="text-slate-600 dark:text-slate-300 text-xs font-medium mb-1 block">Email</span>
          <div className="relative">
            <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input 
              type="email"
              value={email} 
              onChange={e=>setEmail(e.target.value)} 
              required
              placeholder="you@example.com"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg pl-8 pr-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors text-sm"
            />
          </div>
        </label>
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
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg pl-8 pr-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition-colors text-sm"
            />
          </div>
        </label>
        <button 
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors disabled:opacity-60 text-sm"
        >
          {loading ? <span className="spinner"></span> : <><LogIn className="w-4 h-4" /> Sign In</>}
        </button>
      </form>
    </div>
  )
}
