import type { Message } from '../types'

export type SocketEvent =
  | { type: 'message.new'; channelId: string; message: Message }
  | { type: 'message.edited'; channelId: string; message: Message }
  | { type: 'message.deleted'; channelId: string; messageId: string }
  | { type: 'message.reaction'; channelId: string; messageId: string; reaction: { code: string; count: number; userId: string } }
  | { type: 'dm.new'; dmId: string; message: Message }
  | { type: 'dm.edited'; dmId: string; message: Message }
  | { type: 'dm.deleted'; dmId: string; messageId: string }
  | { type: 'thread.reply'; channelId: string; parentId: string; reply: Message }
  | { type: 'channel.created'; channel: unknown }
  | { type: 'channel.updated'; channel: unknown }
  | { type: 'channel.deleted'; channelId: string }
  | { type: 'presence'; userId: string; status: string }
  | { type: 'notification'; notification: unknown }
  | { type: 'typing'; channelId: string; userId: string; username: string }
  | { type: 'ping' }
  | { type: 'pong' }
  | { type: 'error'; message: string }

type Listener = (event: SocketEvent) => void

const RECONNECT_BASE_MS = 1000
const RECONNECT_MAX_MS = 30000
const PING_INTERVAL_MS = 25000

export class TaminoSocket {
  private ws: WebSocket | null = null
  private listeners = new Set<Listener>()
  private reconnectAttempt = 0
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private pingTimer: ReturnType<typeof setInterval> | null = null
  private subscribedRooms = new Set<string>()
  private token: string | null = null
  private _connected = false
  private _latency = 0
  private intentionalClose = false
  private consecutiveFailures = 0
  private readonly MAX_FAILURES = 5

  get connected() { return this._connected }
  get latency() { return this._latency }

  on(listener: Listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  connect(token: string) {
    this.token = token
    this.intentionalClose = false
    this.reconnectAttempt = 0
    this.doConnect()
  }

  private doConnect() {
    if (!this.token) return

    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsBase = import.meta.env.VITE_WS_URL ?? `${protocol}//${location.host}/ws`
    const url = `${wsBase}?token=${encodeURIComponent(this.token)}`

    this.ws = new WebSocket(url)

    this.ws.onopen = () => {
      this._connected = true
      this.reconnectAttempt = 0
      this.startPing()
      this.resubscribeRooms()
    }

    this.ws.onclose = () => {
      this._connected = false
      this.stopPing()
      if (this.intentionalClose) {
        this.consecutiveFailures = 0
        return
      }
      this.consecutiveFailures++
      if (this.consecutiveFailures >= this.MAX_FAILURES) {
        this.consecutiveFailures = 0
        return
      }
      this.scheduleReconnect()
    }

    this.ws.onerror = () => {
      this._connected = false
    }

    this.ws.onmessage = (msg) => {
      try {
        const raw = JSON.parse(msg.data)
        if (raw.type === 'pong') {
          this._latency = Date.now() - (this._lastPing ?? Date.now())
          return
        }
        const event = this.transformEvent(raw)
        if (event) this.broadcast(event)
      } catch {
        // ignore malformed messages
      }
    }
  }

  private _lastPing = 0

  private startPing() {
    this.stopPing()
    this.pingTimer = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this._lastPing = Date.now()
        this.ws.send(JSON.stringify({ type: 'ping' }))
      }
    }, PING_INTERVAL_MS)
  }

  private stopPing() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer)
      this.pingTimer = null
    }
  }

  private scheduleReconnect() {
    const delay = Math.min(RECONNECT_BASE_MS * 2 ** this.reconnectAttempt, RECONNECT_MAX_MS) + Math.random() * 1000
    this.reconnectAttempt++
    this.reconnectTimer = setTimeout(() => this.doConnect(), delay)
  }

  subscribe(room: string) {
    this.subscribedRooms.add(room)
    if (this._connected) {
      this.ws?.send(JSON.stringify({ type: 'subscribe', room }))
    }
  }

  unsubscribe(room: string) {
    this.subscribedRooms.delete(room)
    if (this._connected) {
      this.ws?.send(JSON.stringify({ type: 'unsubscribe', room }))
    }
  }

  private resubscribeRooms() {
    for (const room of this.subscribedRooms) {
      this.ws?.send(JSON.stringify({ type: 'subscribe', room }))
    }
  }

  send(data: Record<string, unknown>) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data))
    }
  }

  private transformEvent(raw: any): SocketEvent | null {
    const { type, payload, room } = raw
    if (!type) return null

    // Backend wraps data in `payload`; frontend expects flat events
    const p = payload ?? {}

    switch (type) {
      case 'message.new':
      case 'message.edited':
        return { type, channelId: p.channelId ?? this.idFromRoom(room), message: p }
      case 'message.deleted':
        return { type, channelId: p.channelId ?? this.idFromRoom(room), messageId: p.id ?? p.messageId }
      case 'message.reaction':
        return { type, channelId: p.channelId ?? this.idFromRoom(room), messageId: p.messageId, reaction: p.reaction ?? p }
      case 'dm.new':
      case 'dm.edited':
        return { type, dmId: p.dmId ?? this.idFromRoom(room), message: p }
      case 'dm.deleted':
        return { type, dmId: p.dmId ?? this.idFromRoom(room), messageId: p.id ?? p.messageId }
      case 'thread.reply':
        return { type, channelId: p.channelId ?? this.idFromRoom(room), parentId: p.parentId ?? p.threadId, reply: p }
      case 'channel.created':
      case 'channel.updated':
        return { type, channel: p }
      case 'channel.deleted':
        return { type, channelId: p.id ?? p.channelId ?? this.idFromRoom(room) }
      case 'presence':
      case 'presence.update':
        return { type: 'presence', userId: p.userId ?? raw.senderId, status: p.status }
      case 'notification':
      case 'notification.new':
        return { type: 'notification', notification: p }
      case 'typing':
      case 'typing.start':
        return { type: 'typing', channelId: p.channelId ?? this.idFromRoom(room), userId: p.userId ?? raw.senderId, username: p.username }
      case 'ping':
        return { type: 'ping' }
      case 'error':
        return { type: 'error', message: p.message ?? p.error ?? 'unknown error' }
      default:
        return null
    }
  }

  private idFromRoom(room?: string): string {
    if (!room) return ''
    const idx = room.indexOf(':')
    return idx >= 0 ? room.slice(idx + 1) : room
  }

  private broadcast(event: SocketEvent) {
    for (const listener of this.listeners) {
      listener(event)
    }
  }

  disconnect() {
    this.intentionalClose = true
    this.stopPing()
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.ws?.close()
    this.ws = null
    this._connected = false
    this.subscribedRooms.clear()
  }
}

let _instance: TaminoSocket | null = null

export function getSocket(): TaminoSocket {
  if (!_instance) _instance = new TaminoSocket()
  return _instance
}
