import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import Background from './assets/bg.svg'
import Logo from './assets/logo.svg'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App token={"123456"} bgUrl={Background} logoUrl={Logo} />
  </StrictMode>,
)
