import { buildCommand } from '../../services/mqtt/command'
import { GESTURE_CAMERA_RESOLUTION } from './gesture.types'

// Tạo lệnh kiểm tra trạng thái bật hoặc tắt camera trên Raspberry Pi
export const buildGestureCheckCameraCommand = (): string => buildCommand('CheckCamera')

// Tạo lệnh cấu hình đường dẫn đẩy luồng RTSP cho camera TJBot
export const buildGestureStreamServerCommand = (rtspUrl: string): string =>
  buildCommand('SetStreamingServer', rtspUrl)

// Tạo lệnh bật hoặc tắt camera vật lý với độ phân giải cố định phục vụ nhận diện
export const buildGestureCameraCommand = (state: 'on' | 'off'): string => {
  return state === 'on'
    ? buildCommand('Camera', 'on', GESTURE_CAMERA_RESOLUTION)
    : buildCommand('Camera', 'off')
}
