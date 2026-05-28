import { useEffect, useRef } from 'react'
import { Outlet } from 'react-router-dom'
import { TitleBar } from './TitleBar'
import { Sidebar } from './Sidebar'
import { StatusBar } from './StatusBar'
import { WhichKeyPopup } from './WhichKeyPopup'
import { useKeyboard } from '../../hooks/useKeyboard'
import { useSimulator } from '../../hooks/useSimulator'
import { useIdleTimer } from '../../hooks/useIdleTimer'
import { CommandPalette } from '../overlays/CommandPalette'
import { HelpOverlay } from '../overlays/HelpOverlay'
import { NotificationsPanel } from '../overlays/NotificationsPanel'
import { ReactionPicker } from '../overlays/ReactionPicker'
import { ProfilePopover } from '../overlays/ProfilePopover'
import { GrepOverlay } from '../overlays/GrepOverlay'
import { FileUpload } from '../overlays/FileUpload'
import { CreateChannel } from '../overlays/CreateChannel'
import { ChannelBrowser } from '../overlays/ChannelBrowser'
import { CreateWorkspace } from '../workspace/CreateWorkspace'
import { NotificationPrefs } from '../overlays/NotificationPrefs'
import { MatrixRain } from '../overlays/MatrixRain'
import { useStore } from '../../store'
import { useAuthStore } from '../../store/authStore'
import { subscribeToRooms } from '../../store/storeInit'

export function AppShell() {
  useKeyboard()
  useSimulator()
  const isIdle = useIdleTimer(300000)
  const initialized = useRef(false)

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true

    const authState = useAuthStore.getState()
    const store = useStore.getState()
    const wsId = authState.workspaceId ?? localStorage.getItem('tamino_workspace_id')
    if (!wsId) return

    if (authState.user) {
      store.setCurrentUser(authState.user)
    }

    store.fetchWorkspace(wsId)
    store.fetchChannels(wsId)
    store.fetchDMs(wsId)
  }, [])

  const channels = useStore((s) => s.channels)
  const activeChannel = useStore((s) => s.activeChannel)
  const dms = useStore((s) => s.dms)

  useEffect(() => {
    if (channels.length > 0 && !activeChannel) {
      useStore.getState().setActiveChannel(channels[0])
    }
  }, [channels.length, activeChannel])

  useEffect(() => {
    const chIds = channels.map((c) => c.id)
    const dmIds = dms.map((d) => d.id)
    if (chIds.length > 0 || dmIds.length > 0) {
      subscribeToRooms(chIds, dmIds)
    }
  }, [channels.length, dms.length])

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-bg">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar />
        <main className="flex-1 overflow-hidden">
          <Outlet />
        </main>
      </div>
      <div className="relative">
        <WhichKeyPopup />
        <StatusBar />
      </div>
      <CommandPalette />
      <HelpOverlay />
      <NotificationsPanel />
      <ReactionPicker />
      <ProfilePopover />
      <GrepOverlay />
      <FileUpload />
      <CreateChannel />
      <ChannelBrowser />
      <CreateWorkspace />
      <NotificationPrefs />
      {isIdle && <MatrixRain />}
    </div>
  )
}
