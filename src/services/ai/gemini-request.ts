import type { AiImageContent, AiMessage, AiRequest, GeminiPart } from './ai.types'
import { buildSystemInstruction } from './tjbot-knowledge'

export interface GeminiContentTurn {
  readonly role: 'user' | 'model'
  readonly parts: readonly GeminiPart[]
}

export interface GeminiPayload {
  readonly systemInstruction?: {
    readonly parts: readonly GeminiPart[]
  }
  readonly contents: readonly GeminiContentTurn[]
  readonly generationConfig: {
    readonly maxOutputTokens: number
    readonly thinkingConfig?: {
      readonly thinkingBudget: number
    }
  }
}

const MAX_RECENT_MESSAGES = 12

// Dựng đường dẫn gọi API Gemini dựa trên tên model
export const buildGeminiEndpoint = (model: string): string => {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
}

// Dựng bộ HTTP header bảo mật truyền khóa API qua header thay vì URL
export const buildGeminiHeaders = (apiKey: string): Record<string, string> => ({
  'Content-Type': 'application/json',
  'x-goog-api-key': apiKey,
})

const buildImagePart = (image: AiImageContent): GeminiPart => ({
  inlineData: { mimeType: image.mimeType, data: image.base64Data },
})

const mapMessagesToTurns = (messages: readonly AiMessage[]): GeminiContentTurn[] => {
  return messages.slice(-MAX_RECENT_MESSAGES).map((msg) => ({
    role: msg.role,
    parts: [{ text: msg.text }],
  }))
}

const attachImageToLastUserTurn = (
  turns: GeminiContentTurn[],
  image?: AiImageContent
): GeminiContentTurn[] => {
  if (!image) return turns
  const imgPart = buildImagePart(image)
  const lastTurn = turns[turns.length - 1]
  if (lastTurn && lastTurn.role === 'user') {
    const updated: GeminiContentTurn = { role: 'user', parts: [imgPart, ...lastTurn.parts] }
    return [...turns.slice(0, -1), updated]
  }
  return [...turns, { role: 'user', parts: [imgPart] }]
}

// Dựng thân yêu cầu JSON gửi lên Gemini hỗ trợ ngữ cảnh nhiều lượt và ảnh ở lượt hiện tại
export const buildGeminiPayload = (request: AiRequest, useThinkingZero: boolean): GeminiPayload => {
  const baseTurns = mapMessagesToTurns(request.messages)
  const contents = attachImageToLastUserTurn(baseTurns, request.image)
  const systemText = buildSystemInstruction()
  return {
    ...(systemText ? { systemInstruction: { parts: [{ text: systemText }] } } : {}),
    contents,
    generationConfig: {
      maxOutputTokens: request.maxTokens ?? 1024,
      ...(useThinkingZero ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
    },
  }
}
