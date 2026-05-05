/**
 * background.js — Service Worker de DevLynk
 * Corre en segundo plano aunque el popup esté cerrado.
 * Maneja: abrir bundles de tabs, guardar la pestaña activa.
 */

// Escucha mensajes desde el popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  
  if (message.type === 'OPEN_ALL_LINKS') {
    // Abre todos los links de una colección
    const { urls } = message
    urls.forEach((url) => {
      chrome.tabs.create({ url, active: false })
    })
    sendResponse({ success: true })
  }

  if (message.type === 'GET_CURRENT_TAB') {
    // Devuelve la URL y título de la pestaña activa (para "Guardar enlace actual")
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        sendResponse({
          url: tabs[0].url,
          title: tabs[0].title,
          favIconUrl: tabs[0].favIconUrl,
        })
      } else {
        sendResponse(null)
      }
    })
    return true // necesario para respuesta async
  }

  return true
})
