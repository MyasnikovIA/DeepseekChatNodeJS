import clsx from 'clsx'
import { useState } from 'react'
import {
  IconCheckOutline16,
  IconCopyOutline16,
  IconEditOutline16,
  IconLoadingOutline16,
} from '../base/icons.js'
import {
  setApiOrigin,
  setAgentApiKey,
  setAgentOrigin,
  setAgentPrompt,
  setAgentWorkDir,
  setAsrOrigin,
  setTtsOrigin,
  useSettings,
} from '../../services/settings.js'
import { fetchAgentPrompt } from '../../services/api/agent.js'
import { copyText } from '../../utils/clipboard.js'
import { useIsMobile } from '../../app/viewport.js'
import { IconButton } from '../base/IconButton.js'
import { Button } from '../base/Button.js'
import { Modal } from '../base/Modal.js'
import { showToast } from '../base/toastState.js'
import { useApiKeyForm } from './useApiKeyForm.js'
import { AgentDirPicker } from './AgentDirPicker.js'
import { useTranslate } from '../../i18n/index.js'
import styles from './Settings.module.css'

/** API Key 的编辑状态：输入框与移动端底部的「确定」按钮共用 */
export const useApiKeyEditor = () => {
  const apiKey = useSettings((state) => state.apiKey)
  const [editing, setEditing] = useState(false)
  const form = useApiKeyForm(() => setEditing(false))
  return { apiKey, editing, setEditing, form, showInput: !apiKey || editing }
}

type ApiKeyEditor = ReturnType<typeof useApiKeyEditor>

/** API Key：保存后只显示掩码，点编辑按钮才能重新输入 */
export const ApiKeyField = ({ editor }: { editor: ApiKeyEditor }) => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const { apiKey, editing, setEditing, form, showInput } = editor

  return (
    <div className={styles.cell}>
      <div className={styles.apiKey}>
        <div className={styles.label}>{t('apiKeyStart')}</div>
        {apiKey && !editing ? (
          <div className={styles.apiKeySaved}>
            <span className={styles.apiKeyMask}>{'*'.repeat(apiKey.length)}</span>
            <IconButton
              tone="primary"
              icon={<IconEditOutline16 />}
              tooltip={t('apiKeyEdit')}
              onClick={() => setEditing(true)}
            />
          </div>
        ) : (
          <div className={styles.apiKeyInput}>
            <input
              type="password"
              placeholder={t('apiKeyPlaceholder')}
              autoComplete="off"
              spellCheck={false}
              autoFocus={!isMobile || editing}
              value={form.value}
              onChange={(event) => form.setValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  void form.submit()
                }
              }}
              onBlur={() => {
                if (apiKey && !form.value.trim()) {
                  setEditing(false)
                }
              }}
            />
            {!isMobile && form.value.trim() ? (
              <>
                <span className={styles.divider} />
                <button
                  type="button"
                  className={styles.confirm}
                  disabled={form.verifying}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => void form.submit()}
                >
                  {form.verifying ? t('apiKeyVerifying') : t('confirm')}
                </button>
              </>
            ) : null}
          </div>
        )}
        {showInput && form.error ? <div className={styles.error}>{form.error}</div> : null}
      </div>
    </div>
  )
}

export const ApiKeyConfirm = ({ editor: { showInput, form } }: { editor: ApiKeyEditor }) => {
  const t = useTranslate()
  return showInput && form.value.trim() ? (
    <button
      type="button"
      className={styles.mobileConfirm}
      disabled={form.verifying}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => void form.submit()}
    >
      {form.verifying ? t('apiKeyVerifying') : t('confirm')}
    </button>
  ) : null
}

// ---------------------------------------------------------------------------
// API 地址（apiOrigin）
// ---------------------------------------------------------------------------

const useApiOriginForm = () => {
  const t = useTranslate()
  const saved = useSettings((state) => state.apiOrigin)
  const [value, setValue] = useState(saved)
  const [error, setError] = useState<string | null>(null)

  const submit = (onSaved?: () => void) => {
    const trimmed = value.trim()
    if (!trimmed) {
      setError(t('apiOriginInvalid'))
      return false
    }
    if (!setApiOrigin(trimmed)) {
      setError(t('apiOriginInvalid'))
      return false
    }
    setError(null)
    onSaved?.()
    return true
  }

  return { value, setValue, error, submit, saved }
}

export const useApiOriginEditor = () => {
  const [editing, setEditing] = useState(false)
  const form = useApiOriginForm()
  const saved = useSettings((state) => state.apiOrigin)
  return { form, saved, editing, setEditing, showInput: editing }
}

type ApiOriginEditor = ReturnType<typeof useApiOriginEditor>

export const ApiOriginField = ({ editor }: { editor: ApiOriginEditor }) => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const { form, saved, editing, setEditing, showInput } = editor

  const finish = () => {
    if (form.submit(() => setEditing(false))) {
      return
    }
  }

  return (
    <div className={styles.cell}>
      <div className={styles.apiKey}>
        <div className={styles.label}>{t('apiOriginLabel')}</div>
        {!editing ? (
          <div className={styles.apiKeySaved}>
            <span className={styles.apiOriginValue} title={saved}>
              {saved}
            </span>
            <IconButton
              tone="primary"
              icon={<IconEditOutline16 />}
              tooltip={t('apiOriginEdit')}
              onClick={() => {
                form.setValue(saved)
                setEditing(true)
              }}
            />
          </div>
        ) : (
          <div className={styles.apiKeyInput}>
            <input
              type="url"
              placeholder={t('apiOriginPlaceholder')}
              autoComplete="off"
              spellCheck={false}
              autoFocus={!isMobile}
              value={form.value}
              onChange={(event) => form.setValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  finish()
                } else if (event.key === 'Escape') {
                  setEditing(false)
                }
              }}
              onBlur={() => {
                if (form.value.trim() === saved) {
                  setEditing(false)
                }
              }}
            />
            {!isMobile && form.value.trim() ? (
              <>
                <span className={styles.divider} />
                <button
                  type="button"
                  className={styles.confirm}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={finish}
                >
                  {t('confirm')}
                </button>
              </>
            ) : null}
          </div>
        )}
        {showInput && form.error ? <div className={styles.error}>{form.error}</div> : null}
      </div>
    </div>
  )
}

