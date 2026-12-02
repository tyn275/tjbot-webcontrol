const AI_API_KEY_STORAGE = 'tjbot_ai_session_key'
export const AI_KEY_TTL_MS = 60 * 60_000

export interface AiKeySession {
  readonly apiKey: string
  readonly expiresAt: number
}

const isSession = (value: unknown): value is AiKeySession => {
  if (!value || typeof value !== 'object') return false
  return (
    'apiKey' in value &&
    typeof value.apiKey === 'string' &&
    Boolean(value.apiKey.trim()) &&
    'expiresAt' in value &&
    typeof value.expiresAt === 'number' &&
    Number.isSafeInteger(value.expiresAt)
  )
}

export const removeAiApiKey = (): void => {
  try {
    sessionStorage.removeItem(AI_API_KEY_STORAGE)
  } catch {
    // Bộ nhớ phiên có thể bị trình duyệt chặn.
  }
}

export const saveAiKeySession = (key: string): AiKeySession | null => {
  const apiKey = key.trim()
  if (!apiKey) return null
  const session = { apiKey, expiresAt: Date.now() + AI_KEY_TTL_MS }
  try {
    sessionStorage.setItem(AI_API_KEY_STORAGE, JSON.stringify(session))
    return session
  } catch {
    return null
  }
}

// Khóa ở định dạng cũ nhận một thời hạn duy nhất khi chuyển sang bản ghi mới.
export const loadAiKeySession = (): AiKeySession | null => {
  try {
    const raw = sessionStorage.getItem(AI_API_KEY_STORAGE)?.trim()
    if (!raw) return null
    if (!raw.startsWith('{')) return saveAiKeySession(raw)
    const parsed: unknown = JSON.parse(raw)
    if (isSession(parsed)) return parsed
  } catch {
    // Loại bỏ bản ghi không đọc được.
  }
  removeAiApiKey()
  return null
}
