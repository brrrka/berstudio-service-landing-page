import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './index.css'
import App from './App.jsx'
import { initPixel } from './tracking.js'
import { nicheFromPath } from './niches.js'

initPixel()

const container = document.getElementById('root')
const app = (
  <StrictMode>
    <App niche={nicheFromPath(window.location.pathname)} />
  </StrictMode>
)

// Hasil build sudah berisi HTML jadi (pre-render) → cukup "dihidupkan".
// Saat `npm run dev`, root masih kosong → render biasa.
if (container.firstElementChild) {
  hydrateRoot(container, app)
} else {
  createRoot(container).render(app)
}
