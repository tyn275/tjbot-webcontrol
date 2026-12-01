import { AiServiceError, isAiServiceError } from './ai-errors'
import type { AiRequest, AiResponse, GeminiGenerateResponse } from './ai.types'
import { isGeminiGenerateResponse } from './gemini-guards'
import { getFlashModelCandidates } from './gemini-models'
import {
  buildGeminiEndpoint,
  buildGeminiHeaders,
  buildGeminiPayload,
  type GeminiPayload,
} from './gemini-request'

interface CallApiOptions {
  readonly apiKey: string
  readonly model: string
  readonly payload: GeminiPayload
  readonly signal?: AbortSignal
}

interface ExecOptions {
  readonly apiKey: string
  readonly model: string
  readonly request: AiRequest
  readonly signal?: AbortSignal
}

const callGeminiApi = async (opts: CallApiOptions): Promise<GeminiGenerateResponse> => {
  const resp = await fetch(buildGeminiEndpoint(opts.model), {
    method: 'POST',
    headers: buildGeminiHeaders(opts.apiKey),
    body: JSON.stringify(opts.payload),
    signal: opts.signal,
  })
  if (!resp.ok) throw new AiServiceError('REQUEST_FAILED', resp.status)
  const raw: unknown = await resp.json()
  if (!isGeminiGenerateResponse(raw)) throw new AiServiceError('INVALID_RESPONSE')
  return raw
}

const stripThoughtTags = (text?: string): string => {
  if (!text) return ''
  return text.replace(/<thought>[\s\S]*?<\/thought>/gi, '').trim()
}

const extractCandidateText = (raw: GeminiGenerateResponse): string => {
  const candidate = raw.candidates?.[0]
  if (!candidate) throw new AiServiceError('EMPTY_RESPONSE')
  const textPart = candidate.content?.parts?.find((p) => Boolean(p.text))
  const text = stripThoughtTags(textPart?.text)
  if (!text) throw new AiServiceError('EMPTY_RESPONSE')
  return text
}

const isHttpStatus = (err: unknown, statuses: readonly number[]): boolean =>
  isAiServiceError(err) && err.status !== undefined && statuses.includes(err.status)

const shouldRetryWithoutThinking = (err: unknown, usedThinkingZero: boolean): boolean => {
  return usedThinkingZero && isHttpStatus(err, [400])
}

const isFatalError = (err: unknown): boolean => {
  if (err instanceof DOMException && err.name === 'AbortError') return true
  return isHttpStatus(err, [401, 403])
}

const executeSingleModel = async (opts: ExecOptions): Promise<GeminiGenerateResponse> => {
  const useThinkingZero = opts.model.includes('2.5')
  const payload = buildGeminiPayload(opts.request, useThinkingZero)
  try {
    return await callGeminiApi({ ...opts, payload })
  } catch (err) {
    if (!shouldRetryWithoutThinking(err, useThinkingZero)) throw err
    const fallback = buildGeminiPayload(opts.request, false)
    return await callGeminiApi({ ...opts, payload: fallback })
  }
}

const tryFailoverModels = async (
  candidates: readonly string[],
  baseOpts: Omit<ExecOptions, 'model'>
): Promise<{ raw: GeminiGenerateResponse; modelUsed: string }> => {
  let lastError: unknown = new AiServiceError('NO_FLASH_MODEL')
  for (const model of candidates) {
    try {
      const raw = await executeSingleModel({ ...baseOpts, model })
      return { raw, modelUsed: model }
    } catch (err) {
      if (isFatalError(err)) throw err
      lastError = err
    }
  }
  throw lastError
}

// Gọi API Gemini Flash kèm cơ chế dự phòng giữa các model Flash và chỉ dẫn TJBot
export const generateContent = async (
  apiKey: string,
  request: AiRequest,
  signal?: AbortSignal
): Promise<AiResponse> => {
  const candidates = await getFlashModelCandidates(apiKey, signal)
  const start = Date.now()
  const { raw, modelUsed } = await tryFailoverModels(candidates, { apiKey, request, signal })
  const text = extractCandidateText(raw)
  return { text, modelUsed, latencyMs: Date.now() - start }
}
