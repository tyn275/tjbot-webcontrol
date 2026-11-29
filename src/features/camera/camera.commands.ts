import { buildCommand } from '../../services/mqtt/command'
import { CAMERA_STATUS, type CameraPowerState, type CameraResolution } from './camera.types'

// Tạo lệnh cấu hình địa chỉ máy chủ đẩy luồng RTSP cho Raspberry Pi
export const buildSetStreamingServerCommand = (url: string): string => {
  return buildCommand('SetStreamingServer', url)
}

// Tạo lệnh đồng bộ đường dẫn xem luồng HLS của trình phát video
export const buildSetVideoStreamCommand = (url: string): string => {
  return buildCommand('SetVideoStream', url)
}

// Tạo lệnh bật hoặc tắt phần cứng camera kèm cấu hình độ phân giải
export const buildCameraCommand = (
  state: CameraPowerState,
  resolution?: CameraResolution
): string => {
  return state === CAMERA_STATUS.ON && resolution
    ? buildCommand('Camera', state, resolution)
    : buildCommand('Camera', state)
}

// Tạo lệnh truy vấn trạng thái hoạt động hiện tại của camera trên robot
export const buildCheckCameraCommand = (): string => {
  return buildCommand('CheckCamera')
}
