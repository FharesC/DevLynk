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
  deleteLinkFromCollection,
} from '../services/storage'
import { Modal } from '../components/Modal'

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

  async function handleAddLink() {
    if (!activeCollection) return
    const title = modalTitle.trim()
    const url = modalUrl.trim()
    if (!url) return

    // Si no hay favicon, intentamos obtener uno por dominio o usamos la inicial
    let favicon = modalFavicon
    if (!favicon && url.startsWith('http')) {
      try {
        const domain = new URL(url).hostname
        favicon = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`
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
    setIsModalOpen(false)
  }

  // ── Eliminar link de una colección ─────────────────────────────
  async function handleDeleteLink(link) {
    if (!activeCollection) return
    const updated = await deleteLinkFromCollection(activeCollection.id, link.id)
    setCollections(updated)
    setActiveCollection(updated.find((c) => c.id === activeCollection.id))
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
        <div className="logo">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
          </svg>
        </div>
        <span className="brand">Dev<span>Lynk</span></span>
        <div className="header-actions">
          <button className="icon-btn" onClick={toggleTheme} title="Cambiar tema">
            {theme === 'light' ? (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4"/>
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
              </svg>
            )}
          </button>
          <button className="icon-btn">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Search */}
      <SearchBar value={search} onChange={setSearch} onNew={activeCollection ? openAddLink : openAddCollection} />

      {/* Resultado de búsqueda */}
      {search.trim().length > 0 ? (
        <div className="popup-body">
          <div className="section-label">
            {searchResults.length} resultado{searchResults.length !== 1 ? 's' : ''}
          </div>
          {searchResults.length === 0 ? (
            <div className="empty-state">No se encontraron enlaces</div>
          ) : (
            searchResults.map((link) => (
              <LinkCard key={link.id} link={link} onClick={openLink} />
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
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m15 18-6-6 6-6"/>
                  </svg>
                  {activeCollection.name}
                </span>
                <button
                  className="btn-open-all"
                  onClick={(e) => { e.stopPropagation(); openAll(activeCollection.links) }}
                >
                  Open All
                </button>
              </div>

              {activeCollection.links.length === 0 ? (
                <div className="empty-state">
                  <p>Esta colección está vacía.<br/>Presiona <strong>+ Nuevo</strong> para guardar la pestaña actual.</p>
                </div>
              ) : (
                activeCollection.links.map((link) => (
                  <LinkCard
                    key={link.id}
                    link={link}
                    onClick={openLink}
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
                  />
                  <div className="divider" />
                  <div className="section-label">
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                      </svg>
                      Enlaces Recientes
                    </span>
                  </div>
                  {recentLinks.length === 0 ? (
                    <div className="empty-state" style={{ padding: '16px' }}>
                      <p>Aún no hay enlaces recientes</p>
                    </div>
                  ) : (
                    recentLinks.map((link) => (
                      <LinkCard key={link.id} link={link} onClick={openLink} onToggleFavorite={handleToggleFavorite} />
                    ))
                  )}
                </>
              )}

              {tab === 'favorites' && (
                favorites.length === 0 ? (
                  <div className="empty-state">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.3 }}>
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                    </svg>
                    <p>Marca enlaces como favoritos<br/>para verlos aquí</p>
                  </div>
                ) : (
                  <>
                    <div className="section-label">Favoritos</div>
                    {favorites.map((link) => (
                      <LinkCard
                        key={link.id}
                        link={link}
                        onClick={openLink}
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
                    recentLinks.map((link) => (
                      <LinkCard key={link.id} link={link} onClick={openLink} onToggleFavorite={handleToggleFavorite} />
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
          { id: 'collections', label: 'Colecciones', icon: (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            </svg>
          )},
          { id: 'favorites', label: 'Favoritos', icon: (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
          )},
          { id: 'recent', label: 'Recientes', icon: (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
          )},
          { id: 'settings', label: 'Ajustes', icon: (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
          )},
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
        onClose={() => setIsModalOpen(false)}
        title={modalMode === 'link' ? 'Nuevo Enlace' : 'Nueva Colección'}
        onConfirm={modalMode === 'link' ? handleAddLink : handleAddCollection}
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

    </div>
  )
}