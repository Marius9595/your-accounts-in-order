import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import i18n, { type Locale } from '../shared/ui/i18n/i18n'
import './registerI18n'
import '../shared/ui/styles/reset.css'
import '../shared/ui/styles/tokens.css'
import App from './App'
import { detectInitialLocale } from './router'
import { registerPwa } from '../shared/infrastructure/pwa/registerSw'
import { requestStoragePersistence } from '../shared/infrastructure/pwa/storagePersistence'

const [, lang] = window.location.pathname.split('/')
const locale: Locale = lang === 'es' || lang === 'en' ? lang : detectInitialLocale()
void i18n.changeLanguage(locale)
document.documentElement.lang = locale

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

registerPwa()
void requestStoragePersistence()
