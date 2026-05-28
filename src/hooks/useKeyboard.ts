import { useEffect, useRef } from 'react'
import { useStore } from '../store'

export function useKeyboard() {
  const chordRef = useRef<{ key: string; timer: number } | null>(null)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const state = useStore.getState()
      const key = e.key
      const target = e.target as HTMLElement
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable

      if (state.commandPaletteOpen) {
        if (key === 'Escape') state.setCommandPaletteOpen(false)
        return
      }

      if (state.helpOpen) {
        if (key === 'Escape') state.setHelpOpen(false)
        return
      }

      if (state.mode === 'INSERT') {
        if (key === 'Escape' && isInput) {
          e.preventDefault()
          state.setMode('NORMAL')
          ;(target as HTMLInputElement).blur()
        }
        return
      }

      if (state.mode === 'NORMAL') {
        if (key === 'Escape') {
          if (state.rightPanel) state.setRightPanel(null)
          state.setActiveThread(null)
          state.setCommandPaletteOpen(false)
          state.setHelpOpen(false)
          state.setReactionPickerOpen(false)
          return
        }

        if (key === 'i' && (state.activeChannel || state.activeDM)) {
          e.preventDefault()
          state.setMode('INSERT')
          const composer = document.querySelector('.composer-textarea') as HTMLTextAreaElement
          if (composer) composer.focus()
          return
        }

        if (key === '/') {
          e.preventDefault()
          state.setCommandPaletteOpen(true)
          return
        }

        if (e.ctrlKey && key === 'k') {
          e.preventDefault()
          state.setCommandPaletteOpen(true)
          return
        }

        if (key === '?') {
          e.preventDefault()
          state.setHelpOpen(true)
          return
        }

        if (e.ctrlKey && e.shiftKey && key === 'D') {
          state.setSidebarCollapsed(true)
          return
        }
        if (e.ctrlKey && e.shiftKey && key === 'I') {
          state.setRightPanel(state.rightPanel ? null : 'members')
          return
        }

        if (key === 'j' || key === 'ArrowDown' || key === 'k' || key === 'ArrowUp') {
          if (e.defaultPrevented) return
          if (target.closest('[data-sidebar]')) return
          e.preventDefault()
          const currentMessages = state.activeChannel
            ? state.messages[state.activeChannel.id]
            : state.activeDM
              ? state.messages[state.activeDM.id]
              : []
          if (!currentMessages) return
          const maxIdx = currentMessages.length - 1
          const dir = (key === 'j' || key === 'ArrowDown') ? 1 : -1
          const newIdx = Math.max(0, Math.min(maxIdx, state.focusedMessageIdx + dir))
          state.setFocusedMessageIdx(newIdx)
          return
        }

        if (key === 't' && state.focusedMessageIdx >= 0) {
          const currentMessages = state.activeChannel
            ? state.messages[state.activeChannel.id]
            : state.activeDM
              ? state.messages[state.activeDM.id]
              : []
          const msg = currentMessages?.[state.focusedMessageIdx]
          if (msg) {
            state.setActiveThread(msg)
            state.setRightPanel('thread')
          }
          return
        }

        if (key === 'r' && state.focusedMessageIdx >= 0) {
          state.setReactionPickerOpen(true)
          return
        }

        if (key === 'g') {
          if (chordRef.current?.key === 'g') {
            clearTimeout(chordRef.current.timer)
            chordRef.current = null
            state.setWhichKeyVisible(false)
            state.setWhichKeyPending('')
            state.setFocusedMessageIdx(0)
            return
          }
          const timer = window.setTimeout(() => {
            chordRef.current = null
            useStore.getState().setWhichKeyVisible(false)
            useStore.getState().setWhichKeyPending('')
          }, 800)
          chordRef.current = { key: 'g', timer }
          state.setWhichKeyVisible(true)
          state.setWhichKeyPending('_')
          return
        }

        if (key === 'G') {
          state.setFocusedMessageIdx(-1)
          if (state.activeChannel) state.markChannelRead(state.activeChannel.id)
          if (state.activeDM) state.markDMRead(state.activeDM.id)
          return
        }

        if (chordRef.current?.key === 'g') {
          clearTimeout(chordRef.current.timer)
          state.setWhichKeyVisible(false)
          state.setWhichKeyPending('')
          if (key === 'c') {
            if (state.channels.length > 0) state.setActiveChannel(state.channels[0])
            state.setActiveView('chat')
          } else if (key === 'd') {
            state.setActiveView('dms')
            if (state.dms.length > 0) {
              state.setActiveDM(state.dms[0] as any)
            }
          } else if (key === 'a') {
            state.setActiveView('activity')
          } else if (key === 'p') {
            state.setActiveView('admin')
          } else if (key === 's') {
            state.setActiveView('settings')
          } else if (key === 'b') {
            const sidebar = document.querySelector('[data-sidebar]')
            if (sidebar) {
              const first = sidebar.querySelector('[data-sidebar-item]') as HTMLElement
              first?.focus()
            }
          }
          chordRef.current = null
          return
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])
}
