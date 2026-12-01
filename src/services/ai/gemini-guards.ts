import type {
  GeminiCandidate,
  GeminiGenerateResponse,
  GeminiModelItem,
  GeminiModelListResponse,
  GeminiPart,
} from './ai.types'

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

const isOptionalString = (v: unknown): boolean => v === undefined || typeof v === 'string'

const isStringArray = (v: unknown): boolean =>
  Array.isArray(v) && v.every((x) => typeof x === 'string')

const isGeminiModelItem = (v: unknown): v is GeminiModelItem => {
  if (!isRecord(v) || typeof v.name !== 'string') return false
  const methods = v.supportedGenerationMethods
  return methods === undefined || isStringArray(methods)
}

const isOptionalInlineData = (v: unknown): boolean =>
  v === undefined || (isRecord(v) && typeof v.mimeType === 'string' && typeof v.data === 'string')

const isGeminiPart = (v: unknown): v is GeminiPart =>
  isRecord(v) && isOptionalString(v.text) && isOptionalInlineData(v.inlineData)

const isGeminiCandidate = (v: unknown): v is GeminiCandidate => {
  if (!isRecord(v)) return false
  if (v.content === undefined) return true
  if (!isRecord(v.content) || !isOptionalString(v.content.role)) return false
  const parts = v.content.parts
  return parts === undefined || (Array.isArray(parts) && parts.every(isGeminiPart))
}

// Xác thực cấu trúc danh sách model trả về từ Gemini API trước khi sử dụng
export const isGeminiModelListResponse = (raw: unknown): raw is GeminiModelListResponse => {
  if (!isRecord(raw)) return false
  if (raw.models === undefined) return true
  return Array.isArray(raw.models) && raw.models.every(isGeminiModelItem)
}

// Xác thực cấu trúc phản hồi sinh nội dung trả về từ Gemini API trước khi sử dụng
export const isGeminiGenerateResponse = (raw: unknown): raw is GeminiGenerateResponse => {
  if (!isRecord(raw)) return false
  if (raw.candidates === undefined) return true
  return Array.isArray(raw.candidates) && raw.candidates.every(isGeminiCandidate)
}
