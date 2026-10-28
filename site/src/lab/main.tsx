import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles.css'
import './lab.css'
import Lab from './Lab'

createRoot(document.getElementById('lab')!).render(
  <StrictMode>
    <Lab />
  </StrictMode>,
)
