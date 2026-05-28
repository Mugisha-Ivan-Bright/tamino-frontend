import type { Workspace, Channel, DirectMessage, Message, View } from '../types'

export interface WorkspaceSlice {
  workspace: Workspace
  channels: Channel[]
  dms: DirectMessage[]
  activeView: View
  activeChannel: Channel | null
  activeDM: DirectMessage | null
  messages: Record<string, Message[]>
  setActiveView: (view: View) => void
  setActiveChannel: (channel: Channel | null) => void
  setActiveDM: (dm: DirectMessage | null) => void
  setMessages: (channelId: string, messages: Message[]) => void
  addMessage: (channelId: string, message: Message) => void
  markChannelRead: (channelId: string) => void
}
