import { isCjkText } from '../../core/hardware-limits'
import {
  countWords,
  estimateTtsDurationMs,
  isPlaybackFinishedMessage,
  watchAudioPlayback,
} from '../../services/audio/tts-timing'

export {
  isCjkText,
  countWords,
  estimateTtsDurationMs,
  isPlaybackFinishedMessage,
  watchAudioPlayback,
}

// Bảng ánh xạ thời lượng ước tính cho từng file âm thanh có sẵn (đơn vị mili-giây)
export const AUDIO_FILE_DURATIONS: Record<string, number> = {
  'hello.mp3': 2500,
  'bye.mp3': 2500,
  'giongnoivbee.mp3': 7000,
  'truongcntt.dhbkhn.mp3': 8500,
}

// Lấy thời lượng ước tính của file âm thanh theo tên file
export const getAudioFileDurationMs = (filename: string): number => {
  return AUDIO_FILE_DURATIONS[filename] ?? 3000
}
