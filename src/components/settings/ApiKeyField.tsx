import clsx from 'clsx'
import { useState } from 'react'
import { IconEditOutline16, IconLoadingOutline16 } from '../base/icons.js'
import {
  setApiOrigin,
  setAgentApiKey,
  setAgentOrigin,
  setAgentPrompt,
  setAsrOrigin,
  setTtsOrigin,
  useSettings,
} from '../../services/settings.js'
import { fetchAgentPrompt } from '../../services/api/agent.js'
import { useIsMobile } from '../../app/viewport.js'
import { IconButton } from '../base/IconButton.js'
import { Button } from '../base/Button.js'
import { Modal } from '../base/Modal.js'
import { useApiKeyForm } from './useApiKeyForm.js'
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
      setError(t('agentOriginInvalid') || 'Некорректный адрес агента, укажите http(s) URL')
      return false
    }
    if (!setAgentOrigin(trimmed)) {
      setError(t('agentOriginInvalid') || 'Некорректный адрес агента, укажите http(s) URL')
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
  const form = useAgentOriginForm()
  const saved = useSettings((state) => state.agentOrigin)
  const prompt = useSettings((state) => state.agentPrompt)
  const apiKey = useSettings((state) => state.agentApiKey)

  const check = async () => {
    const origin = saved.trim()
    if (!origin) {
      setStatus('error')
      return
    }
    setChecking(true)
    setStatus('idle')
    try {
      const p = await fetchAgentPrompt(origin, apiKey)
      setAgentPrompt(p)
      setStatus('ok')
    } catch {
      setStatus('error')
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
    prompt,
    apiKey,
  }
}

type AgentOriginEditor = ReturnType<typeof useAgentOriginEditor>

/** Адрес локального агента + кнопки «Проверить агента» и «Справка». */
export const AgentOriginField = ({ editor }: { editor: AgentOriginEditor }) => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const { form, saved, editing, setEditing, showInput, checking, status, check, prompt, apiKey } =
    editor
  const [helpOpen, setHelpOpen] = useState(false)

  const finish = () => {
    form.submit(() => setEditing(false))
  }

  const statusText =
    status === 'ok'
      ? t('agentConnected') || 'Агент подключён — промпт добавлен к системному'
      : status === 'error'
        ? t('agentCheckFailed') || 'Агент недоступен. Проверьте адрес и что агент запущен'
        : null

  return (
    <div className={styles.cell}>
      <div className={styles.apiKey}>
        <div className={styles.label}>{t('agentOriginLabel') || 'Адрес локального агента'}</div>
        {!editing ? (
          <div className={styles.apiKeySaved}>
            <span className={styles.apiOriginValue} title={saved}>
              {saved || (t('agentOriginEmpty') || 'Не настроен')}
            </span>
            <IconButton
              tone="primary"
              icon={<IconEditOutline16 />}
              tooltip={t('agentOriginEdit') || 'Изменить адрес агента'}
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
              placeholder={t('agentOriginPlaceholder') || 'Например http://localhost:8086'}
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
            {t('agentApiKeyLabel') || 'API-ключ агента (необязательно)'}
          </span>
          <input
            type="password"
            className={styles.agentApiKeyInput}
            placeholder={t('agentApiKeyPlaceholder') || 'Ключ, если агент его требует'}
            autoComplete="off"
            spellCheck={false}
            value={apiKey}
            onChange={(event) => setAgentApiKey(event.target.value)}
          />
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
              ? t('agentChecking') || 'Проверка…'
              : t('agentCheck') || 'Проверить агента'}
          </Button>
          <Button variant="outlined" size="m" className={styles.cellButton} onClick={() => setHelpOpen(true)}>
            {t('agentHelp') || 'Справка'}
          </Button>
          {statusText ? (
            <span className={status === 'ok' ? styles.agentStatusOk : styles.error}>{statusText}</span>
          ) : null}
        </div>

        {prompt ? <pre className={styles.agentPrompt}>{prompt}</pre> : null}
      </div>
      {helpOpen ? <AgentHelp onClose={() => setHelpOpen(false)} /> : null}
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

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Set;

public class AgentServer {
    static final int PORT = 8086;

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

    public static void main(String[] args) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);
        server.createContext("/tools", AgentServer::tools); // GET — промпт-список команд
        server.createContext("/cmd", AgentServer::cmd);     // POST — выполнить команду
        server.createContext("/file", AgentServer::file);   // POST — создать файл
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
        String prompt = "Доступные инструменты локального агента:\n"
            + "1) POST /cmd {\"cmd\":\"...\",\"wait\":false} — выполнить команду (cmd.exe/sh).\n"
            + "   wait=false — запустить и не ждать ответ; wait=true — вернуть stdout.\n"
            + "2) POST /file {\"path\":\"каталог/имя\",\"content\":\"...\",\"ext\":\"txt\"} — создать файл.\n"
            + "Формат вызова — JSON, по завершении списка команд отправь сводку результатов.";
        send(ex, 200, "{\"prompt\":" + json(prompt) + "}");
    }

    // POST /cmd {"cmd":"...","wait":false}
    static void cmd(HttpExchange ex) throws IOException {
        if (handlePreflight(ex)) return;
        if (!authorized(ex)) { send(ex, 401, "{\"error\":\"unauthorized\"}"); return; }
        String body = readBody(ex);
        String command = str(body, "cmd");
        boolean wait = boolFlag(body, "wait");
        try {
            boolean windows = System.getProperty("os.name").toLowerCase().contains("win");
            ProcessBuilder pb = windows
                ? new ProcessBuilder("cmd.exe", "/c", command)
                : new ProcessBuilder("sh", "-c", command);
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
        try {
            Path file = Path.of(path).toAbsolutePath();
            if (file.getParent() != null) {
                Files.createDirectories(file.getParent());
            }
            Files.writeString(file, content, StandardCharsets.UTF_8);
            send(ex, 200, "{\"ok\":true,\"path\":" + json(file.toString()) + "}");
        } catch (Exception e) {
            send(ex, 500, "{\"ok\":false,\"error\":" + json(String.valueOf(e.getMessage())) + "}");
        }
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

import json
import os
import subprocess
from http.server import BaseHTTPRequestHandler, HTTPServer

PORT = 8086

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
        if self.path != "/tools":
            self._send(404, {"error": "not found"})
            return
        if not self._authorized():
            self._send(401, {"error": "unauthorized"})
            return
        prompt = (
            "Доступные инструменты локального агента:\n"
            "1) POST /cmd {\"cmd\":\"...\",\"wait\":false} — выполнить команду (cmd.exe/sh).\n"
            "   wait=false — запустить и не ждать ответ; wait=true — вернуть stdout.\n"
            "2) POST /file {\"path\":\"каталог/имя\",\"content\":\"...\",\"ext\":\"txt\"} — создать файл.\n"
            "Формат вызова — JSON, по завершении списка команд отправь сводку результатов."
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
        else:
            self._send(404, {"error": "not found"})

    def _cmd(self, data):
        command = str(data.get("cmd", ""))
        wait = bool(data.get("wait", False))
        shell = ["cmd.exe", "/c", command] if os.name == "nt" else ["sh", "-c", command]
        try:
            if wait:
                p = subprocess.run(shell, capture_output=True, text=True)
                self._send(200, {"ok": True, "exit": p.returncode, "output": p.stdout + p.stderr})
            else:
                subprocess.Popen(shell)
                self._send(200, {"ok": True, "waited": False})
        except Exception as e:
            self._send(500, {"ok": False, "error": str(e)})

    def _file(self, data):
        path = str(data.get("path", ""))
        content = str(data.get("content", ""))
        try:
            os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
            with open(path, "w", encoding="utf-8") as f:
                f.write(content)
            self._send(200, {"ok": True, "path": os.path.abspath(path)})
        except Exception as e:
            self._send(500, {"ok": False, "error": str(e)})


if __name__ == "__main__":
    HTTPServer(("0.0.0.0", PORT), Handler).serve_forever()`

const AgentHelp = ({ onClose }: { onClose: () => void }) => {
  const t = useTranslate()
  const [lang, setLang] = useState<'java' | 'python'>('java')
  const code = lang === 'java' ? AGENT_HELP_JAVA : AGENT_HELP_PYTHON
  return (
    <Modal
      title={t('agentHelpTitle') || 'Создание локального агента (Java / Python)'}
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
          {t('agentHelpIntro') ||
            'Агент — это локальный HTTP-сервис, к которому клиент обращается за списком инструментов. Клиент запрашивает '}
          <code>GET /tools</code> и получает промпт, который добавляется к системному промпту — так LLM узнаёт о новых командах.
        </p>
        <p>
          {t('agentHelpCors') ||
            'Кроссдоменный режим: в примерах есть список разрешённых адресов (ALLOWED_ORIGINS) и флаг ALLOW_ALL для доступа с любых адресов, включая интернет. При включённом API-ключе клиент передаёт его в заголовке Authorization: Bearer &lt;key&gt;. Сервер может принимать несколько ключей; пустой список ключей — авторизация не требуется.'}
        </p>
        <pre className={styles.helpCode}>{code}</pre>
        <p>
          {t('agentHelpFuture') ||
            'В дальнейшем сюда добавляются эндпоинты запросов к БД (Oracle, PostgreSQL, MySQL, SQLite) — по аналогии с /cmd и /file.'}
        </p>
      </div>
    </Modal>
  )
}
