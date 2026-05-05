// src/components/LinkCard.jsx
import { useState } from 'react'   // ← AGREGAR ESTO

const FAVICON_COLORS = {
  N: '#1a1a1a', T: '#0ea5e9', S: '#3ecf8e',
  R: '#61dafb', P: '#2d3748', G: '#24292e',
  F: '#f24e1e', V: '#42b883', D: '#5865f2',
}

function timeAgo(timestamp) {
  const diff = Date.now() - timestamp
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'ahora'
  if (mins < 60) return `hace ${mins}m`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `hace ${hrs}h`
  return `hace ${Math.floor(hrs / 24)}d`
}

export function LinkCard({ link, onClick, onDelete, onToggleFavorite }) {
  const [menuOpen, setMenuOpen] = useState(false)
  
  // Intentar obtener una URL de imagen válida
  let faviconUrl = null
  if (link.favicon?.startsWith('http') || link.favicon?.startsWith('data:image')) {
    faviconUrl = link.favicon
  } else {
    try {
      const domain = new URL(link.url).hostname
      faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`
    } catch (e) {
      faviconUrl = null
    }
  }

  const initial = link.favicon && link.favicon.length <= 2 ? link.favicon : (link.title?.[0]?.toUpperCase() || '?')
  const color = !faviconUrl ? (FAVICON_COLORS[initial] || '#6366f1') : 'var(--bg3)'

  return (
    <div className="link-item" onClick={() => onClick(link.url)}>
      <div className="link-favicon" style={{ background: color }}>
        {faviconUrl ? (
          <img 
            src={faviconUrl} 
            alt="" 
            onError={(e) => {
              e.target.style.display = 'none'
              e.target.parentElement.style.background = FAVICON_COLORS[initial] || '#6366f1'
              e.target.parentElement.innerText = initial
            }} 
          />
        ) : initial}
      </div>
      <div className="link-info">
        <div className="link-title">{link.title}</div>
        <div className="link-url">{link.url.replace(/^https?:\/\//, '')}</div>
      </div>

      <div className="link-meta">
        {link.savedAt && (
          <span className="link-time">{timeAgo(link.savedAt)}</span>
        )}

        {/* Contenedor relativo para que el dropdown se posicione bien */}
        <div style={{ position: 'relative' }}>
          <button
            className="link-menu-btn"
            onClick={(e) => {
              e.stopPropagation()
              setMenuOpen(!menuOpen)
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="5" r="1"/>
              <circle cx="12" cy="12" r="1"/>
              <circle cx="12" cy="19" r="1"/>
            </svg>
          </button>

          {/* ← El dropdown va FUERA del button, dentro del div */}
          {menuOpen && (
            <div className="link-menu-dropdown" onClick={(e) => e.stopPropagation()}>
              <button onClick={() => { onToggleFavorite?.(link); setMenuOpen(false) }}>
                ⭐ {link.favorite ? 'Quitar favorito' : 'Favorito'}
              </button>
              <button onClick={() => { onDelete?.(link); setMenuOpen(false) }}>
                🗑️ Eliminar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}