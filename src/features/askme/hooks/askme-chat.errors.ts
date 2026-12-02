import { isAiServiceError } from '../../../services/ai/ai-errors'
import type { AssistantNotice } from '../askme.types'

const isAbortError = (err: unknown): boolean =>
  err instanceof DOMException && err.name === 'AbortError'

const STATIC_ERROR_MAP: Partial<Record<string, string>> = {
  NO_FLASH_MODEL: 'askme.errorNoFlashModel',
  EMPTY_RESPONSE: 'askme.errorEmptyResponse',
  INVALID_RESPONSE: 'askme.errorEmptyResponse',
}

export const resolveAiErrorNotice = (err: unknown): AssistantNotice | null => {
  if (isAbortError(err)) return null
  if (!isAiServiceError(err)) return { i18nKey: 'askme.errorNetwork' }
  const staticKey = STATIC_ERROR_MAP[err.code]
  if (staticKey) return { i18nKey: staticKey }
  const status = err.status ?? 0
  if (status === 401 || status === 403) {
    return { i18nKey: 'askme.errorInvalidKey', i18nParams: { status } }
  }
  const i18nKey =
    err.code === 'MODEL_DISCOVERY_FAILED' ? 'askme.errorModelDiscovery' : 'askme.errorApiStatus'
  return { i18nKey, i18nParams: { status } }
}
