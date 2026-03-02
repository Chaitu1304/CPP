import React, { useEffect, useState } from 'react'
import { Sun, Moon } from 'lucide-react'

export default function ThemeToggle({ compact = false }) {
  const [theme, setTheme] = useState(() => {
    let preferred = 'light'
    if (typeof window !== 'undefined') {
      preferred = localStorage.getItem('sc_theme') || 'light'
      document.documentElement.classList.toggle('light', preferred === 'light')
      document.documentElement.classList.toggle('dark', preferred === 'dark')
    }
    return preferred
  })

  const [isAnimating, setIsAnimating] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light')
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('sc_theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setIsAnimating(true)
    // Add ripple effect to body
    const ripple = document.createElement('div')
    ripple.className = 'theme-transition-ripple'
    ripple.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      width: 0;
      height: 0;
      border-radius: 50%;
      background: ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'};
      transform: translate(-50%, -50%);
      pointer-events: none;
      z-index: 9999;
      animation: themeRipple 0.5s ease-out forwards;
    `
    document.body.appendChild(ripple)
    
    setTimeout(() => {
      setTheme(prev => prev === 'dark' ? 'light' : 'dark')
      setIsAnimating(false)
    }, 150)

    setTimeout(() => {
      ripple.remove()
    }, 500)
  }

  const isDark = theme === 'dark'

  if (compact) {
    return (
      <button
        onClick={toggleTheme}
        className={`w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 hover:text-amber-500 dark:hover:text-amber-400 flex items-center justify-center cursor-pointer transition-all duration-300 ${isAnimating ? 'scale-75' : 'scale-100'}`}
        aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
        title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      >
        <div className={`transition-all duration-300 ${isAnimating ? 'rotate-180 scale-0' : 'rotate-0 scale-100'}`}>
          {isDark ? (
            <Sun className="w-3.5 h-3.5" />
          ) : (
            <Moon className="w-3.5 h-3.5" />
          )}
        </div>
      </button>
    )
  }

  return (
    <button
      onClick={toggleTheme}
      className={`w-8 h-8 p-0 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 hover:text-amber-500 dark:hover:text-amber-400 transition-all duration-300 flex items-center justify-center cursor-pointer shadow-sm ${isAnimating ? 'scale-75' : 'scale-100'}`}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
    >
      <div className={`transition-all duration-300 ${isAnimating ? 'rotate-180 scale-0' : 'rotate-0 scale-100'}`}>
        {isDark ? (
          <Sun className="w-4 h-4" />
        ) : (
          <Moon className="w-4 h-4" />
        )}
      </div>
    </button>
  )
}
