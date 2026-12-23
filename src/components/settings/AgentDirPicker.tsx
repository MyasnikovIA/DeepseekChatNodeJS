import { useEffect, useState } from 'react'
import { Button } from '../base/Button.js'
import { Modal } from '../base/Modal.js'
import { showToast } from '../base/toastState.js'
import {
  createAgentDir,
  deleteAgentDir,
  fetchAgentFsList,
  type AgentDirEntry,
  type AgentFsList,
} from '../../services/api/agent.js'
import { useSettings } from '../../services/settings.js'
import styles from './Settings.module.css'

/** Модальное окно навигации по ФС агента: выбор, создание и удаление каталогов. */
export const AgentDirPicker = ({
  initialPath,
  onSelect,
  onClose,
}: {
  initialPath: string
  onSelect: (path: string) => void
  onClose: () => void
}) => {
  const agentOrigin = useSettings((state) => state.agentOrigin)
  const agentApiKey = useSettings((state) => state.agentApiKey)
  const [list, setList] = useState<AgentFsList | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async (target: string) => {
    setLoading(true)
    setError(null)
    try {
      setList(await fetchAgentFsList(agentOrigin, agentApiKey, target))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load(initialPath)
    // Загружаем один раз при открытии окна.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const current = list?.path ?? initialPath
  const separator = current.includes('\\') ? '\\' : '/'

  const mkdir = async () => {
    const name = window.prompt('Имя нового каталога')
    if (!name?.trim()) {
      return
    }
    const base = (current || list?.roots[0] || '').replace(/[\\/]+$/, '')
    const target = `${base}${separator}${name.trim()}`
    try {
      await createAgentDir(agentOrigin, agentApiKey, target)
      await load(target)
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err))
    }
  }

  const remove = async (entry: AgentDirEntry) => {
    if (!window.confirm(`Удалить каталог «${entry.name}»?`)) {
      return
    }
    try {
      await deleteAgentDir(agentOrigin, agentApiKey, entry.path)
      await load(current)
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <Modal
      title="Выбор рабочего каталога"
      closable
      className={styles.dirPickerDialog}
      mainClassName={styles.dirPickerMain}
      onClose={onClose}
      footer={
        <>
          <Button variant="outlined" size="m" onClick={onClose}>
            Отмена
          </Button>
          <Button
            variant="primary"
            size="m"
            disabled={!current}
            onClick={() => {
              onSelect(current)
              onClose()
            }}
          >
            Выбрать этот каталог
          </Button>
        </>
      }
    >
      <div className={styles.dirPicker}>
        <div className={styles.dirPickerPath} title={current}>
          {current || '…'}
        </div>
        <div className={styles.dirPickerToolbar}>
          <Button variant="outlined" size="s" disabled={loading} onClick={() => void mkdir()}>
            Создать каталог
          </Button>
        </div>
        <div className={styles.dirPickerRoots}>
          {list?.roots.map((root) => (
            <button
              key={root}
              type="button"
              className={styles.dirPickerRoot}
              onClick={() => void load(root)}
            >
              {root}
            </button>
          ))}
        </div>
        {error ? <div className={styles.error}>{error}</div> : null}
        <div className={styles.dirPickerList}>
          {list?.parent ? (
            <div className={styles.dirPickerItem}>
              <button
                type="button"
                className={styles.dirPickerEnter}
                onClick={() => list.parent && void load(list.parent)}
              >
                ..
              </button>
            </div>
          ) : null}
          {loading ? <div className={styles.description}>Загрузка…</div> : null}
          {!loading && !error && list?.dirs.length === 0 ? (
            <div className={styles.description}>Каталогов нет</div>
          ) : null}
          {list?.dirs.map((entry) => (
            <div key={entry.path} className={styles.dirPickerItem}>
              <button
                type="button"
                className={styles.dirPickerEnter}
                onClick={() => void load(entry.path)}
              >
                📁 {entry.name}
              </button>
              <button
                type="button"
                className={styles.dirPickerDelete}
                title="Удалить каталог"
                onClick={() => void remove(entry)}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  )
}