export const ApiOriginConfirm = ({ editor }: { editor: ApiOriginEditor }) => {
  const t = useTranslate()
  const { form, editing, setEditing } = editor
  if (!editing || !form.value.trim()) {
    return null
  }
  return (
    <button
      type="button"
      className={styles.mobileConfirm}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        if (form.submit(() => setEditing(false))) {
          return
        }
      }}
    >
      {t('confirm')}
    </button>
  )
}

// ---------------------------------------------------------------------------
// TTS 语音服务地址（ttsOrigin）
// ---------------------------------------------------------------------------

const useTtsOriginForm = () => {
  const t = useTranslate()
  const saved = useSettings((state) => state.ttsOrigin)
  const [value, setValue] = useState(saved)
  const [error, setError] = useState<string | null>(null)

  const submit = (onSaved?: () => void) => {
    const trimmed = value.trim()
    if (!trimmed) {
      setError(t('ttsOriginInvalid'))
      return false
    }
    if (!setTtsOrigin(trimmed)) {
      setError(t('ttsOriginInvalid'))
      return false
    }
    setError(null)
    onSaved?.()
    return true
  }

  return { value, setValue, error, submit, saved }
}

export const useTtsOriginEditor = () => {
  const [editing, setEditing] = useState(false)
  const form = useTtsOriginForm()
  const saved = useSettings((state) => state.ttsOrigin)
  return { form, saved, editing, setEditing, showInput: editing }
}

type TtsOriginEditor = ReturnType<typeof useTtsOriginEditor>

export const TtsOriginField = ({ editor }: { editor: TtsOriginEditor }) => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const { form, saved, editing, setEditing, showInput } = editor

  const finish = () => {
    if (form.submit(() => setEditing(false))) {
      return
    }
  }

  return (
    <div className={styles.cell}>
      <div className={styles.apiKey}>
        <div className={styles.label}>{t('ttsOriginLabel')}</div>
        {!editing ? (
          <div className={styles.apiKeySaved}>
            <span className={styles.apiOriginValue} title={saved}>
              {saved}
            </span>
            <IconButton
              tone="primary"
              icon={<IconEditOutline16 />}
              tooltip={t('ttsOriginEdit')}
              onClick={() => {
                form.setValue(saved)
                setEditing(true)
              }}
            />
          </div>
        ) : (
          <div className={styles.apiKeyInput}>
            <input
              type="url"
              placeholder={t('ttsOriginPlaceholder')}
              autoComplete="off"
              spellCheck={false}
              autoFocus={!isMobile}
              value={form.value}
              onChange={(event) => form.setValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  finish()
                } else if (event.key === 'Escape') {
                  setEditing(false)
                }
              }}
              onBlur={() => {
                if (form.value.trim() === saved) {
                  setEditing(false)
                }
              }}
            />
            {!isMobile && form.value.trim() ? (
              <>
                <span className={styles.divider} />
                <button
                  type="button"
                  className={styles.confirm}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={finish}
                >
                  {t('confirm')}
                </button>
              </>
            ) : null}
          </div>
        )}
        {showInput && form.error ? <div className={styles.error}>{form.error}</div> : null}
      </div>
    </div>
  )
}

export const TtsOriginConfirm = ({ editor }: { editor: TtsOriginEditor }) => {
  const t = useTranslate()
  const { form, editing, setEditing } = editor
  if (!editing || !form.value.trim()) {
    return null
  }
  return (
    <button
      type="button"
      className={styles.mobileConfirm}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        if (form.submit(() => setEditing(false))) {
          return
        }
      }}
    >
      {t('confirm')}
    </button>
  )
}

// ---------------------------------------------------------------------------
// ASR 语音识别服务地址（asrOrigin）— используется "Voice input"
// ---------------------------------------------------------------------------

const useAsrOriginForm = () => {
  const t = useTranslate()
  const saved = useSettings((state) => state.asrOrigin)
  const [value, setValue] = useState(saved)
  const [error, setError] = useState<string | null>(null)

  const submit = (onSaved?: () => void) => {
    const trimmed = value.trim()
    if (!trimmed) {
      setError(t('asrOriginInvalid'))
      return false
    }
    if (!setAsrOrigin(trimmed)) {
      setError(t('asrOriginInvalid'))
      return false
    }
    setError(null)
    onSaved?.()
    return true
  }

  return { value, setValue, error, submit, saved }
}

export const useAsrOriginEditor = () => {
  const [editing, setEditing] = useState(false)
  const form = useAsrOriginForm()
  const saved = useSettings((state) => state.asrOrigin)
  return { form, saved, editing, setEditing, showInput: editing }
}

type AsrOriginEditor = ReturnType<typeof useAsrOriginEditor>

/** ASR 语音识别服务地址：默认隐藏，点编辑按钮显示输入框；已保存时用纯文本展示。 */
export const AsrOriginField = ({ editor }: { editor: AsrOriginEditor }) => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const { form, saved, editing, setEditing, showInput } = editor

  const finish = () => {
    if (form.submit(() => setEditing(false))) {
      return
    }
  }

  return (
    <div className={styles.cell}>
      <div className={styles.apiKey}>
        <div className={styles.label}>{t('asrOriginLabel')}</div>
        {!editing ? (
          <div className={styles.apiKeySaved}>
            <span className={styles.apiOriginValue} title={saved}>
              {saved}
            </span>
            <IconButton
              tone="primary"
              icon={<IconEditOutline16 />}
              tooltip={t('asrOriginEdit')}
              onClick={() => {
                form.setValue(saved)
                setEditing(true)
              }}
            />
          </div>
        ) : (
          <div className={styles.apiKeyInput}>
            <input
              type="url"
              placeholder={t('asrOriginPlaceholder')}
              autoComplete="off"
              spellCheck={false}
              autoFocus={!isMobile}
              value={form.value}
              onChange={(event) => form.setValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  finish()
                } else if (event.key === 'Escape') {
                  setEditing(false)
                }
              }}
              onBlur={() => {
                if (form.value.trim() === saved) {
                  setEditing(false)
                }
              }}
            />
            {!isMobile && form.value.trim() ? (
              <>
                <span className={styles.divider} />
                <button
                  type="button"
                  className={styles.confirm}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={finish}
                >
                  {t('confirm')}
                </button>
              </>
            ) : null}
          </div>
        )}
        {showInput && form.error ? <div className={styles.error}>{form.error}</div> : null}
      </div>
    </div>
  )
}

