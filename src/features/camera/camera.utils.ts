import { env } from '../../core/env'
import { CAMERA_STATUS, type CameraPiStatus } from './camera.types'

// Tạo địa chỉ kéo luồng HLS mặc định theo mã robot
export const buildDefaultHlsUrl = (botId: string): string => {
  const base = env.hlsBaseUrl.replace(/\/+$/, '')
  return `${base}/hls/${botId}/index.m3u8`
}

// Tạo địa chỉ đẩy luồng RTSP mặc định theo mã robot
export const buildDefaultRtspUrl = (botId: string): string => {
  const base = env.rtspBaseUrl.replace(/\/+$/, '')
  return `${base}/${botId}`
}

// Bóc tách trạng thái bật/tắt camera từ gói tin phản hồi MQTT của robot
export const parseCameraStatusPayload = (raw: string): CameraPiStatus | null => {
  const match = /^cam=(.*)$/i.exec(raw.trim())
  if (!match || match[1] === undefined) return null
  const state = match[1].trim().toLowerCase()
  if (state === CAMERA_STATUS.ON) return CAMERA_STATUS.ON
  if (state === CAMERA_STATUS.OFF) return CAMERA_STATUS.OFF
  return CAMERA_STATUS.UNKNOWN
}
