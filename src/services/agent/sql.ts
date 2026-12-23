import { runAgentSql } from '../api/agent.js'
import { useSettings } from '../settings.js'

const SQL_FENCE_RE = /```sql[ \t]*([^\n]*)\n?([\s\S]*?)```/gi
const SQL_START_RE = /^(select|insert|update|delete|with|show|describe|desc|explain|pragma|values)\b/i

export type DirectSql = { alias?: string; sql: string }

/** Разбор прямой команды пользователя: `sql [alias] <query>`. */
export const parseDirectSql = (content: string): DirectSql | null => {
  const match = /^\s*sql\b([\s\S]*)$/i.exec(content)
  if (!match) {
    return null
  }
  let rest = match[1].trim()
  if (!rest) {
    return null
  }
  let alias: string | undefined
  const first = /^([A-Za-z_][\w$]*)\s+([\s\S]+)$/.exec(rest)
  if (first && !SQL_START_RE.test(first[1])) {
    alias = first[1]
    rest = first[2].trim()
  }
  return { alias, sql: rest }
}

/** Есть ли в тексте SQL-блоки ```sql ...```. */
export const hasSqlFences = (content: string): boolean => /```sql\b/i.test(content)

/** Выполнить SQL через агента и вернуть текстовый результат. */
export const runUserSql = async (sql: string, alias?: string): Promise<string> => {
  const { agentOrigin, agentApiKey } = useSettings.getState()
  try {
    return await runAgentSql(agentOrigin, agentApiKey, sql, alias)
  } catch (error) {
    return `Ошибка SQL: ${error instanceof Error ? error.message : String(error)}`
  }
}

/** Выполняет все блоки ```sql ...``` и вставляет результат после каждого блока. */
export const expandSqlFences = async (content: string): Promise<string> => {
  SQL_FENCE_RE.lastIndex = 0
  const matches = [...content.matchAll(SQL_FENCE_RE)]
  if (matches.length === 0) {
    return content
  }
  const notes: string[] = []
  for (const match of matches) {
    const alias = match[1]?.trim() || undefined
    const sql = match[2].trim()
    if (!sql) {
      notes.push('')
      continue
    }
    const output = await runUserSql(sql, alias)
    notes.push(`Результат запроса${alias ? ` (${alias})` : ''}:\n${output}`)
  }
  let index = 0
  return content.replace(SQL_FENCE_RE, (block) => {
    const note = notes[index++]
    return note ? `${block}\n\n${note}` : block
  })
}
