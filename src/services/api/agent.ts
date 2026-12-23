import { normalizeApiOrigin } from '../settings.js'

/** Ответ агента на GET /tools: список доступных команд в формате промпта. */
export type AgentToolsResponse = {
  prompt: string
}

/**
 * Запрашивает у локального агента список доступных инструментов.
 * Ожидает JSON `{ "prompt": "..." }`; при отсутствии JSON принимает тело как текст.
 */
export const fetchAgentPrompt = async (agentOrigin: string, apiKey?: string): Promise<string> => {
  const origin = normalizeApiOrigin(agentOrigin)
  if (!origin) {
    throw new Error('agent-origin-invalid')
  }
  const headers: Record<string, string> = { Accept: 'application/json' }
  const key = apiKey?.trim()
  // Клиент передаёт первый ключ из списка (если он указан).
  if (key) {
    headers.Authorization = `Bearer ${key.split(/[\s,;]+/)[0]}`
  }
  const resp = await fetch(`${origin}/tools`, {
    headers,
  })
  if (!resp.ok) {
    throw new Error(`agent-http-${resp.status}`)
  }
  const contentType = resp.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    const data = (await resp.json()) as Partial<AgentToolsResponse>
    if (typeof data.prompt === 'string') {
      return data.prompt
    }
  }
  return (await resp.text()).trim()
}

/** Одна директория в списке файловой системы агента. */
export type AgentDirEntry = { name: string; path: string }

/** Ответ агента на GET /fs/list. */
export type AgentFsList = {
  ok: boolean
  path: string
  parent: string | null
  dirs: AgentDirEntry[]
  roots: string[]
}

const agentHeaders = (apiKey?: string, json = false): Record<string, string> => {
  const headers: Record<string, string> = json
    ? { 'Content-Type': 'application/json' }
    : { Accept: 'application/json' }
  const key = apiKey?.trim()
  if (key) {
    headers.Authorization = `Bearer ${key.split(/[\s,;]+/)[0]}`
  }
  return headers
}

const agentOriginOf = (agentOrigin: string): string => {
  const origin = normalizeApiOrigin(agentOrigin)
  if (!origin) {
    throw new Error('agent-origin-invalid')
  }
  return origin
}

/** Навигация по ФС: список подкаталогов и корней дисков. */
export const fetchAgentFsList = async (
  agentOrigin: string,
  apiKey?: string,
  path = ''
): Promise<AgentFsList> => {
  const origin = agentOriginOf(agentOrigin)
  const query = path ? `?path=${encodeURIComponent(path)}` : ''
  const resp = await fetch(`${origin}/fs/list${query}`, { headers: agentHeaders(apiKey) })
  if (!resp.ok) {
    throw new Error(`agent-http-${resp.status}`)
  }
  return (await resp.json()) as AgentFsList
}

/** Создать каталог на машине агента. */
export const createAgentDir = async (
  agentOrigin: string,
  apiKey: string | undefined,
  path: string
): Promise<void> => {
  const origin = agentOriginOf(agentOrigin)
  const resp = await fetch(`${origin}/fs/mkdir`, {
    method: 'POST',
    headers: agentHeaders(apiKey, true),
    body: JSON.stringify({ path }),
  })
  if (!resp.ok) {
    throw new Error(`agent-http-${resp.status}`)
  }
}

/** Удалить каталог (рекурсивно) на машине агента. */
export const deleteAgentDir = async (
  agentOrigin: string,
  apiKey: string | undefined,
  path: string
): Promise<void> => {
  const origin = agentOriginOf(agentOrigin)
  const resp = await fetch(`${origin}/fs/rmdir`, {
    method: 'POST',
    headers: agentHeaders(apiKey, true),
    body: JSON.stringify({ path }),
  })
  if (!resp.ok) {
    throw new Error(`agent-http-${resp.status}`)
  }
}

/** Выполнить SQL через агента; возвращает текстовый результат запроса. */
export const runAgentSql = async (
  agentOrigin: string,
  apiKey: string | undefined,
  sql: string,
  alias?: string
): Promise<string> => {
  const origin = agentOriginOf(agentOrigin)
  const resp = await fetch(`${origin}/sql`, {
    method: 'POST',
    headers: agentHeaders(apiKey, true),
    body: JSON.stringify({ sql, alias }),
  })
  if (!resp.ok) {
    throw new Error(`agent-http-${resp.status}`)
  }
  const data = (await resp.json()) as { ok?: boolean; output?: unknown; error?: unknown }
  if (data.ok && typeof data.output === 'string') {
    return data.output
  }
  throw new Error(typeof data.error === 'string' ? data.error : 'sql-failed')
}
