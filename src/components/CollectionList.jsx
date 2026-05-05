import { Folder, Trash2, ChevronRight, Plus } from 'lucide-react'
import { motion } from 'framer-motion'

export function CollectionList({ collections, activeId, onSelect, onAddCollection, onDeleteCollection }) {
  return (
    <div>
      <div className="section-label">
        Colecciones
        <div className="section-label-actions">
          <button className="icon-btn" onClick={onAddCollection} style={{ width: 24, height: 24 }} title="Nueva colección">
            <Plus size={14} />
          </button>
        </div>
      </div>

      {collections.map((col, index) => (
        <motion.div
          key={col.id}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.05 }}
          whileHover={{ x: 4 }}
          className={`collection-item ${activeId === col.id ? 'active' : ''}`}
          onClick={() => onSelect(col)}
        >
          <div className="col-icon">
            <Folder size={18} fill="currentColor" fillOpacity={0.1} />
          </div>
          <div className="col-info">
            <div className="col-name">{col.name}</div>
            <div className="col-count">{col.links.length} enlaces</div>
          </div>
          
          <button 
            className="icon-btn col-delete-btn" 
            onClick={(e) => {
              e.stopPropagation();
              onDeleteCollection?.(col);
            }}
            title="Eliminar colección"
          >
            <Trash2 size={14} />
          </button>

          <ChevronRight className="col-arrow" size={14} />
        </motion.div>
      ))}
    </div>
  )
}