/** 移动端：编辑 ASR 地址时在选项下方显示整行「确定」。 */
export const AsrOriginConfirm = ({ editor }: { editor: AsrOriginEditor }) => {
  const t = useTranslate()
  const { form, editing, setEditing } = editor
  if (!editing || !form.value.trim()) {
    return null
  }
  return (
    <button
      type="button"
      className={styles.mobileConfirm}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        if (form.submit(() => setEditing(false))) {
          return
        }
      }}
    >
      {t('confirm')}
    </button>
  )
}

// ---------------------------------------------------------------------------
// Локальный агент (MCP/agent-loop) — адрес + «Проверить агента» + справка
// ---------------------------------------------------------------------------

const useAgentOriginForm = () => {
  const t = useTranslate()
  const saved = useSettings((state) => state.agentOrigin)
  const [value, setValue] = useState(saved)
  const [error, setError] = useState<string | null>(null)

  const submit = (onSaved?: () => void) => {
    const trimmed = value.trim()
    if (!trimmed) {
      setError('Некорректный адрес агента, укажите http(s) URL')
      return false
    }
    if (!setAgentOrigin(trimmed)) {
      setError('Некорректный адрес агента, укажите http(s) URL')
      return false
    }
    setError(null)
    onSaved?.()
    return true
  }

  return { value, setValue, error, submit, saved }
}

type AgentStatus = 'idle' | 'ok' | 'error'

export const useAgentOriginEditor = () => {
  const [editing, setEditing] = useState(false)
  const [checking, setChecking] = useState(false)
  const [status, setStatus] = useState<AgentStatus>('idle')
  const [checkError, setCheckError] = useState<string | null>(null)
  const form = useAgentOriginForm()
  const saved = useSettings((state) => state.agentOrigin)
  const prompt = useSettings((state) => state.agentPrompt)
  const apiKey = useSettings((state) => state.agentApiKey)
  const workDir = useSettings((state) => state.agentWorkDir)

  const check = async () => {
    // Берём актуальные значения из стора: агент мог быть только что сохранён.
    const origin = useSettings.getState().agentOrigin.trim()
    const apiKey = useSettings.getState().agentApiKey
    if (!origin) {
      setStatus('error')
      setCheckError('агент не настроен')
      return
    }
    setChecking(true)
    setStatus('idle')
    setCheckError(null)
    try {
      const p = await fetchAgentPrompt(origin, apiKey)
      setAgentPrompt(p)
      setStatus('ok')
    } catch (error) {
      setStatus('error')
      setCheckError(error instanceof Error ? error.message : String(error))
    } finally {
      setChecking(false)
    }
  }

  return {
    form,
    saved,
    editing,
    setEditing,
    showInput: editing,
    checking,
    status,
    check,
    checkError,
    prompt,
    apiKey,
    workDir,
  }
}

type AgentOriginEditor = ReturnType<typeof useAgentOriginEditor>

/** Адрес локального агента + кнопки «Проверить агента» и «Справка». */
export const AgentOriginField = ({ editor }: { editor: AgentOriginEditor }) => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const {
    form,
    saved,
    editing,
    setEditing,
    showInput,
    checking,
    status,
    check,
    checkError,
    prompt,
    apiKey,
    workDir,
  } = editor
  const [helpOpen, setHelpOpen] = useState(false)
  const [dirPickerOpen, setDirPickerOpen] = useState(false)

  const finish = () => {
    if (form.submit(() => setEditing(false))) {
      // После сохранения сразу проверяем агента, чтобы промпт точно подтянулся.
      void check()
    }
  }

  const statusText =
    status === 'ok'
      ? 'Агент подключён — промпт добавлен к системному'
      : status === 'error'
        ? 'Агент недоступен. Проверьте адрес и что агент запущен'
        : null

  return (
    <div className={styles.cell}>
      <div className={styles.apiKey}>
        <div className={styles.label}>Адрес локального агента</div>
        {!editing ? (
          <div className={styles.apiKeySaved}>
            <span className={styles.apiOriginValue} title={saved}>
              {saved || 'Не настроен'}
            </span>
            <IconButton
              tone="primary"
              icon={<IconEditOutline16 />}
              tooltip="Изменить адрес агента"
              onClick={() => {
                form.setValue(saved)
                setEditing(true)
              }}
            />
          </div>
        ) : (
          <div className={styles.apiKeyInput}>
            <input
              type="url"
              placeholder="Например http://localhost:8086"
              autoComplete="off"
              spellCheck={false}
              autoFocus={!isMobile}
              value={form.value}
              onChange={(event) => form.setValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  finish()
                } else if (event.key === 'Escape') {
                  setEditing(false)
                }
              }}
              onBlur={() => {
                if (form.value.trim() === saved) {
                  setEditing(false)
                }
              }}
            />
            {!isMobile && form.value.trim() ? (
              <>
                <span className={styles.divider} />
                <button
                  type="button"
                  className={styles.confirm}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={finish}
                >
                  {t('confirm')}
                </button>
              </>
            ) : null}
          </div>
        )}
        {showInput && form.error ? <div className={styles.error}>{form.error}</div> : null}

        <div className={styles.agentApiKeyRow}>
          <span className={styles.label}>
            API-ключ агента (необязательно)
          </span>
          <input
            type="password"
            className={styles.agentApiKeyInput}
            placeholder="Ключ, если агент его требует"
            autoComplete="off"
            spellCheck={false}
            value={apiKey}
            onChange={(event) => setAgentApiKey(event.target.value)}
          />
        </div>

        <div className={styles.agentApiKeyRow}>
          <span className={styles.label}>Рабочий каталог агента</span>
          <div className={styles.agentWorkDirRow}>
            <input
              type="text"
              className={styles.agentApiKeyInput}
              placeholder="Например C:\\agent_demo"
              autoComplete="off"
              spellCheck={false}
              value={workDir}
              onChange={(event) => setAgentWorkDir(event.target.value)}
            />
            <button
              type="button"
              className={styles.agentWorkDirPick}
              title="Выбрать каталог"
              onClick={() => setDirPickerOpen(true)}
            >
              …
            </button>
          </div>
          <span className={styles.description}>
            В этом каталоге по умолчанию выполняются команды и создаются файлы.
          </span>
        </div>

        <div className={styles.agentRow}>
          <Button
            variant="outlined"
            size="m"
            className={styles.cellButton}
            disabled={checking}
            onClick={() => void check()}
          >
            {checking ? <IconLoadingOutline16 /> : null}
            {checking
              ? 'Проверка…'
              : 'Проверить агента'}
          </Button>
          <Button variant="outlined" size="m" className={styles.cellButton} onClick={() => setHelpOpen(true)}>
            Справка
          </Button>
          {statusText ? (
            <span className={status === 'ok' ? styles.agentStatusOk : styles.error}>
              {statusText}
              {status === 'error' && checkError ? ` (${checkError})` : ''}
            </span>
          ) : null}
        </div>

        {prompt ? <pre className={styles.agentPrompt}>{prompt}</pre> : null}
      </div>
      {helpOpen ? <AgentHelp onClose={() => setHelpOpen(false)} /> : null}
      {dirPickerOpen ? (
        <AgentDirPicker
          initialPath={workDir}
          onSelect={setAgentWorkDir}
          onClose={() => setDirPickerOpen(false)}
        />
      ) : null}
    </div>
  )
}

