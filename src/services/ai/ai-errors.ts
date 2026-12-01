// Mã lỗi có kiểu của dịch vụ AI, tầng giao diện tự ánh xạ sang thông điệp đa ngôn ngữ
export type AiErrorCode =
  | 'MODEL_DISCOVERY_FAILED'
  | 'NO_FLASH_MODEL'
  | 'REQUEST_FAILED'
  | 'EMPTY_RESPONSE'
  | 'INVALID_RESPONSE'

// Lỗi dịch vụ AI chỉ mang mã lỗi và mã HTTP, không chứa chuỗi hiển thị
export class AiServiceError extends Error {
  readonly code: AiErrorCode
  readonly status?: number

  constructor(code: AiErrorCode, status?: number) {
    super(code)
    this.name = 'AiServiceError'
    this.code = code
    this.status = status
  }
}

// Nhận diện lỗi phát sinh từ dịch vụ AI
export const isAiServiceError = (err: unknown): err is AiServiceError =>
  err instanceof AiServiceError
