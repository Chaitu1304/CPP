import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { CheckCircle, AlertCircle, AlertTriangle, Info, X } from 'lucide-react'

const ToastContext = createContext({
  showToast: () => {}
})

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const showToast = useCallback((message, tone = 'info') => {
    if (!message) return
    const id = Date.now()
    setToasts(prev => [...prev.slice(-2), { id, message, tone }]) // Keep max 3 toasts
  }, [])

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  useEffect(() => {
    if (toasts.length === 0) return
    const timers = toasts.map(toast => 
      setTimeout(() => removeToast(toast.id), 4500)
    )
    return () => timers.forEach(clearTimeout)
  }, [toasts, removeToast])

  const toastConfig = {
    success: {
      bg: 'bg-emerald-50/95 dark:bg-emerald-900/95',
      border: 'border-emerald-200/60 dark:border-emerald-700/60',
      text: 'text-emerald-800 dark:text-emerald-100',
      icon: CheckCircle,
      iconColor: 'text-emerald-500 dark:text-emerald-400',
      glow: 'shadow-emerald-500/20',
      progressBar: 'bg-emerald-500'
    },
    error: {
      bg: 'bg-red-50/95 dark:bg-red-900/95',
      border: 'border-red-200/60 dark:border-red-700/60',
      text: 'text-red-800 dark:text-red-100',
      icon: AlertCircle,
      iconColor: 'text-red-500 dark:text-red-400',
      glow: 'shadow-red-500/20',
      progressBar: 'bg-red-500'
    },
    warning: {
      bg: 'bg-amber-50/95 dark:bg-amber-900/95',
      border: 'border-amber-200/60 dark:border-amber-700/60',
      text: 'text-amber-800 dark:text-amber-100',
      icon: AlertTriangle,
      iconColor: 'text-amber-500 dark:text-amber-400',
      glow: 'shadow-amber-500/20',
      progressBar: 'bg-amber-500'
    },
    info: {
      bg: 'bg-blue-50/95 dark:bg-blue-900/95',
      border: 'border-blue-200/60 dark:border-blue-700/60',
      text: 'text-blue-800 dark:text-blue-100',
      icon: Info,
      iconColor: 'text-blue-500 dark:text-blue-400',
      glow: 'shadow-blue-500/20',
      progressBar: 'bg-blue-500'
    }
  }

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      
      {/* Toast Container */}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3">
        {toasts.map((toast, index) => {
          const config = toastConfig[toast.tone] || toastConfig.info
          const Icon = config.icon
          return (
            <div 
              key={toast.id}
              className={`
                relative overflow-hidden
                px-4 py-3.5 rounded-2xl shadow-xl border
                max-w-sm min-w-[300px]
                flex items-start gap-3
                animate-slideIn backdrop-blur-xl
                transition-all duration-300 ease-out
                hover:scale-[1.02] hover:shadow-2xl
                ${config.bg} ${config.border} ${config.glow}
              `}
              style={{ 
                animationDelay: `${index * 50}ms`,
                boxShadow: `0 10px 40px -10px ${toast.tone === 'success' ? 'rgba(16, 185, 129, 0.3)' : toast.tone === 'error' ? 'rgba(239, 68, 68, 0.3)' : toast.tone === 'warning' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(59, 130, 246, 0.3)'}`
              }}
              role="status"
            >
              {/* Icon with pulse animation */}
              <div className="relative">
                <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${config.iconColor}`} />
                <div className={`absolute inset-0 ${config.iconColor} opacity-30 animate-ping`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              
              {/* Message */}
              <p className={`text-sm font-medium flex-1 leading-relaxed ${config.text}`}>
                {toast.message}
              </p>
              
              {/* Close button */}
              <button 
                onClick={() => removeToast(toast.id)}
                className={`
                  shrink-0 p-1 rounded-lg 
                  hover:bg-black/10 dark:hover:bg-white/10 
                  transition-all duration-200
                  hover:scale-110 active:scale-95
                  ${config.text}
                `}
              >
                <X className="w-4 h-4" />
              </button>
              
              {/* Progress bar */}
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/5 dark:bg-white/5 overflow-hidden">
                <div 
                  className={`h-full ${config.progressBar} opacity-60`}
                  style={{
                    animation: 'shrinkWidth 4.5s linear forwards'
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>
      
      {/* Progress bar animation keyframes */}
      <style>{`
        @keyframes shrinkWidth {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
