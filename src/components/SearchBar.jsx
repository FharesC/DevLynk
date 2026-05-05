// src/components/SearchBar.jsx
import { Search, Plus } from 'lucide-react'

export function SearchBar({ value, onChange, onNew, actionLabel = 'Nuevo', actionIcon, actionClass = '' }) {
  return (
    <div style={{
      padding: '12px 14px',
      borderBottom: '1px solid var(--border)',
      display: 'flex',
      gap: '10px',
      alignItems: 'center',
      background: 'var(--bg)',
    }}>
      <div className="search-field">
        <Search size={14} />
        <input
          type="text"
          placeholder="Buscar enlaces..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoFocus
        />
      </div>
      <button className={`btn-new ${actionClass}`} onClick={onNew}>
        {actionIcon || <Plus size={14} strokeWidth={2.5} />}
        {actionLabel}
      </button>
    </div>
  )
}
