import { buildCommand } from '../../services/mqtt/command'
import {
  ASKME_DEFAULTS,
  ASKME_LIMITS,
  type AskMeListenParams,
  type AskMeTtsParams,
} from './askme.types'

// Tạo lệnh đọc văn bản bằng giọng nói (TTS) phát qua loa robot thông qua buildCommand
export const buildAskMeTtsCommand = (params: AskMeTtsParams): string => {
  const lang = params.lang ?? ASKME_DEFAULTS.TTS_LANG
  const voice = params.voice ?? ASKME_DEFAULTS.TTS_VOICE
  const service = params.service ?? ASKME_DEFAULTS.TTS_SERVICE
  return buildCommand('TextToSpeak', params.text, lang, voice, service)
}

// Tạo lệnh bật hoặc tắt chế độ lắng nghe nhận diện giọng nói trên micro robot
export const buildAskMeListenCommand = (params: AskMeListenParams): string => {
  if (params.state === 'off') return buildCommand('Listen', 'off')
  const timeout = params.timeoutSec ?? ASKME_LIMITS.LISTEN_TIMEOUT_SEC
  const lang = params.lang ?? ASKME_DEFAULTS.LISTEN_LANG
  return buildCommand('Listen', 'on', timeout, lang)
}

// Tạo lệnh ngắt âm thanh khẩn cấp đang phát trên loa robot
export const buildAskMeSilentCommand = (): string => {
  return buildCommand('Silent')
}
