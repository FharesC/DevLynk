export function CollectionList({ collections, activeId, onSelect, onAddCollection }) {
  return (
    <div>
      <div className="section-label">
        Colecciones
        <div className="section-label-actions">
          <button className="icon-btn" onClick={onAddCollection} style={{ width: 24, height: 24 }} title="Nueva colección">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M12 5v14"/>
            </svg>
          </button>
        </div>
      </div>

      {collections.map((col) => (
        <div
          key={col.id}
          className={`collection-item ${activeId === col.id ? 'active' : ''}`}
          onClick={() => onSelect(col)}
        >
          <div className="col-icon">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <div className="col-info">
            <div className="col-name">{col.name}</div>
            <div className="col-count">{col.links.length} enlaces</div>
          </div>
          <svg className="col-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 18 6-6-6-6"/>
          </svg>
        </div>
      ))}
    </div>
  )
}
