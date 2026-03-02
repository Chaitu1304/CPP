import React from 'react'

export default function RoleNav({ items = [], activeId, onChange }) {
  if (!items.length) return null

  function handleClick(itemId) {
    if (onChange) {
      onChange(itemId)
    } else {
      const el = document.getElementById(itemId)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
    window.dispatchEvent(new CustomEvent('role-nav:set', { detail: { viewId: itemId } }))
  }

  return (
    <nav className="flex flex-wrap gap-2 mb-6" aria-label="Dashboard navigation">
      {items.map(item => (
        <button
          key={item.id}
          type="button"
          className={`px-4 py-2 rounded font-medium transition-colors ${
            activeId === item.id
              ? 'bg-deepseek-500 text-white'
              : 'bg-secondary border border-gray-800 text-gray-300 hover:bg-gray-800/40 hover:border-gray-700'
          }`}
          onClick={() => handleClick(item.id)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  )
}
