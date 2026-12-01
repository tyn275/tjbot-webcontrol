import { env } from '../../core/env'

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
