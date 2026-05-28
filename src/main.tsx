import React from 'react'
import ReactDOM from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { router } from './router'
import { useTheme } from './hooks/useTheme'
import { useAuthStore } from './store/authStore'
import { initStore } from './store/storeInit'
import './styles/globals.css'

initStore()
useAuthStore.getState().boot()

function App() {
  useTheme()
  return (
    <div className="flicker-container" style={{ height: '100vh', overflow: 'hidden' }}>
      <RouterProvider router={router} />
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
