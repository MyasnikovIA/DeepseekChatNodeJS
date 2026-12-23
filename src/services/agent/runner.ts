import { useSettings } from '../settings.js'

/** Один вызов инструмента агента, извлечённый из блока `<agent>{...}</agent>`. */
export type AgentCall = {
  tool: string
  args: Record<string, unknown>
  /** true — дождаться ответа; false — запустить и не ждать (fire-and-forget). */
  wait: boolean
}

/** Результат выполненного (ожидаемого) вызова. */
export type AgentResult = {
  tool: string
  ok: boolean
  output: string
}

const AGENT_BLOCK_SOURCE = '<agent>([\\s\\S]*?)<\\/agent>'
const AGENT_BLOCK_RE = new RegExp(AGENT_BLOCK_SOURCE, 'g')

/**
 * Есть ли в тексте вызовы агента.
 * Нельзя использовать общий global-регэксп: `.test()` сдвигает его `lastIndex`,
 * из-за чего следующий `matchAll` пропускает блок.
 */
export const hasAgentCalls = (text: string): boolean =>
  new RegExp(AGENT_BLOCK_SOURCE).test(text)

/** Извлекает все блоки `<agent>{json}</agent>` из текста ответа. */
export const parseAgentCalls = (text: string): AgentCall[] => {
  const calls: AgentCall[] = []
  AGENT_BLOCK_RE.lastIndex = 0
  for (const match of text.matchAll(AGENT_BLOCK_RE)) {
    try {
      const data = JSON.parse(match[1]) as { tool?: unknown; args?: unknown }
      if (!data || typeof data.tool !== 'string' || !data.tool) {
        continue
      }
      const args =
        data.args && typeof data.args === 'object' && !Array.isArray(data.args)
          ? (data.args as Record<string, unknown>)
          : {}
      calls.push({ tool: data.tool, args, wait: args.wait !== false })
    } catch {
      // Пропускаем некорректные блоки.
    }
  }
  return calls
}

/** Убирает блоки `<agent>...</agent>` из текста и схлопывает лишние пустые строки. */
export const stripAgentCalls = (text: string): string =>
  text
    .replace(new RegExp(AGENT_BLOCK_SOURCE, 'g'), '')
    .replace(/[ \t]*\n{3,}/g, '\n\n')
    .trim()

/** Отправляет один вызов инструмента на агента. */
const sendAgentCall = async (
  origin: string,
  apiKey: string,
  call: AgentCall
): Promise<AgentResult> => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const key = apiKey.trim()
  if (key) {
    headers.Authorization = `Bearer ${key.split(/[\s,;]+/)[0]}`
  }
  try {
    const resp = await fetch(`${origin}/${call.tool}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(call.args),
    })
    const text = await resp.text()
    let output = text
    try {
      const data = JSON.parse(text) as { ok?: boolean; output?: unknown; error?: unknown }
      if (typeof data.output === 'string') {
        output = data.output
      } else if (typeof data.error === 'string') {
        output = data.error
      }
    } catch {
      // Не JSON — оставляем ответ как есть.
    }
    return { tool: call.tool, ok: resp.ok, output }
  } catch (error) {
    return {
      tool: call.tool,
      ok: false,
      output: error instanceof Error ? error.message : String(error),
    }
  }
}

/**
 * Выполняет вызовы агента. Ожидаемые (`wait=true`) выполняются по порядку и собирают
 * результат; независимые (`wait=false`) отправляются и не ожидаются (запустил и забыл).
 */
export const executeAgentCalls = async (calls: AgentCall[]): Promise<AgentResult[]> => {
  const { agentOrigin, agentApiKey, agentWorkDir } = useSettings.getState()
  const origin = agentOrigin.trim()
  if (!origin) {
    return calls
      .filter((call) => call.wait)
      .map((call) => ({ tool: call.tool, ok: false, output: 'агент не настроен' }))
  }
  const workDir = agentWorkDir.trim()
  // Рабочий каталог по умолчанию передаём в каждом вызове (если агент не указал свой).
  const withWorkDir = (call: AgentCall): AgentCall =>
    workDir && call.args.cwd === undefined
      ? { ...call, args: { ...call.args, cwd: workDir } }
      : call
  const results: AgentResult[] = []
  for (const call of calls) {
    const prepared = withWorkDir(call)
    if (call.wait) {
      results.push(await sendAgentCall(origin, agentApiKey, prepared))
    } else {
      void sendAgentCall(origin, agentApiKey, prepared)
    }
  }
  return results
}

/** Форматирует результаты для передачи обратно в контекст LLM. */
export const formatAgentResults = (results: AgentResult[]): string =>
  results
    .map((result) => {
      const status = result.ok ? 'ok' : 'error'
      const body = result.output.trim()
      return `[${result.tool}] ${status}${body ? `\n\n${body}` : ''}`
    })
    .join('\n\n')
