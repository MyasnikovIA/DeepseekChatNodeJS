import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { IconCopyOutline16, IconPlayMediaOutline16 } from '../base/icons.js'
import { showToast } from '../base/toastState.js'
import { describeReadAloudError, toggleReadAloud } from '../../services/speech/readAloud.js'
import { copyText } from '../../utils/clipboard.js'
import { closeMessageContextMenu, useMessageContextMenu } from './messageContextMenuState.js'
import styles from './MessageContextMenu.module.css'

const VIEWPORT_PADDING = 8

/** 在回答区域右键唤起的上下文菜单：「Озвучить текст」与「Копировать」。 */
export const MessageContextMenu = () => {
  const { open, x, y, messageId, text } = useMessageContextMenu()
  const ref = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null)

  useEffect(() => {
    if (!open) {
      return
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) {
        closeMessageContextMenu()
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMessageContextMenu()
      }
    }
    const onScroll = () => closeMessageContextMenu()
    const onBlur = () => closeMessageContextMenu()
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onScroll)
    window.addEventListener('blur', onBlur)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('blur', onBlur)
    }
  }, [open])

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null)
      return
    }
    const el = ref.current
    if (!el) {
      return
    }
    const { width, height } = el.getBoundingClientRect()
    setPosition({
      left: Math.max(VIEWPORT_PADDING, Math.min(x, window.innerWidth - width - VIEWPORT_PADDING)),
      top: Math.max(VIEWPORT_PADDING, Math.min(y, window.innerHeight - height - VIEWPORT_PADDING)),
    })
  }, [open, x, y])

  if (!open) {
    return null
  }

  const speak = () => {
    closeMessageContextMenu()
    if (!text) {
      return
    }
    toggleReadAloud(messageId, text, (error) => showToast(describeReadAloudError(error)))
  }

  const copy = async () => {
    closeMessageContextMenu()
    if (!text) {
      return
    }
    if (await copyText(text)) {
      showToast({ key: 'copied' })
    } else {
      showToast({ key: 'copyFailed' })
    }
  }

  return createPortal(
    <div ref={ref} className={styles.menu} style={position ?? undefined} role="menu">
      <button type="button" role="menuitem" className={styles.item} disabled={!text} onClick={speak}>
        <span className={styles.icon}>
          <IconPlayMediaOutline16 />
        </span>
        Озвучить текст
      </button>
      <button type="button" role="menuitem" className={styles.item} disabled={!text} onClick={copy}>
        <span className={styles.icon}>
          <IconCopyOutline16 />
        </span>
        Копировать
      </button>
    </div>,
    document.body
  )
}
