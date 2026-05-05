// src/components/LinkCard.jsx
import { useState } from 'react'
import { motion } from 'framer-motion'
import { Star, Trash2, MoreVertical } from 'lucide-react'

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

export function LinkCard({ link, onClick, onDelete, onEdit, onToggleFavorite, index }) {
  const [menuOpen, setMenuOpen] = useState(false)
  
  // Intentar obtener una URL de imagen válida (más resolución)
  let faviconUrl = null
  if (link.favicon?.startsWith('http') || link.favicon?.startsWith('data:image')) {
    faviconUrl = link.favicon
  } else {
    try {
      const domain = new URL(link.url).hostname
      faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
    } catch (e) {
      faviconUrl = null
    }
  }

  const initial = link.favicon && link.favicon.length <= 2 ? link.favicon : (link.title?.[0]?.toUpperCase() || '?')
  // Solo aplicamos color de fondo sólido si NO hay imagen. Si hay imagen, el CSS maneja el fondo sutil.
  const bgStyle = faviconUrl ? {} : { background: FAVICON_COLORS[initial] || '#6366f1' }

  return (
    <motion.div 
      className="link-item" 
      onClick={() => onClick(link.url)}
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: (index || 0) * 0.03 }}
      whileHover={{ x: 2 }}
    >
      <div className="link-favicon" style={bgStyle}>
        {faviconUrl ? (
          <img 
            src={faviconUrl} 
            alt="" 
            className="favicon-img"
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

        <div style={{ position: 'relative' }}>
          <button
            className="link-menu-btn"
            onClick={(e) => {
              e.stopPropagation()
              setMenuOpen(!menuOpen)
            }}
          >
            <MoreVertical size={14} />
          </button>

          {menuOpen && (
            <motion.div 
              className="link-menu-dropdown" 
              onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.1 }}
            >
              <button onClick={() => { onToggleFavorite?.(link); setMenuOpen(false) }}>
                <Star size={13} fill={link.favorite ? 'currentColor' : 'none'} style={{ marginRight: 8, verticalAlign: 'middle' }} />
                {link.favorite ? 'Quitar favorito' : 'Favorito'}
              </button>
              <button onClick={() => { onEdit?.(link); setMenuOpen(false) }}>
                <div style={{ display: 'inline-flex', marginRight: 8, verticalAlign: 'middle' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </div>
                Editar
              </button>
              <button className="danger" onClick={() => { onDelete?.(link); setMenuOpen(false) }}>
                <Trash2 size={13} style={{ marginRight: 8, verticalAlign: 'middle' }} />
                Eliminar
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  )
}