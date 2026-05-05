// src/popup/Popup.jsx
import { useState, useEffect } from 'react'
import { SearchBar } from '../components/SearchBar'
import { CollectionList } from '../components/CollectionList'
import { LinkCard } from '../components/LinkCard'
import {
  getCollections, saveCollections,
  getRecentLinks, addRecentLink,
  getSettings, saveSettings,
  getFavorites, toggleFavorite,
  deleteLinkFromCollection, updateLinkInCollection,
} from '../services/storage'
import { Modal } from '../components/Modal'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Link as LinkIcon, Moon, Sun, MoreHorizontal, 
  Search, Folder, Star, Clock, Settings, ChevronLeft,
  FolderPlus, Plus
} from 'lucide-react'

const isExtension = typeof chrome !== 'undefined' && chrome.runtime

export default function Popup() {
  const [tab, setTab] = useState('collections')
  const [collections, setCollections] = useState([])
  const [recentLinks, setRecentLinks] = useState([])
  const [favorites, setFavorites] = useState([])
  const [activeCollection, setActiveCollection] = useState(null)
  const [search, setSearch] = useState('')
  const [theme, setTheme] = useState('light')

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState('link') // 'link' | 'collection'
  const [modalTitle, setModalTitle] = useState('')
  const [modalUrl, setModalUrl] = useState('')
  const [modalFavicon, setModalFavicon] = useState('')

  // Edit State
  const [editTarget, setEditTarget] = useState(null) // link being edited

  // Confirmation State
  const [deleteTarget, setDeleteTarget] = useState(null) // { type: 'link' | 'collection', item: any }
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)

  // ── Cargar datos al abrir ──────────────────────────────────────
  useEffect(() => {
    getCollections().then(setCollections)
    getRecentLinks().then(setRecentLinks)
    getSettings().then((s) => setTheme(s.theme || 'light'))
    getFavorites().then(setFavorites)
  }, [])

  // ── Tema ───────────────────────────────────────────────────────
  useEffect(() => {
    document.body.className = theme === 'dark' ? 'dark' : ''
  }, [theme])

  async function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    await saveSettings({ theme: next })
  }

  // ── Abrir enlace ───────────────────────────────────────────────
  async function openLink(url) {
    const link = collections.flatMap((c) => c.links).find((l) => l.url === url)
    if (link) await addRecentLink(link)

    if (isExtension) {
      chrome.tabs.create({ url })
    } else {
      window.open(url, '_blank')
    }

    getRecentLinks().then(setRecentLinks)
  }

  // ── Abrir todos los links de una colección ─────────────────────
  function openAll(links) {
    if (isExtension) {
      chrome.runtime.sendMessage({
        type: 'OPEN_ALL_LINKS',
        urls: links.map((l) => l.url),
      })
    } else {
      links.forEach((l) => window.open(l.url, '_blank'))
    }
  }

  // ── Crear colección ────────────────────────────────────────────
  function openAddCollection() {
    setModalMode('collection')
    setModalTitle('')
    setModalUrl('')
    setEditTarget(null)
    setIsModalOpen(true)
  }

  async function handleAddCollection() {
    const name = modalTitle.trim()
    if (!name) return
    const newCol = { id: Date.now().toString(), name: name, links: [] }
    const updated = [...collections, newCol]
    setCollections(updated)
    await saveCollections(updated)
    setIsModalOpen(false)
  }

  // ── Guardar pestaña actual en la colección abierta ─────────────
  async function openAddLink() {
    if (!activeCollection) return
    setEditTarget(null)

    if (isExtension) {
      chrome.runtime.sendMessage({ type: 'GET_CURRENT_TAB' }, async (tab) => {
        setModalMode('link')
        setModalTitle(tab?.title || '')
        setModalUrl(tab?.url || '')
        setModalFavicon(tab?.favIconUrl || '')
        setIsModalOpen(true)
      })
    } else {
      setModalMode('link')
      setModalTitle('')
      setModalUrl('')
      setModalFavicon('')
      setIsModalOpen(true)
    }
  }

  // ── Abrir modal para editar link ───────────────────────────────
  function openEditLink(link) {
    setModalMode('link')
    setEditTarget(link)
    setModalTitle(link.title)
    setModalUrl(link.url)
    setModalFavicon(link.favicon)
    setIsModalOpen(true)
  }

  async function handleAddLink() {
    if (!activeCollection) return
    const title = modalTitle.trim()
    const url = modalUrl.trim()
    if (!url) return

    if (editTarget) {
      // MODO EDICIÓN
      const updated = await updateLinkInCollection(activeCollection.id, editTarget.id, { title, url })
      setCollections(updated)
      setActiveCollection(updated.find((c) => c.id === activeCollection.id))
      setEditTarget(null)
    } else {
      // MODO CREACIÓN
      let favicon = modalFavicon
      if (!favicon && url.startsWith('http')) {
        try {
          const domain = new URL(url).hostname
          favicon = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
        } catch {
          favicon = title?.[0]?.toUpperCase() || '?'
        }
      } else if (!favicon) {
        favicon = title?.[0]?.toUpperCase() || '?'
      }

      const newLink = {
        id: Date.now().toString(),
        title: title || url,
        url,
        favicon,
        savedAt: Date.now(),
      }
      const updated = collections.map((col) =>
        col.id === activeCollection.id
          ? { ...col, links: [...col.links, newLink] }
          : col
      )
      setCollections(updated)
      setActiveCollection(updated.find((c) => c.id === activeCollection.id))
      await saveCollections(updated)
    }

    setIsModalOpen(false)
  }

  // ── Eliminar link (con confirmación) ───────────────────────────
  function handleDeleteLink(link) {
    setDeleteTarget({ type: 'link', item: link })
    setIsConfirmOpen(true)
  }

  // ── Eliminar colección (con confirmación) ──────────────────────
  function handleDeleteCollection(collection) {
    setDeleteTarget({ type: 'collection', item: collection })
    setIsConfirmOpen(true)
  }

  // ── Ejecutar eliminación confirmada ────────────────────────────
  async function confirmDeletion() {
    if (!deleteTarget) return

    if (deleteTarget.type === 'link') {
      const link = deleteTarget.item
      if (activeCollection) {
        const updated = await deleteLinkFromCollection(activeCollection.id, link.id)
        setCollections(updated)
        setActiveCollection(updated.find((c) => c.id === activeCollection.id))
      }
    } else if (deleteTarget.type === 'collection') {
      const collection = deleteTarget.item
      const updated = collections.filter((c) => c.id !== collection.id)
      setCollections(updated)
      await saveCollections(updated)
      if (activeCollection?.id === collection.id) setActiveCollection(null)
    }

    setIsConfirmOpen(false)
    setDeleteTarget(null)
  }

  // ── Favorito toggle ────────────────────────────────────────────
  async function handleToggleFavorite(link) {
    await toggleFavorite(link)
    getFavorites().then(setFavorites)
  }

  // ── Export JSON ────────────────────────────────────────────────
  function exportData() {
    getCollections().then((cols) => {
      const json = JSON.stringify({ collections: cols }, null, 2)
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      if (isExtension) {
        chrome.downloads.download({ url, filename: 'devlynk-backup.json' })
      } else {
        const a = document.createElement('a')
        a.href = url
        a.download = 'devlynk-backup.json'
        a.click()
      }
    })
  }

  // ── Import JSON ────────────────────────────────────────────────
  function importData(e) {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      try {
        const { collections: imported } = JSON.parse(ev.target.result)
        await saveCollections(imported)
        setCollections(imported)
        alert('✅ Datos importados correctamente')
      } catch {
        alert('❌ El archivo no es válido')
      }
    }
    reader.readAsText(file)
  }

  // ── Búsqueda global ────────────────────────────────────────────
  const searchResults = search.trim().length > 0
    ? collections.flatMap((col) =>
        col.links.filter(
          (l) =>
            l.title.toLowerCase().includes(search.toLowerCase()) ||
            l.url.toLowerCase().includes(search.toLowerCase())
        )
      )
    : []

  // ──────────────────────────────────────────────────────────────
  return (
    <div className={`popup ${theme === 'dark' ? 'dark' : ''}`}>

      {/* Header */}
      <div className="header">
        <div className="brand-container">
          <img src="/Logo_no_fondo.png" alt="DevLynk Logo" className="brand-logo" />
          <span className="brand">Dev<span>Lynk</span></span>
        </div>
        <div className="header-actions">
          <button className="icon-btn" onClick={toggleTheme} title="Cambiar tema">
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          <button className="icon-btn">
            <MoreHorizontal size={18} />
          </button>
        </div>
      </div>

      {/* Search */}
      <SearchBar
        value={search}
        onChange={setSearch}
        onNew={activeCollection ? openAddLink : openAddCollection}
        actionLabel={activeCollection ? 'Nuevo Enlace' : 'Nueva Carpeta'}
        actionClass={activeCollection ? 'btn-add-link' : ''}
        actionIcon={activeCollection ? <LinkIcon size={14} strokeWidth={2.5} /> : <FolderPlus size={14} strokeWidth={2.5} />}
      />

      {/* Resultado de búsqueda */}
      {search.trim().length > 0 ? (
        <div className="popup-body">
          <div className="section-label">
            {searchResults.length} resultado{searchResults.length !== 1 ? 's' : ''}
          </div>
          {searchResults.length === 0 ? (
            <div className="empty-state">No se encontraron enlaces</div>
          ) : (
            searchResults.map((link, i) => (
              <LinkCard 
                key={link.id} 
                link={link} 
                index={i} 
                onClick={openLink} 
                onEdit={() => {
                  const col = collections.find(c => c.links.some(l => l.id === link.id))
                  if (col) setActiveCollection(col)
                  openEditLink(link)
                }}
                onDelete={handleDeleteLink}
                onToggleFavorite={handleToggleFavorite}
              />
            ))
          )}
        </div>
      ) : (
        <>
          {/* Vista de colección abierta */}
          {activeCollection ? (
            <div className="popup-body">
              <div className="section-label" style={{ cursor: 'pointer' }} onClick={() => setActiveCollection(null)}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ChevronLeft size={14} />
                  {activeCollection.name}
                </span>
                <button
                  className="btn-open-all"
                  onClick={(e) => { e.stopPropagation(); openAll(activeCollection.links) }}
                >
                  Abrir Todo
                </button>
              </div>

              {activeCollection.links.length === 0 ? (
                <div className="empty-state">
                  <p>Esta colección está vacía.<br/>Presiona <strong>+ Nuevo Enlace</strong> para guardar la pestaña actual.</p>
                </div>
              ) : (
                activeCollection.links.map((link, i) => (
                  <LinkCard
                    key={link.id}
                    link={link}
                    index={i}
                    onClick={openLink}
                    onEdit={openEditLink}
                    onDelete={handleDeleteLink}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))
              )}
            </div>
          ) : (
            /* Vista principal por tab */
            <div className="popup-body">

              {tab === 'collections' && (
                <>
                  <CollectionList
                    collections={collections}
                    activeId={null}
                    onSelect={setActiveCollection}
                    onAddCollection={openAddCollection}
                    onDeleteCollection={handleDeleteCollection}
                  />
                  <div className="divider" />
                  <div className="section-label">
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={12} />
                      Enlaces Recientes
                    </span>
                  </div>
                  {recentLinks.length === 0 ? (
                    <div className="empty-state" style={{ padding: '16px' }}>
                      <p>Aún no hay enlaces recientes</p>
                    </div>
                  ) : (
                    recentLinks.map((link, i) => (
                      <LinkCard 
                        key={link.id} 
                        link={link} 
                        index={i} 
                        onClick={openLink} 
                        onEdit={() => {
                          const col = collections.find(c => c.links.some(l => l.id === link.id))
                          if (col) setActiveCollection(col)
                          openEditLink(link)
                        }}
                        onDelete={handleDeleteLink}
                        onToggleFavorite={handleToggleFavorite} 
                      />
                    ))
                  )}
                </>
              )}

               {tab === 'favorites' && (
                favorites.length === 0 ? (
                  <div className="empty-state">
                    <Star size={32} style={{ opacity: 0.3 }} />
                    <p>Marca enlaces como favoritos<br/>para verlos aquí</p>
                  </div>
                ) : (
                  <>
                    <div className="section-label">Favoritos</div>
                    {favorites.map((link, i) => (
                      <LinkCard
                        key={link.id}
                        link={link}
                        index={i}
                        onClick={openLink}
                        onEdit={() => {
                          const col = collections.find(c => c.links.some(l => l.id === link.id))
                          if (col) setActiveCollection(col)
                          openEditLink(link)
                        }}
                        onDelete={handleDeleteLink}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </>
                )
              )}

              {tab === 'recent' && (
                <>
                  <div className="section-label">Recientes</div>
                  {recentLinks.length === 0 ? (
                    <div className="empty-state"><p>Aún no hay enlaces recientes</p></div>
                  ) : (
                    recentLinks.map((link, i) => (
                      <LinkCard 
                        key={link.id} 
                        link={link} 
                        index={i} 
                        onClick={openLink} 
                        onEdit={() => {
                          const col = collections.find(c => c.links.some(l => l.id === link.id))
                          if (col) setActiveCollection(col)
                          openEditLink(link)
                        }}
                        onDelete={handleDeleteLink}
                        onToggleFavorite={handleToggleFavorite} 
                      />
                    ))
                  )}
                </>
              )}

              {tab === 'settings' && (
                <div style={{ padding: '16px' }}>
                  <div className="section-label" style={{ padding: '0 0 12px' }}>Configuración</div>

                  <div className="settings-row">
                    <span>Tema</span>
                    <button className="btn-new" onClick={toggleTheme}>
                      {theme === 'light' ? '🌙 Oscuro' : '☀️ Claro'}
                    </button>
                  </div>

                  <div className="settings-row" style={{ marginTop: 12 }}>
                    <span>Exportar datos</span>
                    <button className="btn-new" onClick={exportData}>
                      ⬇️ Export JSON
                    </button>
                  </div>

                  <div className="settings-row" style={{ marginTop: 12 }}>
                    <span>Importar datos</span>
                    <label className="btn-new" style={{ cursor: 'pointer' }}>
                      ⬆️ Import JSON
                      <input
                        type="file"
                        accept=".json"
                        style={{ display: 'none' }}
                        onChange={importData}
                      />
                    </label>
                  </div>

                  <div className="settings-row" style={{ marginTop: 12 }}>
                    <span style={{ fontSize: 12, color: 'var(--text3)' }}>DevLynk v1.0.0</span>
                  </div>
                </div>
              )}

            </div>
          )}
        </>
      )}

      {/* Tab bar */}
      <div className="tab-bar">
        {[
          { id: 'collections', label: 'Carpetas', icon: <Folder size={16} /> },
          { id: 'favorites', label: 'Favoritos', icon: <Star size={16} /> },
          { id: 'recent', label: 'Historial', icon: <Clock size={16} /> },
          { id: 'settings', label: 'Ajustes', icon: <Settings size={16} /> },
        ].map(({ id, label, icon }) => (
          <button
            key={id}
            className={`tab ${tab === id ? 'active' : ''}`}
            onClick={() => { setTab(id); setActiveCollection(null) }}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      {/* Modal para Nuevo Enlace o Nueva Colección */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditTarget(null); }}
        title={modalMode === 'link' ? (editTarget ? 'Editar Enlace' : 'Nuevo Enlace') : 'Nueva Colección'}
        onConfirm={modalMode === 'link' ? handleAddLink : handleAddCollection}
        confirmLabel={editTarget ? 'Actualizar' : 'Guardar'}
      >
        <div className="form-group">
          <label>{modalMode === 'link' ? 'Nombre del enlace' : 'Nombre de la colección'}</label>
          <input
            type="text"
            placeholder={modalMode === 'link' ? 'Ej: Documentación de React' : 'Ej: Proyectos Personales'}
            value={modalTitle}
            onChange={(e) => setModalTitle(e.target.value)}
            autoFocus
          />
        </div>
        {modalMode === 'link' && (
          <div className="form-group">
            <label>URL</label>
            <input
              type="text"
              placeholder="https://..."
              value={modalUrl}
              onChange={(e) => setModalUrl(e.target.value)}
            />
          </div>
        )}
      </Modal>

      {/* Modal de Confirmación de Eliminación */}
      <Modal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        title={<span className="modal-title warning">{deleteTarget?.type === 'link' ? '¿Eliminar enlace?' : '¿Eliminar colección?'}</span>}
        confirmLabel="Eliminar"
        confirmClass="btn-danger"
        onConfirm={confirmDeletion}
      >
        <p>
          ¿Estás seguro de que deseas eliminar <strong>{deleteTarget?.item?.title || deleteTarget?.item?.name}</strong>?
          {deleteTarget?.type === 'collection' && " Esto eliminará también todos los enlaces guardados dentro."}
        </p>
      </Modal>

    </div>
  )
}