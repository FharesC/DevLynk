// src/components/SearchBar.jsx
export function SearchBar({ value, onChange, onNew }) {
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
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
        </svg>
        <input
          type="text"
          placeholder="Buscar enlaces..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoFocus
        />
      </div>
      <button className="btn-new" onClick={onNew}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M12 5v14"/>
        </svg>
        Nuevo
      </button>
    </div>
  )
}
