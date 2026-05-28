import { useEffect } from 'react'
import { createBrowserRouter, Navigate, useParams } from 'react-router-dom'
import { useStore } from '../store'
import { AuthPage } from '../components/auth/AuthPage'
import { AppShell } from '../components/shell/AppShell'
import { JoinPage } from '../pages/JoinPage'
import { ChatView } from '../components/chat/ChatView'
import { ActivityView } from '../components/activity/ActivityView'
import { DMView } from '../components/dm/DMView'
import { AdminPanel } from '../components/admin/AdminPanel'
import { SettingsPage } from '../components/settings/SettingsPage'

function ProtectedRoute() {
  const authStage = useStore((s) => s.authStage)
  if (authStage !== 'authenticated') {
    return <Navigate to="/auth" replace />
  }
  return <AppShell />
}

function Placeholder() {
  return <div className="flex items-center justify-center h-full text-p5 text-[11px]">Select a channel or DM to start messaging</div>
}

function AppContent() {
  const activeView = useStore((s) => s.activeView)
  const activeChannel = useStore((s) => s.activeChannel)
  const activeDM = useStore((s) => s.activeDM)

  if (activeView === 'chat' && activeChannel) return <ChatView />
  if (activeView === 'dms' && activeDM) return <DMView />
  if (activeView === 'activity') return <ActivityView />
  if (activeView === 'admin') return <AdminPanel />
  if (activeView === 'settings') return <SettingsPage />
  return <Placeholder />
}

function DMRouteContent() {
  const { dmId } = useParams()
  const dms = useStore((s) => s.dms)
  const setActiveDM = useStore((s) => s.setActiveDM)
  const setActiveView = useStore((s) => s.setActiveView)

  useEffect(() => {
    const dm = dms.find((d) => d.id === dmId)
    if (dm) {
      setActiveDM(dm)
      setActiveView('dms')
    }
  }, [dmId])

  return <DMView />
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/auth" replace />,
  },
  {
    path: '/auth',
    element: <AuthPage />,
  },
  {
    path: '/app',
    element: <ProtectedRoute />,
    children: [
      { index: true, element: <AppContent /> },
      { path: 'dm/:dmId', element: <DMRouteContent /> },
    ],
  },
  {
    path: '/join/:token',
    element: <JoinPage />,
  },
])
