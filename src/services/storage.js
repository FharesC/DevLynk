/**
 * storage.js
 * Wrapper sobre chrome.storage.local para guardar y leer datos de DevLynk.
 * Si estás en desarrollo (fuera de Chrome), usa localStorage como fallback.
 */

const isExtension = typeof chrome !== 'undefined' && chrome.storage

// ---------- COLECCIONES ----------



export async function getCollections() {
  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.get(['collections'], (result) => {
        resolve(result.collections || defaultCollections())
      })
    })
  } else {
    const data = localStorage.getItem('devlynk_collections')
    return data ? JSON.parse(data) : defaultCollections()
  }
}

export async function saveCollections(collections) {
  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ collections }, resolve)
    })
  } else {
    localStorage.setItem('devlynk_collections', JSON.stringify(collections))
  }
}

// ---------- RECIENTES ----------

export async function getRecentLinks() {
  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.get(['recentLinks'], (result) => {
        resolve(result.recentLinks || [])
      })
    })
  } else {
    const data = localStorage.getItem('devlynk_recent')
    return data ? JSON.parse(data) : defaultRecents()
  }
}

export async function addRecentLink(link) {
  const recents = await getRecentLinks()
  // Evitar duplicados, mover al tope si ya existe
  const filtered = recents.filter((r) => r.url !== link.url)
  const updated = [{ ...link, savedAt: Date.now() }, ...filtered].slice(0, 20) // máx 20 recientes

  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ recentLinks: updated }, resolve)
    })
  } else {
    localStorage.setItem('devlynk_recent', JSON.stringify(updated))
  }
}

// ---------- CONFIGURACIÓN ----------

export async function getSettings() {
  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.get(['settings'], (result) => {
        resolve(result.settings || { theme: 'light' })
      })
    })
  } else {
    const data = localStorage.getItem('devlynk_settings')
    return data ? JSON.parse(data) : { theme: 'light' }
  }
}

export async function saveSettings(settings) {
  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ settings }, resolve)
    })
  } else {
    localStorage.setItem('devlynk_settings', JSON.stringify(settings))
  }
}

// ---------- FAVORITOS ----------

export async function getFavorites() {
  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.get(['favorites'], (result) => {
        resolve(result.favorites || [])
      })
    })
  } else {
    const data = localStorage.getItem('devlynk_favorites')
    return data ? JSON.parse(data) : []
  }
}

export async function toggleFavorite(link) {
  const favorites = await getFavorites()
  const exists = favorites.find((f) => f.url === link.url)
  const updated = exists
    ? favorites.filter((f) => f.url !== link.url)   // ya era favorito → quitar
    : [{ ...link, favorite: true }, ...favorites]   // no era favorito → agregar

  if (isExtension) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ favorites: updated }, resolve)
    })
  } else {
    localStorage.setItem('devlynk_favorites', JSON.stringify(updated))
  }
}

export async function deleteLinkFromCollection(collectionId, linkId) {
  const collections = await getCollections()
  const updated = collections.map((col) =>
    col.id === collectionId
      ? { ...col, links: col.links.filter((l) => l.id !== linkId) }
      : col
  )
  await saveCollections(updated)
  return updated
}

// ---------- DATOS DE EJEMPLO ----------

function defaultCollections() {
  return [
    {
      id: '1',
      name: 'React Stack',
      links: [
        { id: 'l1', title: 'React Docs', url: 'https://react.dev', favicon: 'R' },
        { id: 'l2', title: 'Redux Toolkit', url: 'https://redux-toolkit.js.org', favicon: 'R' },
        { id: 'l3', title: 'Tailwind CSS', url: 'https://tailwindcss.com/docs', favicon: 'T' },
      ],
    },
    {
      id: '2',
      name: 'Backend Tools',
      links: [
        { id: 'l4', title: 'Supabase Docs', url: 'https://supabase.com/docs', favicon: 'S' },
        { id: 'l5', title: 'Prisma Docs', url: 'https://www.prisma.io/docs', favicon: 'P' },
      ],
    },
    {
      id: '3',
      name: 'Trabajo',
      links: [],
    },
  ]
}

function defaultRecents() {
  return [
    { id: 'r1', title: 'Next.js Documentation', url: 'https://nextjs.org/docs', favicon: 'N', savedAt: Date.now() - 120000 },
    { id: 'r2', title: 'Tailwind CSS Docs', url: 'https://tailwindcss.com/docs', favicon: 'T', savedAt: Date.now() - 900000 },
    { id: 'r3', title: 'Supabase Docs', url: 'https://supabase.com/docs', favicon: 'S', savedAt: Date.now() - 3600000 },
  ]
}