/** 移动端：编辑地址时显示整行「确定」。 */
export const AgentOriginConfirm = ({ editor }: { editor: AgentOriginEditor }) => {
  const t = useTranslate()
  const { form, editing, setEditing } = editor
  if (!editing || !form.value.trim()) {
    return null
  }
  return (
    <button
      type="button"
      className={styles.mobileConfirm}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        form.submit(() => setEditing(false))
      }}
    >
      {t('confirm')}
    </button>
  )
}

const AGENT_HELP_JAVA = String.raw`// Простейший локальный агент (MCP/agent-loop) на Java 17+.
// Без внешних зависимостей: используется встроенный com.sun.net.httpserver.
// Запуск: java AgentServer.java
//
// Для работы с БД добавьте в <dependencies> файла pom.xml нужные JDBC-драйверы:
//   <dependency> <groupId>com.oracle.database.jdbc</groupId> <artifactId>ojdbc11</artifactId> <version>23.4.0.24.05</version> </dependency>
//   <dependency> <groupId>org.postgresql</groupId> <artifactId>postgresql</artifactId> <version>42.7.3</version> </dependency>
//   <dependency> <groupId>com.mysql</groupId> <artifactId>mysql-connector-j</artifactId> <version>8.4.0</version> </dependency>
//   <dependency> <groupId>org.xerial</groupId> <artifactId>sqlite-jdbc</artifactId> <version>3.46.0.0</version> </dependency>

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Set;

public class AgentServer {
    static final int PORT = 8089;
    // Публичный адрес агента — его увидит LLM в промпте. Для доступа из интернета
    // укажите внешний адрес, например "http://192.168.1.10:8089" или https-домен.
    static final String PUBLIC_URL = "http://localhost:" + PORT;
    // Каталог по умолчанию, в котором выполняются команды и создаются файлы.
    // Клиент может переопределить его полем "cwd" в теле запроса.
    static final String WORK_DIR = System.getProperty("os.name").toLowerCase().contains("win")
        ? "C:\\agent_demo"
        : System.getProperty("user.home") + "/agent_demo";

    // === Настройки доступа (CORS) ===
    // Список адресов (Origin), с которых разрешены запросы.
    static final List<String> ALLOWED_ORIGINS = List.of(
        "http://localhost:8090",
        "http://127.0.0.1:8090"
    );
    // true — разрешить запросы с любых адресов (в том числе из интернета).
    // false — только с адресов из ALLOWED_ORIGINS.
    static final boolean ALLOW_ALL = false;

    // === API-ключи ===
    // Пустое множество — авторизация не требуется.
    // Можно указать несколько ключей; клиент передаёт один из них.
    static final Set<String> API_KEYS = Set.of();

    // === Базы данных ===
    // alias -> { jdbcUrl, user, password }
    static final java.util.Map<String, String[]> DATABASES = new java.util.LinkedHashMap<>();
    static {
        DATABASES.put("med2des", new String[]{"jdbc:oracle:thin:@//192.168.1.10:1521/ORCL", "user", "pass"});
        DATABASES.put("pg", new String[]{"jdbc:postgresql://192.168.1.10:5432/mydb", "user", "pass"});
    }
    // Алиас БД по умолчанию; если пусто — первая из списка.
    static final String DEFAULT_DB = "med2des";

    public static void main(String[] args) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);
        server.createContext("/tools", AgentServer::tools); // GET — промпт-список команд
        server.createContext("/cmd", AgentServer::cmd);     // POST — выполнить команду
        server.createContext("/file", AgentServer::file);   // POST — создать файл
        server.createContext("/fs/list", AgentServer::fsList);   // GET — список подкаталогов
        server.createContext("/fs/mkdir", AgentServer::fsMkdir); // POST — создать каталог
        server.createContext("/fs/rmdir", AgentServer::fsRmdir); // POST — удалить каталог
        server.createContext("/sql", AgentServer::sql);          // POST — выполнить SQL
        server.setExecutor(null);
        server.start();
        System.out.println("Agent: http://localhost:" + PORT);
    }

    static void addCors(HttpExchange ex) {
        String origin = ex.getRequestHeaders().getFirst("Origin");
        String allow = null;
        if (ALLOW_ALL) {
            allow = origin != null ? origin : "*";
        } else if (origin != null && ALLOWED_ORIGINS.contains(origin)) {
            allow = origin;
        }
        if (allow != null) {
            ex.getResponseHeaders().set("Access-Control-Allow-Origin", allow);
            ex.getResponseHeaders().set("Vary", "Origin");
        }
        ex.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        ex.getResponseHeaders().set(
            "Access-Control-Allow-Headers", "Content-Type, Authorization, X-Api-Key");
    }

    static boolean handlePreflight(HttpExchange ex) throws IOException {
        if (!"OPTIONS".equalsIgnoreCase(ex.getRequestMethod())) {
            return false;
        }
        addCors(ex);
        ex.sendResponseHeaders(204, -1);
        ex.close();
        return true;
    }

    static boolean authorized(HttpExchange ex) {
        if (API_KEYS.isEmpty()) {
            return true;
        }
        String auth = ex.getRequestHeaders().getFirst("Authorization");
        String key = auth != null && auth.startsWith("Bearer ")
            ? auth.substring(7)
            : ex.getRequestHeaders().getFirst("X-Api-Key");
        return key != null && API_KEYS.contains(key);
    }

    static void send(HttpExchange ex, int code, String body) throws IOException {
        addCors(ex);
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        ex.sendResponseHeaders(code, bytes.length == 0 ? -1 : bytes.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(bytes);
        }
    }

    // GET /tools -> {"prompt":"..."} (клиент добавит это к системному промпту)
    static void tools(HttpExchange ex) throws IOException {
        if (handlePreflight(ex)) return;
        if (!authorized(ex)) { send(ex, 401, "{\"error\":\"unauthorized\"}"); return; }
        String prompt = "Ты можешь выполнять действия на этой машине через локальный агент.\n"
            + "Базовый URL агента: " + PUBLIC_URL + "\n"
            + "Рабочий каталог по умолчанию: " + WORK_DIR + "\n"
            + "Инструменты (HTTP POST, Content-Type: application/json):\n"
            + "1) " + PUBLIC_URL + "/cmd — выполнить команду. Тело: {\"cmd\":\"<команда>\",\"wait\":true|false}\n"
            + "   wait=false — запустить и не ждать ответа; wait=true — дождаться и вернуть stdout.\n"
            + "2) " + PUBLIC_URL + "/file — создать каталог и файл. Тело: {\"path\":\"<путь>\",\"content\":\"<содержимое>\"}\n"
            + "3) " + PUBLIC_URL + "/sql — выполнить SQL. Тело: {\"alias\":\"<алиас>\",\"sql\":\"<SQL>\"}\n"
            + "   Доступные БД: " + dbList() + ". По умолчанию: " + defaultDb() + "\n"
            + "   Результат (таблица) придёт следующим сообщением — используй его в дальнейших рассуждениях.\n"
            + "Чтобы выполнить действие, верни блок:\n"
            + "<agent>{\"tool\":\"cmd\",\"args\":{\"cmd\":\"dir\",\"wait\":true}}</agent>\n"
            + "Можно вернуть несколько блоков подряд — они выполнятся по порядку.\n"
            + "В поле wait укажи, нужно ли ждать ответа: wait=false — запусти и не жди;\n"
            + "wait=true — дождись. Для wait=true результаты придут следующим сообщением, "
            + "продолжай с их учётом.";
        send(ex, 200, "{\"prompt\":" + json(prompt) + "}");
    }

    // POST /cmd {"cmd":"...","wait":false}
    static void cmd(HttpExchange ex) throws IOException {
        if (handlePreflight(ex)) return;
        if (!authorized(ex)) { send(ex, 401, "{\"error\":\"unauthorized\"}"); return; }
        String body = readBody(ex);
        String command = str(body, "cmd");
        boolean wait = boolFlag(body, "wait");
        String cwd = str(body, "cwd");
        if (cwd.isEmpty()) cwd = WORK_DIR;
        try {
            Files.createDirectories(Path.of(cwd));
            boolean windows = System.getProperty("os.name").toLowerCase().contains("win");
            ProcessBuilder pb = windows
                ? new ProcessBuilder("cmd.exe", "/c", "chcp 65001>nul & " + command)
                : new ProcessBuilder("sh", "-c", command);
            pb.directory(new File(cwd));
            pb.redirectErrorStream(true);
            Process p = pb.start();
            if (!wait) {
                new Thread(() -> { try { p.getInputStream().readAllBytes(); } catch (IOException ignored) {} }).start();
                send(ex, 200, "{\"ok\":true,\"waited\":false}");
                return;
            }
            String out = new String(p.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
            int exit = p.waitFor();
            send(ex, 200, "{\"ok\":true,\"exit\":" + exit + ",\"output\":" + json(out) + "}");
        } catch (Exception e) {
            send(ex, 500, "{\"ok\":false,\"error\":" + json(String.valueOf(e.getMessage())) + "}");
        }
    }

    // POST /file {"path":"...","content":"...","ext":"..."}
    static void file(HttpExchange ex) throws IOException {
        if (handlePreflight(ex)) return;
        if (!authorized(ex)) { send(ex, 401, "{\"error\":\"unauthorized\"}"); return; }
        String body = readBody(ex);
        String path = str(body, "path");
        String content = str(body, "content");
        String cwd = str(body, "cwd");
        if (cwd.isEmpty()) cwd = WORK_DIR;
        try {
            Path file = Path.of(path);
            if (!file.isAbsolute()) {
                file = Path.of(cwd).resolve(file);
            }
            file = file.toAbsolutePath();
            if (file.getParent() != null) {
                Files.createDirectories(file.getParent());
            }
            Files.writeString(file, content, StandardCharsets.UTF_8);
            send(ex, 200, "{\"ok\":true,\"path\":" + json(file.toString()) + "}");
        } catch (Exception e) {
            send(ex, 500, "{\"ok\":false,\"error\":" + json(String.valueOf(e.getMessage())) + "}");
        }
    }

    // GET /fs/list?path=... — список подкаталогов и корней дисков.
    static void fsList(HttpExchange ex) throws IOException {
        if (handlePreflight(ex)) return;
        if (!authorized(ex)) { send(ex, 401, "{\"error\":\"unauthorized\"}"); return; }
        String path = queryParam(ex.getRequestURI().getRawQuery(), "path");
        if (path == null || path.isEmpty()) path = WORK_DIR;
        File dir = new File(path);
        if (!dir.exists() || !dir.isDirectory()) dir = new File(System.getProperty("user.home"));
        java.util.List<String> items = new java.util.ArrayList<>();
        File[] children = dir.listFiles();
        if (children != null) {
            java.util.Arrays.sort(children,
                java.util.Comparator.comparing(File::getName, String.CASE_INSENSITIVE_ORDER));
            for (File c : children) {
                if (c.isDirectory()) {
                    items.add("{\"name\":" + json(c.getName())
                        + ",\"path\":" + json(c.getAbsolutePath()) + "}");
                }
            }
        }
        String parent = dir.getParentFile() != null
            ? json(dir.getParentFile().getAbsolutePath())
            : "null";
        StringBuilder roots = new StringBuilder("[");
        File[] rs = File.listRoots();
        if (rs != null) {
            for (int i = 0; i < rs.length; i++) {
                if (i > 0) roots.append(',');
                roots.append(json(rs[i].getAbsolutePath()));
            }
        }
        roots.append(']');
        send(ex, 200, "{\"ok\":true,\"path\":" + json(dir.getAbsolutePath())
            + ",\"parent\":" + parent
            + ",\"roots\":" + roots
            + ",\"dirs\":[" + String.join(",", items) + "]}");
    }

    static String queryParam(String query, String name) {
        if (query == null) return null;
        for (String pair : query.split("&")) {
            int i = pair.indexOf('=');
            if (i > 0 && pair.substring(0, i).equals(name)) {
                return java.net.URLDecoder.decode(pair.substring(i + 1), StandardCharsets.UTF_8);
            }
        }
        return null;
    }

    // POST /fs/mkdir {"path":"..."} — создать каталог.
    static void fsMkdir(HttpExchange ex) throws IOException {
        if (handlePreflight(ex)) return;
        if (!authorized(ex)) { send(ex, 401, "{\"error\":\"unauthorized\"}"); return; }
        String path = str(readBody(ex), "path");
        try {
            Path p = Path.of(path).toAbsolutePath();
            Files.createDirectories(p);
            send(ex, 200, "{\"ok\":true,\"path\":" + json(p.toString()) + "}");
        } catch (Exception e) {
            send(ex, 500, "{\"ok\":false,\"error\":" + json(String.valueOf(e.getMessage())) + "}");
        }
    }

    // POST /fs/rmdir {"path":"..."} — удалить каталог рекурсивно.
    static void fsRmdir(HttpExchange ex) throws IOException {
        if (handlePreflight(ex)) return;
        if (!authorized(ex)) { send(ex, 401, "{\"error\":\"unauthorized\"}"); return; }
        String path = str(readBody(ex), "path");
        try {
            Path p = Path.of(path);
            if (Files.isDirectory(p)) {
                try (java.util.stream.Stream<Path> walk = Files.walk(p)) {
                    walk.sorted(java.util.Comparator.reverseOrder()).forEach(f -> {
                        try { Files.delete(f); } catch (IOException ignored) {}
                    });
                }
            }
            send(ex, 200, "{\"ok\":true}");
        } catch (Exception e) {
            send(ex, 500, "{\"ok\":false,\"error\":" + json(String.valueOf(e.getMessage())) + "}");
        }
    }

    // POST /sql {"alias":"...","sql":"..."} — выполнить SQL-запрос к БД.
    static void sql(HttpExchange ex) throws IOException {
        if (handlePreflight(ex)) return;
        if (!authorized(ex)) { send(ex, 401, "{\"error\":\"unauthorized\"}"); return; }
        String body = readBody(ex);
        String query = str(body, "sql");
        String alias = str(body, "alias");
        if (alias.isEmpty()) alias = defaultDb();
        String[] cfg = DATABASES.get(alias);
        if (cfg == null) {
            send(ex, 400, "{\"ok\":false,\"error\":" + json("неизвестная БД: " + alias) + "}");
            return;
        }
        try (java.sql.Connection conn = java.sql.DriverManager.getConnection(cfg[0], cfg[1], cfg[2]);
             java.sql.Statement st = conn.createStatement()) {
            if (!st.execute(query)) {
                send(ex, 200, "{\"ok\":true,\"alias\":" + json(alias)
                    + ",\"output\":" + json("OK") + "}");
                return;
            }
            try (java.sql.ResultSet rs = st.getResultSet()) {
                java.sql.ResultSetMetaData md = rs.getMetaData();
                int cols = md.getColumnCount();
                StringBuilder out = new StringBuilder();
                out.append("| ");
                for (int i = 1; i <= cols; i++) {
                    if (i > 1) out.append(" | ");
                    out.append(mdCell(md.getColumnLabel(i)));
                }
                out.append(" |\n|");
                for (int i = 1; i <= cols; i++) out.append(" --- |");
                out.append('\n');
                int rows = 0;
                while (rs.next() && rows < 200) {
                    out.append("| ");
                    for (int i = 1; i <= cols; i++) {
                        if (i > 1) out.append(" | ");
                        out.append(mdCell(rs.getString(i)));
                    }
                    out.append(" |\n");
                    rows++;
                }
                send(ex, 200, "{\"ok\":true,\"alias\":" + json(alias)
                    + ",\"output\":" + json(out.toString()) + "}");
            }
        } catch (Exception e) {
            send(ex, 500, "{\"ok\":false,\"error\":" + json(String.valueOf(e.getMessage())) + "}");
        }
    }

    static String defaultDb() {
        if (!DEFAULT_DB.isEmpty() && DATABASES.containsKey(DEFAULT_DB)) return DEFAULT_DB;
        return DATABASES.isEmpty() ? "" : DATABASES.keySet().iterator().next();
    }

    static String dbList() {
        StringBuilder sb = new StringBuilder();
        for (String a : DATABASES.keySet()) {
            if (sb.length() > 0) sb.append(", ");
            sb.append(a);
            if (a.equals(defaultDb())) sb.append(" (по умолчанию)");
        }
        return sb.toString();
    }

    static String mdCell(String v) {
        return v == null ? "" : v.replace("\\", "\\\\").replace("|", "\\|")
            .replace("\r", " ").replace("\n", " ");
    }

    static String readBody(HttpExchange ex) throws IOException {
        return new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
    }

    // Простое извлечение строкового поля из JSON-тела без библиотек.
    static String str(String json, String key) {
        int i = json.indexOf("\"" + key + "\"");
        if (i < 0) return "";
        i = json.indexOf(':', i);
        int start = json.indexOf('"', i + 1);
        if (start < 0) return "";
        StringBuilder sb = new StringBuilder();
        for (i = start + 1; i < json.length(); i++) {
            char c = json.charAt(i);
            if (c == '\\' && i + 1 < json.length()) {
                char n = json.charAt(++i);
                sb.append(n == 'n' ? '\n' : n == 't' ? '\t' : n == 'r' ? '\r' : n);
            } else if (c == '"') {
                break;
            } else {
                sb.append(c);
            }
        }
        return sb.toString();
    }

    static boolean boolFlag(String json, String key) {
        int i = json.indexOf("\"" + key + "\"");
        if (i < 0) return false;
        int t = json.indexOf("true", i);
        int f = json.indexOf("false", i);
        return t > 0 && (f < 0 || t < f);
    }

    static String json(String s) {
        return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"")
            .replace("\n", "\\n").replace("\r", "\\r") + "\"";
    }
}`

