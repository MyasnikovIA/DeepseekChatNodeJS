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
