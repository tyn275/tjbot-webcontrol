import { buildCommand } from '../../services/mqtt/command'
import {
  DEFAULT_MIC_LANGUAGE,
  MIC_POWER_STATE,
  type MicLanguage,
  type MicPowerState,
} from './mic.types'

// Các hàm khởi tạo chuỗi lệnh MQTT cho phân hệ Microphone thông qua buildCommand

// Tạo lệnh thu âm và nói nhại lại qua loa robot
export const buildRecordCommand = (state: MicPowerState, timeout = 5): string => {
  return state === MIC_POWER_STATE.ON
    ? buildCommand('Record', state, timeout)
    : buildCommand('Record', state)
}

// Tạo lệnh lắng nghe và nhận diện giọng nói AI chuyển đổi thành văn bản
export const buildListenCommand = (
  state: MicPowerState,
  timeout = 5,
  lang: MicLanguage = DEFAULT_MIC_LANGUAGE
): string => {
  return state === MIC_POWER_STATE.ON
    ? buildCommand('Listen', state, timeout, lang)
    : buildCommand('Listen', state)
}