const AGENT_HELP_PYTHON = String.raw`# Простейший локальный агент (MCP/agent-loop) на Python 3.8+.
# Без внешних зависимостей (только стандартная библиотека).
# Запуск: python agent.py
#
# Для работы с БД установите драйверы (pip):
#   pip install oracledb psycopg2-binary pymysql
#   sqlite3 входит в стандартную библиотеку Python

import json
import os
import subprocess
from http.server import BaseHTTPRequestHandler, HTTPServer

PORT = 8089
# Публичный адрес агента — его увидит LLM в промпте. Для доступа из интернета
# укажите внешний адрес, например "http://192.168.1.10:8089" или https-домен.
PUBLIC_URL = "http://localhost:" + str(PORT)
# Каталог по умолчанию, в котором выполняются команды и создаются файлы.
# Клиент может переопределить его полем "cwd" в теле запроса.
WORK_DIR = (
    os.path.join(os.path.expanduser("~"), "agent_demo")
    if os.name != "nt"
    else r"C:\agent_demo"
)

# === Настройки доступа (CORS) ===
# Список адресов (Origin), с которых разрешены запросы.
ALLOWED_ORIGINS = [
    "http://localhost:8090",
    "http://127.0.0.1:8090",
]
# True — разрешить запросы с любых адресов (в том числе из интернета).
# False — только с адресов из ALLOWED_ORIGINS.
ALLOW_ALL = False

# === API-ключи ===
# Пустой список — авторизация не требуется.
# Можно указать несколько ключей; клиент передаёт один из них.
API_KEYS = []

# === Базы данных ===
# alias -> параметры подключения
DATABASES = {
    "med2des": {"kind": "oracle", "dsn": "192.168.1.10:1521/ORCL", "user": "user", "password": "pass"},
    "pg": {"kind": "postgresql", "host": "192.168.1.10", "port": 5432, "db": "mydb", "user": "user", "password": "pass"},
    "lite": {"kind": "sqlite", "path": os.path.join(WORK_DIR, "agent.db")},
}
# Алиас БД по умолчанию; если не указан — первая из списка.
DEFAULT_DB = "med2des"


def default_db():
    if DEFAULT_DB in DATABASES:
        return DEFAULT_DB
    return next(iter(DATABASES)) if DATABASES else ""


def db_prompt_text():
    names = []
    for name in DATABASES:
        names.append(name + (" (по умолчанию)" if name == default_db() else ""))
    return ", ".join(names)


def md_cell(v):
    return "" if v is None else str(v).replace("\\", "\\\\").replace("|", "\\|").replace("\r", " ").replace("\n", " ")


def sql_query(alias, query):
    cfg = DATABASES[alias]
    kind = cfg["kind"]
    if kind == "oracle":
        import oracledb
        conn = oracledb.connect(user=cfg["user"], password=cfg["password"], dsn=cfg["dsn"])
    elif kind == "postgresql":
        import psycopg2
        conn = psycopg2.connect(host=cfg["host"], port=cfg["port"], dbname=cfg["db"],
                                user=cfg["user"], password=cfg["password"])
    elif kind == "mysql":
        import pymysql
        conn = pymysql.connect(host=cfg["host"], port=cfg["port"], database=cfg["db"],
                               user=cfg["user"], password=cfg["password"])
    elif kind == "sqlite":
        import sqlite3
        conn = sqlite3.connect(cfg["path"])
    else:
        raise ValueError("неизвестный тип БД: " + kind)
    cur = conn.cursor()
    try:
        cur.execute(query)
        if cur.description:
            cols = [d[0] for d in cur.description]
            rows = cur.fetchmany(200)
            lines = ["| " + " | ".join(md_cell(c) for c in cols) + " |",
                     "| " + " | ".join("---" for _ in cols) + " |"]
            for row in rows:
                lines.append("| " + " | ".join(md_cell(v) for v in row) + " |")
            return "\n".join(lines)
        conn.commit()
        return "OK"
    finally:
        cur.close()
        conn.close()


def allowed_origin(origin):
    if ALLOW_ALL:
        return origin or "*"
    return origin if origin in ALLOWED_ORIGINS else None


class Handler(BaseHTTPRequestHandler):
    def _cors(self):
        allow = allowed_origin(self.headers.get("Origin"))
        if allow:
            self.send_header("Access-Control-Allow-Origin", allow)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header(
            "Access-Control-Allow-Headers",
            "Content-Type, Authorization, X-Api-Key",
        )

    def _authorized(self):
        if not API_KEYS:
            return True
        auth = self.headers.get("Authorization", "")
        key = auth[7:] if auth.startswith("Bearer ") else self.headers.get("X-Api-Key", "")
        return key in API_KEYS

    def _send(self, code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self._cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _preflight(self):
        if self.command != "OPTIONS":
            return False
        self.send_response(204)
        self._cors()
        self.send_header("Content-Length", "0")
        self.end_headers()
        return True

    def do_OPTIONS(self):
        self._preflight()

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0") or 0)
        raw = self.rfile.read(length) if length else b"{}"
        try:
            return json.loads(raw.decode("utf-8") or "{}")
        except Exception:
            return {}

    def do_GET(self):
        if self.path.startswith("/fs/list"):
            if not self._authorized():
                self._send(401, {"error": "unauthorized"})
                return
            self._fs_list()
            return
        if self.path != "/tools":
            self._send(404, {"error": "not found"})
            return
        if not self._authorized():
            self._send(401, {"error": "unauthorized"})
            return
        prompt = (
            "Ты можешь выполнять действия на этой машине через локальный агент.\n"
            "Базовый URL агента: " + PUBLIC_URL + "\n"
            "Рабочий каталог по умолчанию: " + WORK_DIR + "\n"
            "Инструменты (HTTP POST, Content-Type: application/json):\n"
            "1) " + PUBLIC_URL + "/cmd — выполнить команду. Тело: {\"cmd\":\"<команда>\",\"wait\":true|false}\n"
            "   wait=false — запустить и не ждать ответа; wait=true — дождаться и вернуть stdout.\n"
            "2) " + PUBLIC_URL + "/file — создать каталог и файл. Тело: {\"path\":\"<путь>\",\"content\":\"<содержимое>\"}\n"
            "3) " + PUBLIC_URL + "/sql — выполнить SQL. Тело: {\"alias\":\"<алиас>\",\"sql\":\"<SQL>\"}\n"
            "   Доступные БД: " + db_prompt_text() + ". По умолчанию: " + default_db() + "\n"
            "   Результат (таблица) придёт следующим сообщением — используй его в дальнейших рассуждениях.\n"
            "Чтобы выполнить действие, верни блок:\n"
            "<agent>{\"tool\":\"cmd\",\"args\":{\"cmd\":\"dir\",\"wait\":true}}</agent>\n"
            "Можно вернуть несколько блоков подряд — они выполнятся по порядку.\n"
            "В поле wait укажи, нужно ли ждать ответа: wait=false — запусти и не жди;\n"
            "wait=true — дождись. Для wait=true результаты придут следующим сообщением, "
            "продолжай с их учётом."
        )
        self._send(200, {"prompt": prompt})

    def do_POST(self):
        if self._preflight():
            return
        if not self._authorized():
            self._send(401, {"error": "unauthorized"})
            return
        data = self._read_json()
        if self.path == "/cmd":
            self._cmd(data)
        elif self.path == "/file":
            self._file(data)
        elif self.path == "/fs/mkdir":
            self._fs_mkdir(data)
        elif self.path == "/fs/rmdir":
            self._fs_rmdir(data)
        elif self.path == "/sql":
            self._sql(data)
        else:
            self._send(404, {"error": "not found"})

    def _cmd(self, data):
        command = str(data.get("cmd", ""))
        wait = bool(data.get("wait", False))
        cwd = str(data.get("cwd") or "") or WORK_DIR
        shell = (
            ["cmd.exe", "/c", "chcp 65001>nul & " + command]
            if os.name == "nt"
            else ["sh", "-c", command]
        )
        try:
            os.makedirs(cwd, exist_ok=True)
            if wait:
                p = subprocess.run(
                    shell,
                    capture_output=True,
                    text=True,
                    encoding="utf-8",
                    errors="replace",
                    cwd=cwd,
                )
                self._send(200, {"ok": True, "exit": p.returncode, "output": p.stdout + p.stderr})
            else:
                subprocess.Popen(shell, cwd=cwd)
                self._send(200, {"ok": True, "waited": False})
        except Exception as e:
            self._send(500, {"ok": False, "error": str(e)})

    def _file(self, data):
        path = str(data.get("path", ""))
        content = str(data.get("content", ""))
        cwd = str(data.get("cwd") or "") or WORK_DIR
        try:
            if not os.path.isabs(path):
                path = os.path.join(cwd, path)
            os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
            with open(path, "w", encoding="utf-8") as f:
                f.write(content)
            self._send(200, {"ok": True, "path": os.path.abspath(path)})
        except Exception as e:
            self._send(500, {"ok": False, "error": str(e)})

    def _fs_list(self):
        from urllib.parse import urlparse, parse_qs

        q = parse_qs(urlparse(self.path).query)
        path = (q.get("path") or [""])[0] or WORK_DIR
        if not path or not os.path.isdir(path):
            path = os.path.expanduser("~")
        roots = ["/"]
        if os.name == "nt":
            import string

            roots = [letter + ":\\" for letter in string.ascii_uppercase
                     if os.path.exists(letter + ":\\")]
        dirs = []
        try:
            for name in sorted(os.listdir(path), key=str.lower):
                full = os.path.join(path, name)
                if os.path.isdir(full):
                    dirs.append({"name": name, "path": full})
        except Exception:
            pass
        parent = os.path.dirname(path.rstrip("/\\")) or None
        self._send(200, {
            "ok": True,
            "path": path,
            "parent": parent,
            "roots": roots,
            "dirs": dirs,
        })

    def _fs_mkdir(self, data):
        path = str(data.get("path", ""))
        try:
            os.makedirs(path, exist_ok=True)
            self._send(200, {"ok": True, "path": os.path.abspath(path)})
        except Exception as e:
            self._send(500, {"ok": False, "error": str(e)})

    def _fs_rmdir(self, data):
        path = str(data.get("path", ""))
        try:
            import shutil

            if os.path.isdir(path):
                shutil.rmtree(path)
            self._send(200, {"ok": True})
        except Exception as e:
            self._send(500, {"ok": False, "error": str(e)})

    def _sql(self, data):
        query = str(data.get("sql", ""))
        alias = str(data.get("alias") or "") or default_db()
        if alias not in DATABASES:
            self._send(400, {"ok": False, "error": "неизвестная БД: " + alias})
            return
        try:
            output = sql_query(alias, query)
            self._send(200, {"ok": True, "alias": alias, "output": output})
        except Exception as e:
            self._send(500, {"ok": False, "error": str(e)})


if __name__ == "__main__":
    HTTPServer(("0.0.0.0", PORT), Handler).serve_forever()`

