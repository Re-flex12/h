import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import './index.css'
import { applyTheme } from './state/theme'
import { initAccount } from './state/account'
import { initStore } from './state/store'
import { loadTheme } from './storage/storage'

applyTheme(loadTheme())
void initStore().then(initAccount)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
