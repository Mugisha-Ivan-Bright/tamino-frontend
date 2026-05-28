import { getSocket, type SocketEvent } from '../lib/socket'
import { useStore } from './index'
import { useMessageStore } from './messageStore'
import { usePresenceStore } from './presenceStore'
import { useNotificationStore } from './notificationStore'
import { useChannelStore } from './channelStore'
import { useThreadStore } from './threadStore'

export function initStore() {
  const socket = getSocket()

  socket.on((event: SocketEvent) => {
    switch (event.type) {
      case 'message.new': {
        const s = useStore.getState()
        s.addMessage(event.channelId, event.message)
        useMessageStore.getState().addMessage(event.channelId, event.message)
        break
      }

      case 'message.edited': {
        const s = useStore.getState()
        const msgs = s.messages[event.channelId]
        if (msgs) {
          const updated = msgs.map((m) => m.id === event.message.id ? { ...m, ...event.message } : m)
          s.setMessages(event.channelId, updated)
        }
        break
      }

      case 'message.deleted': {
        const s = useStore.getState()
        const msgs = s.messages[event.channelId]
        if (msgs) {
          s.setMessages(event.channelId, msgs.filter((m) => m.id !== event.messageId))
        }
        break
      }

      case 'message.reaction': {
        const s = useStore.getState()
        const msgs = s.messages[event.channelId]
        if (!msgs) break
        const updated = msgs.map((m) =>
          m.id === event.messageId
            ? { ...m, reactions: [...(m.reactions ?? []).filter((r) => r.code !== event.reaction.code), { ...event.reaction, mine: false }] }
            : m,
        )
        s.setMessages(event.channelId, updated)
        break
      }

      case 'dm.new': {
        const s = useStore.getState()
        const existing = s.messages[event.dmId] ?? []
        s.setMessages(event.dmId, [...existing, event.message])
        useMessageStore.getState().addDMMessage(event.dmId, event.message)
        break
      }

      case 'dm.edited': {
        const s = useStore.getState()
        const msgs = s.messages[event.dmId]
        if (msgs) {
          const updated = msgs.map((m) => m.id === event.message.id ? { ...m, ...event.message } : m)
          s.setMessages(event.dmId, updated)
        }
        break
      }

      case 'dm.deleted': {
        const s = useStore.getState()
        const msgs = s.messages[event.dmId]
        if (msgs) {
          s.setMessages(event.dmId, msgs.filter((m) => m.id !== event.messageId))
        }
        break
      }

      case 'thread.reply': {
        const s = useStore.getState()
        s.addReply(event.channelId, event.parentId, event.reply)
        useThreadStore.getState().appendReply(event.parentId, event.reply)
        break
      }

      case 'channel.created': {
        useChannelStore.getState().addChannel(event.channel as never)
        break
      }

      case 'channel.updated': {
        const ch = event.channel as { id: string }
        useChannelStore.getState().updateChannel(ch.id, event.channel as never)
        break
      }

      case 'channel.deleted': {
        useChannelStore.getState().removeChannel(event.channelId)
        break
      }

      case 'presence': {
        usePresenceStore.getState().setUserPresence(event.userId, event.status as 'online' | 'away' | 'offline')
        break
      }

      case 'notification': {
        useNotificationStore.getState().addNotification(event.notification as never)
        break
      }

      case 'typing':
        break
    }
  })
}

export function subscribeToRooms(channelIds: string[], dmIds: string[]) {
  const socket = getSocket()
  channelIds.forEach((id) => socket.subscribe(`channel:${id}`))
  dmIds.forEach((id) => socket.subscribe(`dm:${id}`))
}
