// Định nghĩa các kiểu dữ liệu và cấu hình tùy chọn cho phân hệ âm thanh
export const TTS_LANGUAGE = {
  VI: 'vi',
  EN: 'en',
  JA: 'ja',
} as const

export type TtsLanguage = (typeof TTS_LANGUAGE)[keyof typeof TTS_LANGUAGE]

export const TTS_SERVICE = {
  GOOGLE: 'Google',
  FPT: 'FPT',
  VIETTEL: 'Viettel',
} as const

export type TtsService = (typeof TTS_SERVICE)[keyof typeof TTS_SERVICE]

export interface VoiceOption {
  readonly labelKey: string
  readonly value: string
}

export interface AudioFileOption {
  readonly value: string
  readonly labelKey: string
}

export interface LanguageOption {
  readonly value: TtsLanguage
  readonly labelKey: string
}

// Danh mục file âm thanh có sẵn tích hợp trên bộ nhớ của robot
export const AUDIO_FILES: readonly AudioFileOption[] = [
  { value: 'hello.mp3', labelKey: 'audio.fileHello' },
  { value: 'bye.mp3', labelKey: 'audio.fileBye' },
  { value: 'giongnoivbee.mp3', labelKey: 'audio.fileVbee' },
  { value: 'truongcntt.dhbkhn.mp3', labelKey: 'audio.fileAboutUs' },
] as const

// Danh sách ngôn ngữ được hỗ trợ chuyển đổi văn bản thành giọng nói
export const LANGUAGES: readonly LanguageOption[] = [
  { value: TTS_LANGUAGE.VI, labelKey: 'audio.langVi' },
  { value: TTS_LANGUAGE.EN, labelKey: 'audio.langEn' },
  { value: TTS_LANGUAGE.JA, labelKey: 'audio.langJa' },
] as const

// Danh mục các nhà cung cấp dịch vụ tổng hợp giọng nói
export const SERVICES: readonly TtsService[] = [
  TTS_SERVICE.GOOGLE,
  TTS_SERVICE.FPT,
  TTS_SERVICE.VIETTEL,
] as const

// Lưu ý tích hợp: Khi phía robot Raspberry Pi hỗ trợ FPT và Viettel TTS,
// bổ sung các cấu hình voice tương ứng vào VOICE_DATA bên dưới (ví dụ: fpt-nam-bac, viettel-nu-nam)
// Danh sách các giọng đọc chi tiết theo từng quốc gia
export const VOICE_DATA: Record<TtsLanguage, readonly VoiceOption[]> = {
  [TTS_LANGUAGE.VI]: [
    { labelKey: 'audio.voiceViA', value: 'vi-VN-Standard-A' },
    { labelKey: 'audio.voiceViB', value: 'vi-VN-Standard-B' },
    { labelKey: 'audio.voiceViC', value: 'vi-VN-Standard-C' },
  ],
  [TTS_LANGUAGE.EN]: [
    { labelKey: 'audio.voiceEnA', value: 'en-US-Standard-A' },
    { labelKey: 'audio.voiceEnB', value: 'en-US-Standard-B' },
  ],
  [TTS_LANGUAGE.JA]: [{ labelKey: 'audio.voiceJaA', value: 'ja-JP-Standard-A' }],
} as const
