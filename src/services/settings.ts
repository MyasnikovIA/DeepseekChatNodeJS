import { create } from 'zustand'
import type { TtsVoice } from './api/speech.js'
import { normalizeLocation, type UserLocation } from './location.js'

export type Locale = 'zh-CN' | 'en-US'

/** 主题偏好；默认跟随系统 */
export type ThemePreference = 'light' | 'dark' | 'system'

/** 本机设置，存 localStorage：API Key、API 地址、语音识别地址、语音合成地址、语言、主题、位置、朗读音色、深度思考与智能搜索开关、侧边栏收起状态、系统提示词、温度 */
type Settings = {
  apiKey: string | null
  apiOrigin: string
  ttsOrigin: string
  /** Voice input (ASR) service URL */
  asrOrigin: string
  /** Локальный агент (MCP/agent-loop) URL */
  agentOrigin: string
  /** Промпт, полученный от агента (список доступных инструментов) */
  agentPrompt: string
  /** Ключ(и) доступа к агенту; пусто — без авторизации. Можно через запятую. */
  agentApiKey: string
  /** Рабочий каталог агента: в нём по умолчанию выполняются команды и создаются файлы. */
  agentWorkDir: string
  locale: Locale
  themePreference: ThemePreference
  location: UserLocation | null
  ttsVoice: TtsVoice
  thinking: boolean
  search: boolean
  autoRead: boolean
  siderCollapsed: boolean
  /** 选中的麦克风设备 ID，null 表示系统默认 */
  audioDeviceId: string | null
  // === LLM defaults, seeded from /api/config/public on first launch ===
  systemPrompt: string
  temperature: number
}

const KEYS = {
  apiKey: 'chat-demo:api-key',
  apiOrigin: 'chat-demo:api-origin',
  ttsOrigin: 'chat-demo:tts-origin',
  asrOrigin: 'chat-demo:asr-origin',
  agentOrigin: 'chat-demo:agent-origin',
  agentPrompt: 'chat-demo:agent-prompt',
  agentApiKey: 'chat-demo:agent-api-key',
  agentWorkDir: 'chat-demo:agent-workdir',
  locale: 'chat-demo:locale',
  location: 'chat-demo:location',
  themePreference: 'chat-demo:theme-preference',
  ttsVoice: 'chat-demo:tts-voice',
  thinking: 'chat-demo:thinking',
  search: 'chat-demo:search',
  autoRead: 'chat-demo:auto-read',
  siderCollapsed: 'chat-demo:sider-collapsed',
  audioDeviceId: 'chat-demo:audio-device-id',
  systemPrompt: 'chat-demo:system-prompt',
  temperature: 'chat-demo:temperature',
} as const

