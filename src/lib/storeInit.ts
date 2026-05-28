import { useStore } from '../store'
import { useAuthStore } from '../store/authStore'
import { getSocket, type SocketEvent } from './socket'

let initialized = false

export function initApp() {
  if (initialized) return
  initialized = true

  useAuthStore.getState().boot()

  const socket = getSocket()
  const unsub = socket.on(handleSocketEvent)

  return () => {
    unsub()
    socket.disconnect()
    initialized = false
  }
}

function handleSocketEvent(event: SocketEvent) {
  const store = useStore.getState()

  switch (event.type) {
    case 'message.new': {
      const { channelId, message } = event
      const msgs = store.messages[channelId] ?? []
      const exists = msgs.some((m) => m.id === message.id)
      if (!exists) {
        useStore.setState((s) => ({
          messages: { ...s.messages, [channelId]: [...msgs, message] },
        }))
      }
      break
    }

    case 'message.edited': {
      const { channelId, message } = event
      useStore.setState((s) => ({
        messages: {
          ...s.messages,
          [channelId]: (s.messages[channelId] ?? []).map((m) =>
            m.id === message.id ? message : m,
          ),
        },
      }))
      break
    }

    case 'message.deleted': {
      const { channelId, messageId } = event
      useStore.setState((s) => ({
        messages: {
          ...s.messages,
          [channelId]: (s.messages[channelId] ?? []).filter((m) => m.id !== messageId),
        },
      }))
      break
    }

    case 'dm.new': {
      const { dmId, message } = event
      useStore.setState((s) => ({
        messages: { ...s.messages, [dmId]: [...(s.messages[dmId] ?? []), message] },
      }))
      break
    }

    case 'dm.edited': {
      const { dmId, message } = event
      useStore.setState((s) => ({
        messages: {
          ...s.messages,
          [dmId]: (s.messages[dmId] ?? []).map((m) => m.id === message.id ? message : m),
        },
      }))
      break
    }

    case 'dm.deleted': {
      const { dmId, messageId } = event
      useStore.setState((s) => ({
        messages: {
          ...s.messages,
          [dmId]: (s.messages[dmId] ?? []).filter((m) => m.id !== messageId),
        },
      }))
      break
    }

    case 'thread.reply': {
      const { channelId, parentId, reply } = event
      store.addReply(channelId, parentId, reply)
      break
    }

    case 'channel.created': {
      useStore.setState((s) => ({
        channels: [...s.channels, event.channel as never],
      }))
      break
    }

    case 'channel.updated': {
      const updated = event.channel as { id: string } & Record<string, unknown>
      useStore.setState((s) => ({
        channels: s.channels.map((ch) =>
          ch.id === updated.id ? { ...ch, ...updated } : ch,
        ),
      }))
      break
    }

    case 'channel.deleted': {
      const { channelId } = event
      useStore.setState((s) => ({
        channels: s.channels.filter((ch) => ch.id !== channelId),
      }))
      break
    }

    case 'presence': {
      const { userId, status } = event
      useStore.setState((s) => ({
        dms: s.dms.map((dm) =>
          dm.with === userId ? { ...dm, status: status as 'online' | 'away' | 'offline' } : dm,
        ),
      }))
      break
    }

    case 'notification': {
      useStore.setState((s) => ({
        notifications: [...s.notifications, event.notification as never],
      }))
      break
    }
  }
}
