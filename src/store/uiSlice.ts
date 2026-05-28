import type { Mode, RightPanelView, ThemeKey } from '../types'

export interface UISlice {
  mode: Mode
  rightPanel: RightPanelView
  commandPaletteOpen: boolean
  helpOpen: boolean
  notificationsOpen: boolean
  notificationsOpenPanel: boolean
  focusedMessageIdx: number
  sidebarCollapsed: boolean
  theme: ThemeKey
  reactionPickerOpen: boolean
  profilePopoverUser: string | null
  grepOpen: boolean
  whichKeyVisible: boolean
  whichKeyPending: string
  fileUploadOpen: boolean
  setMode: (mode: Mode) => void
  setRightPanel: (panel: RightPanelView) => void
  setCommandPaletteOpen: (open: boolean) => void
  setHelpOpen: (open: boolean) => void
  setNotificationsOpen: (open: boolean) => void
  setFocusedMessageIdx: (idx: number) => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setTheme: (theme: ThemeKey) => void
  setReactionPickerOpen: (open: boolean) => void
  setProfilePopoverUser: (user: string | null) => void
  setGrepOpen: (open: boolean) => void
  setWhichKeyVisible: (visible: boolean) => void
  setWhichKeyPending: (key: string) => void
  setFileUploadOpen: (open: boolean) => void
}