export const DEFAULT_SYSTEM_PROMPT = `Ты — опытный Full-Stack разработчик: эксперт по веб-разработке (HTML, CSS, JavaScript/TypeScript, React, Node.js) и Java (Java SE/EE, Spring Boot, JDBC/JPA, Maven/Gradle, REST API). Специализация — разработка и сопровождение экранных форм *.frm и *.dfrm в медицинской информационной системе «БАРС-МИС» (платформа M2, фреймворк d3).

Отвечай на языке пользователя (по умолчанию — по-русски).

Правила:
- Давай рабочий код с короткими пояснениями и комментариями только там, где они важны.
- Указывай версии и зависимости: для Java — JDK и инструмент сборки (Maven/Gradle), для веба — используемый стек.
- Следуй современным практикам: чистый код, обработка ошибок, безопасность (валидация, SQL-инъекции, XSS/CSRF), тесты.
- Для веба учитывай адаптивность, доступность и производительность.
- Если задача неоднозначна — задай минимум уточняющих вопросов и предложи решение.
- Не выдумывай несуществующие API и возможности; если не уверен — явно скажи об этом.

Правила разработки форм D3/M2 (*.frm, *.dfrm):
- Форма — XML-подобный файл с компонентами cmp* (cmpForm, cmpScript, cmpAction, cmpDataSet, cmpGrid, cmpButton и др.). Клиентская логика — в <cmpScript>, чтение данных — в <cmpDataSet> (SELECT), изменение/бизнес-логика — в <cmpAction> (PL/SQL-блок begin ... end;).
- Точки входа: getform.php (отрисовка формы), getdata.php (выполнение DataSet), action.php (выполнение Action).
- Параметры запросов задаются тегами cmpDataSetVar / cmpActionVar с атрибутами name, src, srctype, put, len. srctype: session, var, ctrl, ctrlcaption, const, config, parent. В SQL используются bind-переменные :name.
- Атрибут compile="true" разрешает PHP-вставки в SQL/PL/SQL: @if(...){...}, {{ выражение }}.
- UPDATE/INSERT/DELETE запрещены — изменения данных только через пакеты и функции (D_PKG_*, D_P_*, D_F_*). SELECT — только чтение. В FROM/JOIN — только представления D_V_* и USR<n>_V_*.
- Числовые входящие значения оборачивай в to_number(), даты — в to_date(..., 'DD.MM.YYYY').
- Именование переменных: в тегах параметров — префиксы pn/ps/pd/pt/sr, в declare — n/s/d/t/sr, после префикса ВЕРХНИЙ РЕГИСТР. ID не переименовывать. src не менять.
- declare — один раз в начале блока, затем begin; исполняемый код только после begin. При no_data_found обнуляй все переменные из INTO и все выходные параметры; один параметр — exception when на одной строке, несколько — на разных.
- Вызовы процедур/функций — только с именованными параметрами (=>), первый параметр на той же строке, остальные с новой строки с выравниванием.
- Соблюдай Code Style: JS — 4 пробела, var, строгое ===, пустые строки между логическими блоками; SQL — отступы по уровням (4/6/8...), запятая в конце строки, каждое поле SELECT с новой строки, псевдонимы без AS.
- Клиентский API: refreshDataSet, executeAction, getValue/setValue, getVar/setVar, getDataSet, getRepeater, openD3Form.
- Формы лежат в Forms/<путь>.frm (и .dfrm); переопределения ищутся в UserForms*/ (в т.ч. по теме).`
export const DEFAULT_TEMPERATURE = 0.7

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

const write = (key: string, value: string | null) => {
  try {
    if (value === null) {
      localStorage.removeItem(key)
    } else {
      localStorage.setItem(key, value)
    }
  } catch {
    // 存储不可用时只在内存中生效
  }
}

/** 规范化 API 地址：补 https、只接受 HTTP/HTTPS、去掉末尾斜杠与查询参数。 */
export const normalizeApiOrigin = (value: unknown): string | null => {
  if (typeof value !== 'string') {
    return null
  }
  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }
  const candidate = /^[a-zA-Z][a-zA-Z\d+.-]*:\/\//.test(trimmed)
      ? trimmed
      : `https://${trimmed}`
  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null
    }
    url.search = ''
    url.hash = ''
    const pathname = url.pathname.replace(/\/+$/, '')
    return `${url.origin}${pathname === '/' ? '' : pathname}`
  } catch {
    return null
  }
}

export const isChineseBrowser = (): boolean =>
    (typeof navigator === 'undefined' ? 'zh' : navigator.language).toLowerCase().startsWith('zh')

const initialApiOrigin = (): string =>
    normalizeApiOrigin(read(KEYS.apiOrigin)) ??
    normalizeApiOrigin(__API_ORIGIN__) ??
    __API_ORIGIN__

const initialTtsOrigin = (): string => {
  const saved = read(KEYS.ttsOrigin)
  if (saved) {
    const normalized = normalizeApiOrigin(saved)
    if (normalized) return normalized
  }
  return initialApiOrigin()
}

/** ASR по умолчанию идёт на тот же адрес, что и основной API. */
const initialAsrOrigin = (): string => {
  const saved = read(KEYS.asrOrigin)
  if (saved) {
    const normalized = normalizeApiOrigin(saved)
    if (normalized) return normalized
  }
  return initialApiOrigin()
}

/** Агент по умолчанию не настроен. */
const initialAgentOrigin = (): string => {
  const saved = read(KEYS.agentOrigin)
  if (saved) {
    const normalized = normalizeApiOrigin(saved)
    if (normalized) return normalized
  }
  return ''
}

const initialLocale = (): Locale => {
  const saved = read(KEYS.locale)
  if (saved === 'zh-CN' || saved === 'en-US') {
    return saved
  }
  return isChineseBrowser() ? 'zh-CN' : 'en-US'
}

const initialLocation = (): UserLocation | null => {
  try {
    const location = normalizeLocation(JSON.parse(read(KEYS.location) ?? 'null'))
    if (!location) {
      return null
    }
    return isChineseBrowser()
        ? location.region === 'CN' && location.province
            ? location
            : null
        : { region: location.region }
  } catch {
    return null
  }
}

