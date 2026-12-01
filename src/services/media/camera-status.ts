export type CameraPiStatus = 'on' | 'off' | 'unknown'

const CAM_ON = 'on'
const CAM_OFF = 'off'
const CAM_UNKNOWN = 'unknown'

// Bóc tách trạng thái bật hoặc tắt camera từ gói tin phản hồi MQTT của robot
export const parseCameraStatusPayload = (raw: string): CameraPiStatus | null => {
  const match = /^cam=(.*)$/i.exec(raw.trim())
  if (!match || match[1] === undefined) return null
  const state = match[1].trim().toLowerCase()
  if (state === CAM_ON) return CAM_ON
  if (state === CAM_OFF) return CAM_OFF
  return CAM_UNKNOWN
}
