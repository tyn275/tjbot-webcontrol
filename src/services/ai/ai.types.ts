export type AiRole = 'user' | 'model'

export interface AiMessage {
  readonly role: AiRole
  readonly text: string
}

export interface AiImageContent {
  readonly mimeType: 'image/jpeg' | 'image/png'
  readonly base64Data: string
}

export interface AiRequest {
  readonly messages: readonly AiMessage[]
  readonly image?: AiImageContent
  readonly maxTokens?: number
}

export interface AiResponse {
  readonly text: string
  readonly modelUsed: string
  readonly latencyMs: number
}

export interface GeminiModelItem {
  readonly name: string
  readonly supportedGenerationMethods?: readonly string[]
}

export interface GeminiModelListResponse {
  readonly models?: readonly GeminiModelItem[]
}

export interface GeminiPart {
  readonly text?: string
  readonly inlineData?: {
    readonly mimeType: string
    readonly data: string
  }
}

export interface GeminiCandidate {
  readonly content?: {
    readonly parts?: readonly GeminiPart[]
    readonly role?: string
  }
}

export interface GeminiGenerateResponse {
  readonly candidates?: readonly GeminiCandidate[]
}
