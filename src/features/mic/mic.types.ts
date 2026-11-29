// Các định nghĩa kiểu dữ liệu và hằng số chuẩn cho phân hệ Microphone
export const MIC_POWER_STATE = {
  ON: 'on',
  OFF: 'off',
} as const

export type MicPowerState = (typeof MIC_POWER_STATE)[keyof typeof MIC_POWER_STATE]

export const MIC_LANGUAGE = {
  VI: 'vi-VN',
  EN: 'en-US',
  JA: 'ja-JP',
} as const

export type MicLanguage = (typeof MIC_LANGUAGE)[keyof typeof MIC_LANGUAGE]

export const DEFAULT_MIC_LANGUAGE: MicLanguage = MIC_LANGUAGE.VI

export interface MicLanguageOption {
  readonly value: MicLanguage
  readonly labelKey: string
}

// Danh sách các ngôn ngữ nhận diện giọng nói hỗ trợ trên robot
export const MIC_LANGUAGES: readonly MicLanguageOption[] = [
  { value: MIC_LANGUAGE.VI, labelKey: 'mic.langVi' },
  { value: MIC_LANGUAGE.EN, labelKey: 'mic.langEn' },
  { value: MIC_LANGUAGE.JA, labelKey: 'mic.langJa' },
] as const

export interface RecordCommandParams {
  readonly state: MicPowerState
  readonly timeout?: number
}

export interface ListenCommandParams {
  readonly state: MicPowerState
  readonly timeout?: number
  readonly lang?: MicLanguage
}
