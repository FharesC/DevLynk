# DevLynk — Chrome Extension

Resource launcher para developers. Organiza y accede a tus links técnicos en segundos.

---

## 🚀 Setup inicial

### 1. Instalar dependencias
```bash
npm install
```

### 2. Build del proyecto
```bash
npm run build
```
Esto genera la carpeta `dist/` que es lo que Chrome carga.

### 3. Cargar en Chrome
1. Abre Chrome y ve a `chrome://extensions`
2. Activa **"Modo desarrollador"** (toggle arriba a la derecha)
3. Clic en **"Cargar extensión sin empaquetar"**
4. Selecciona la carpeta `dist/`
5. ¡Listo! El ícono de DevLynk aparece en tu barra de extensiones

### 4. Ver cambios durante desarrollo
Cada vez que edites código, corre:
```bash
npm run build
```
Y en `chrome://extensions` haz clic en el ícono 🔄 de DevLynk para recargar.

---

## 📁 Estructura del proyecto

```
devlynk/
├── public/
│   ├── manifest.json       ← Configuración de la extensión
│   └── icons/              ← Íconos (agregar tus propios)
├── src/
│   ├── components/
│   │   ├── SearchBar.jsx
│   │   ├── CollectionList.jsx
│   │   └── LinkCard.jsx
│   ├── popup/
│   │   ├── main.jsx        ← Entry point de React
│   │   ├── Popup.jsx       ← Componente principal
│   │   └── styles.css
│   ├── services/
│   │   └── storage.js      ← chrome.storage wrapper
│   └── background/
│       └── serviceWorker.js ← Maneja Open All y guardar tabs
├── popup.html              ← HTML que Chrome renderiza
├── vite.config.js
└── package.json
```

---

## 🔑 APIs de Chrome usadas

| API | Para qué |
|-----|----------|
| `chrome.storage.local` | Guardar colecciones y links |
| `chrome.tabs.create()` | Abrir links / Open All |
| `chrome.tabs.query()` | Detectar pestaña actual |
| `chrome.runtime.sendMessage()` | Comunicar popup ↔ background |

---

## 📌 Próximos pasos (Fase 2)
- [ ] Botón "Guardar pestaña actual"
- [ ] Drag & drop para reordenar
- [ ] Tags por enlace
- [ ] Export/Import JSON
- [ ] chrome.storage.sync para sincronizar entre dispositivos
