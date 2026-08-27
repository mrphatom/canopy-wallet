import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Register only in the packaged mobile-web build. The worker caches the app
// shell, never the Sepolia RPC response or wallet data.
// Source: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('/service-worker.js', { scope: '/' }) })
}