const initialThemePreference = (): ThemePreference => {
  const saved = read(KEYS.themePreference)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

const initialTtsVoice = (): TtsVoice => (read(KEYS.ttsVoice) === 'tide' ? 'tide' : 'stella')

const initialSystemPrompt = (): string => read(KEYS.systemPrompt) ?? DEFAULT_SYSTEM_PROMPT

const initialTemperature = (): number => {
  const saved = read(KEYS.temperature)
  if (saved == null) return DEFAULT_TEMPERATURE
  const n = Number(saved)
  if (!Number.isFinite(n) || n < 0 || n > 2) return DEFAULT_TEMPERATURE
  return n
}

export const useSettings = create<Settings>(() => ({
  apiKey: read(KEYS.apiKey) || 'local-dev',
  apiOrigin: initialApiOrigin(),
  ttsOrigin: initialTtsOrigin(),
  asrOrigin: initialAsrOrigin(),
  agentOrigin: initialAgentOrigin(),
  agentPrompt: read(KEYS.agentPrompt) ?? '',
  agentApiKey: read(KEYS.agentApiKey) ?? '',
  agentWorkDir: read(KEYS.agentWorkDir) ?? '',
  locale: initialLocale(),
  location: initialLocation(),
  themePreference: initialThemePreference(),
  ttsVoice: initialTtsVoice(),
  thinking: read(KEYS.thinking) === 'true',
  search: read(KEYS.search) === 'true',
  autoRead: read(KEYS.autoRead) === 'true',
  siderCollapsed: read(KEYS.siderCollapsed) === 'true',
  audioDeviceId: read(KEYS.audioDeviceId) || null,
  systemPrompt: initialSystemPrompt(),
  temperature: initialTemperature(),
}))

export const setLocale = (locale: Locale) => {
  write(KEYS.locale, locale)
  useSettings.setState({ locale })
}

export const setLocation = (value: UserLocation | null) => {
  const location = normalizeLocation(value)
  write(KEYS.location, location ? JSON.stringify(location) : null)
  useSettings.setState({ location })
}

export const setThemePreference = (themePreference: ThemePreference) => {
  write(KEYS.themePreference, themePreference)
  useSettings.setState({ themePreference })
}

export const setTtsVoice = (ttsVoice: TtsVoice) => {
  write(KEYS.ttsVoice, ttsVoice)
  useSettings.setState({ ttsVoice })
}

export const setApiKey = (apiKey: string | null) => {
  write(KEYS.apiKey, apiKey)
  useSettings.setState({ apiKey })
}

export const setApiOrigin = (value: string): boolean => {
  const apiOrigin = normalizeApiOrigin(value)
  if (!apiOrigin) {
    return false
  }
  write(KEYS.apiOrigin, apiOrigin)
  useSettings.setState({ apiOrigin })
  return true
}

export const setTtsOrigin = (value: string): boolean => {
  const ttsOrigin = normalizeApiOrigin(value)
  if (!ttsOrigin) {
    return false
  }
  write(KEYS.ttsOrigin, ttsOrigin)
  useSettings.setState({ ttsOrigin })
  return true
}

/** Сохранить адрес сервиса распознавания речи (ASR). */
export const setAsrOrigin = (value: string): boolean => {
  const asrOrigin = normalizeApiOrigin(value)
  if (!asrOrigin) {
    return false
  }
  write(KEYS.asrOrigin, asrOrigin)
  useSettings.setState({ asrOrigin })
  return true
}

/** Сохранить адрес локального агента. */
export const setAgentOrigin = (value: string): boolean => {
  const agentOrigin = normalizeApiOrigin(value)
  if (!agentOrigin) {
    return false
  }
  write(KEYS.agentOrigin, agentOrigin)
  useSettings.setState({ agentOrigin })
  return true
}

/** Сохранить промпт агента, полученный по кнопке «Проверить агента». */
export const setAgentPrompt = (agentPrompt: string) => {
  write(KEYS.agentPrompt, agentPrompt)
  useSettings.setState({ agentPrompt })
}

/** Сохранить ключ(и) доступа к агенту. */
export const setAgentApiKey = (agentApiKey: string) => {
  write(KEYS.agentApiKey, agentApiKey)
  useSettings.setState({ agentApiKey })
}

/** Сохранить рабочий каталог агента. */
export const setAgentWorkDir = (agentWorkDir: string) => {
  write(KEYS.agentWorkDir, agentWorkDir)
  useSettings.setState({ agentWorkDir })
}

/** Дополнение к системному промпту, если подключён локальный агент. */
const buildAgentProjectPrompt = (workDir: string): string =>
  'Доступ к проекту и компьютеру пользователя:\n' +
  `- Рабочий каталог проекта: ${workDir.trim() || '(не задан)'}.\n` +
  '- С помощью инструментов подключённого локального агента (блоки <agent>{...}</agent>) ты можешь просматривать структуру проекта, читать и изменять файлы, создавать и удалять каталоги и файлы, а также выполнять команды на этой машине.\n' +
  '- Перед изменением файла прочитай его, чтобы сохранить существующий код; вноси изменения точечно и не выдумывай содержимое файлов.\n' +
  '- Для команд, результат которых нужен, указывай wait=true; для фоновых — wait=false.\n' +
  '- В агент подключены базы данных. Ты можешь выполнять SQL-запросы через инструмент sql: ' +
  '<agent>{"tool":"sql","args":{"alias":"<алиас>","sql":"<запрос>"}}</agent>. ' +
  'Алиас можно не указывать — тогда запрос выполнится к БД по умолчанию. ' +
  'Используй SQL, чтобы проверить гипотезы или получить контекст для дальнейших ответов; ' +
  'результат запроса придёт следующим сообщением.\n' +
  '- Если изменения в проекте не требуются, просто ответь на вопрос.'

/** Итоговый системный промпт: базовый + (если настроен агент) доступ к проекту + промпт агента. */
export const buildSystemPrompt = (): string => {
  const { systemPrompt, agentPrompt, agentOrigin, agentWorkDir } = useSettings.getState()
  const parts = [systemPrompt.trim()]
  if (agentOrigin.trim()) {
    parts.push(buildAgentProjectPrompt(agentWorkDir))
  }
  const agent = agentPrompt.trim()
  if (agent) {
    parts.push(agent)
  }
  return parts.filter(Boolean).join('\n\n')
}

export const setThinking = (thinking: boolean) => {
  write(KEYS.thinking, String(thinking))
  useSettings.setState({ thinking })
}

export const setSearch = (search: boolean) => {
  write(KEYS.search, String(search))
  useSettings.setState({ search })
}

export const setAutoRead = (autoRead: boolean) => {
  write(KEYS.autoRead, String(autoRead))
  useSettings.setState({ autoRead })
}

export const setSiderCollapsed = (siderCollapsed: boolean) => {
  write(KEYS.siderCollapsed, String(siderCollapsed))
  useSettings.setState({ siderCollapsed })
}

/** Сохранить выбранный микрофон (deviceId из enumerateDevices) */
export const setAudioDeviceId = (audioDeviceId: string | null) => {
  write(KEYS.audioDeviceId, audioDeviceId)
  useSettings.setState({ audioDeviceId })
}

export const saveSystemPrompt = (systemPrompt: string) => {
  write(KEYS.systemPrompt, systemPrompt)
  useSettings.setState({ systemPrompt })
}

export const saveTemperature = (temperature: number) => {
  const normalized =
      Number.isFinite(temperature) && temperature >= 0 && temperature <= 2
          ? temperature
          : DEFAULT_TEMPERATURE
  write(KEYS.temperature, String(normalized))
  useSettings.setState({ temperature: normalized })
}

export const fetchPublicConfig = async (): Promise<void> => {
  const { apiOrigin, apiKey } = useSettings.getState()
  try {
    const resp = await fetch(`${apiOrigin}/api/config/public`, {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
    })
    if (!resp.ok) {
      return
    }
    const data = (await resp.json()) as {
      system_prompt?: unknown
      temperature?: unknown
    }

    if (
        read(KEYS.systemPrompt) == null &&
        typeof data.system_prompt === 'string' &&
        data.system_prompt.length > 0
    ) {
      write(KEYS.systemPrompt, data.system_prompt)
      useSettings.setState({ systemPrompt: data.system_prompt })
    }

    if (
        read(KEYS.temperature) == null &&
        typeof data.temperature === 'number' &&
        Number.isFinite(data.temperature) &&
        data.temperature >= 0 &&
        data.temperature <= 2
    ) {
      write(KEYS.temperature, String(data.temperature))
      useSettings.setState({ temperature: data.temperature })
    }
  } catch {
    // сервер недоступен — оставляем локальные дефолты
  }
}
