import { create } from 'zustand'

export type MessageContextMenuData = {
  x: number
  y: number
  messageId: string
  text: string
}

type MessageContextMenuState = {
  open: boolean
} & MessageContextMenuData

export const useMessageContextMenu = create<MessageContextMenuState>(() => ({
  open: false,
  x: 0,
  y: 0,
  messageId: '',
  text: '',
}))

export const openMessageContextMenu = (data: MessageContextMenuData) => {
  useMessageContextMenu.setState({ open: true, ...data })
}

export const closeMessageContextMenu = () => {
  useMessageContextMenu.setState({ open: false })
}
