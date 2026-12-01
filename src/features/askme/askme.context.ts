import type { AiMessage } from '../../services/ai/ai.types'
import { ASKME_LIMITS, type ChatMessage } from './askme.types'

const isEligibleTurn = (msg: ChatMessage): boolean => {
  const isTurnRole = msg.role === 'user' || msg.role === 'ai'
  return msg.inContext && !msg.isPending && isTurnRole
}

const toAiMessage = (msg: ChatMessage): AiMessage | null => {
  if (!isEligibleTurn(msg)) return null
  const content = (msg.contextText ?? msg.text ?? '').trim()
  if (!content) return null
  return { role: msg.role === 'ai' ? 'model' : 'user', text: content }
}

// Dựng ngữ cảnh các lượt hội thoại gần nhất gửi lên dịch vụ AI
export const buildGeminiContext = (
  messages: readonly ChatMessage[],
  overrideLastText?: string
): AiMessage[] => {
  const mapped = messages.map(toAiMessage).filter((m): m is AiMessage => m !== null)
  const recent = mapped.slice(-ASKME_LIMITS.MAX_CONTEXT_MESSAGES)
  if (!overrideLastText || recent.length === 0) return recent
  const last = recent[recent.length - 1]
  if (!last || last.role !== 'user') return recent
  return [...recent.slice(0, -1), { role: 'user', text: overrideLastText }]
}
