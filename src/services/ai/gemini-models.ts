import { AiServiceError } from './ai-errors'
import type { GeminiModelItem, GeminiModelListResponse } from './ai.types'
import { isGeminiModelListResponse } from './gemini-guards'

export const MODEL_CACHE_KEY = 'tjbot_flash_models_cache'

const FLASH_PRIORITY = ['2.5-flash', '2.0-flash', 'flash-lite']
const BLOCKED_MODEL_PATTERN = /(pro|ultra|embedding|exp|aqa)/i

const calculateModelRank = (modelName: string): number => {
  const rank = FLASH_PRIORITY.findIndex((priority) => modelName.includes(priority))
  return rank === -1 ? FLASH_PRIORITY.length : rank
}

// Chỉ giữ lại các model họ Flash hỗ trợ sinh nội dung và loại bỏ các họ model bị chặn
const filterAndSortFlashModels = (models: readonly GeminiModelItem[]): string[] => {
  return models
    .filter((model) => {
      const name = model.name.replace(/^models\//, '')
      const isAllowedFlash = /flash/i.test(name) && !BLOCKED_MODEL_PATTERN.test(name)
      const canGenerate = model.supportedGenerationMethods?.includes('generateContent')
      return isAllowedFlash && Boolean(canGenerate)
    })
    .map((model) => model.name.replace(/^models\//, ''))
    .sort((a, b) => calculateModelRank(a) - calculateModelRank(b))
}

const fetchAvailableModels = async (
  apiKey: string,
  signal?: AbortSignal
): Promise<GeminiModelListResponse> => {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models'
  const resp = await fetch(url, { headers: { 'x-goog-api-key': apiKey }, signal })
  if (!resp.ok) throw new AiServiceError('MODEL_DISCOVERY_FAILED', resp.status)
  const raw: unknown = await resp.json()
  if (!isGeminiModelListResponse(raw)) throw new AiServiceError('INVALID_RESPONSE')
  return raw
}

const readCachedModels = (): readonly string[] | null => {
  try {
    const raw = sessionStorage.getItem(MODEL_CACHE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.length > 0 && parsed.every((x) => typeof x === 'string')) {
      return parsed
    }
    return null
  } catch {
    return null
  }
}

const writeCachedModels = (models: readonly string[]): void => {
  try {
    sessionStorage.setItem(MODEL_CACHE_KEY, JSON.stringify(models))
  } catch {
    // Bỏ qua ngoại lệ nếu sessionStorage bị khóa hoặc đầy
  }
}

// Khám phá danh sách model họ Flash ưu tiên từ Gemini API và lưu tạm vào phiên
export const discoverFlashModels = async (
  apiKey: string,
  signal?: AbortSignal
): Promise<readonly string[]> => {
  const data = await fetchAvailableModels(apiKey, signal)
  const flashModels = filterAndSortFlashModels(data.models || [])
  if (flashModels.length === 0) throw new AiServiceError('NO_FLASH_MODEL')
  writeCachedModels(flashModels)
  return flashModels
}

// Lấy danh sách model họ Flash từ bộ nhớ đệm phiên hoặc gọi khám phá tự động
export const getFlashModelCandidates = async (
  apiKey: string,
  signal?: AbortSignal
): Promise<readonly string[]> => {
  const cached = readCachedModels()
  if (cached) return cached
  return discoverFlashModels(apiKey, signal)
}