const AgentHelp = ({ onClose }: { onClose: () => void }) => {
  const [lang, setLang] = useState<'java' | 'python'>('java')
  const [copied, setCopied] = useState(false)
  const code = lang === 'java' ? AGENT_HELP_JAVA : AGENT_HELP_PYTHON
  const copyCode = async () => {
    if (await copyText(code)) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
      showToast({ key: 'copied' })
    } else {
      showToast({ key: 'copyFailed' })
    }
  }
  return (
    <Modal
      title="Создание локального агента (Java / Python)"
      closable
      className={styles.helpDialog}
      mainClassName={styles.helpMain}
      onClose={onClose}
    >
      <div className={styles.helpContent}>
        <div className={styles.helpTabs} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={lang === 'java'}
            className={clsx(styles.helpTab, lang === 'java' && styles.helpTabActive)}
            onClick={() => setLang('java')}
          >
            Java
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={lang === 'python'}
            className={clsx(styles.helpTab, lang === 'python' && styles.helpTabActive)}
            onClick={() => setLang('python')}
          >
            Python
          </button>
        </div>
        <p>
          Агент — это локальный HTTP-сервис, к которому клиент обращается за списком инструментов. Клиент запрашивает{' '}
          <code>GET /tools</code> и получает промпт, который добавляется к системному промпту — так LLM узнаёт о новых командах.
        </p>
        <p>
          Кроссдоменный режим: в примерах есть список разрешённых адресов (ALLOWED_ORIGINS) и флаг ALLOW_ALL для доступа с любых адресов, включая интернет. При включённом API-ключе клиент передаёт его в заголовке Authorization: Bearer &lt;key&gt;. Сервер может принимать несколько ключей; пустой список ключей — авторизация не требуется.
        </p>
        <div className={styles.helpCodeWrap}>
          <button
            type="button"
            className={styles.helpCodeCopy}
            onClick={() => void copyCode()}
          >
            {copied ? <IconCheckOutline16 /> : <IconCopyOutline16 />}
            {copied ? 'Скопировано' : 'Copy'}
          </button>
          <pre className={styles.helpCode}>{code}</pre>
        </div>
        <p>
          В дальнейшем сюда добавляются эндпоинты запросов к БД (Oracle, PostgreSQL, MySQL, SQLite) — по аналогии с /cmd и /file.
        </p>
      </div>
    </Modal>
  )
}
