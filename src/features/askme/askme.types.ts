// Định nghĩa kiểu dữ liệu tin nhắn, cấu hình và trạng thái cho phân hệ AskMe
export type ChatSource = 'text' | 'mic' | 'gesture'

export type ChatRole = 'user' | 'ai' | 'system'

export interface AssistantNotice {
  readonly i18nKey: string
  readonly i18nParams?: Readonly<Record<string, string | number>>
}

export interface ChatMessage {
  readonly id: number
  readonly role: ChatRole
  readonly source: ChatSource
  readonly text?: string
  readonly i18nKey?: string
  readonly i18nParams?: Readonly<Record<string, string | number>>
  readonly imageDataUrl?: string
  readonly hadImage?: boolean
  readonly contextText?: string
  readonly inContext: boolean
  readonly isPending: boolean
}

export interface AskMeTtsParams {
  readonly text: string
  readonly lang?: string
  readonly voice?: string
  readonly service?: string
}

export interface AskMeListenParams {
  readonly state: 'on' | 'off'
  readonly timeoutSec?: number
  readonly lang?: string
}

export interface AskMeKeyState {
  readonly apiKey: string
  readonly hasKey: boolean
  readonly saveKey: (newKey: string) => boolean
  readonly clearKey: () => void
}

export interface VisionPromptPayload {
  readonly prompt: string
  readonly imageBase64: string
}

export const ASKME_LIMITS = {
  MAX_MESSAGES: 50,
  MAX_IMAGE_MESSAGES: 10,
  MAX_CONTEXT_MESSAGES: 12,
  LISTEN_TIMEOUT_SEC: 6,
  LISTEN_GRACE_MS: 4000,
} as const

export const ASKME_DEFAULTS = {
  TTS_LANG: 'vi',
  TTS_VOICE: 'vi-VN-Standard-A',
  TTS_SERVICE: 'Google',
  LISTEN_LANG: 'vi-VN',
} as const
