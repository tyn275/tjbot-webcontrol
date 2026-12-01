import type { MutableRefObject } from 'react'
import { startMqttStatusWatcher, type CleanupFn } from '../mqtt/status-watcher'
import { parseCameraStatusPayload, type CameraPiStatus } from './camera-status'

// Camera cần thời gian áp dụng cấu hình trước khi luồng HLS sẵn sàng.
export const CAMERA_STREAM_TIMING = {
  START_DELAY_MS: 150,
  PLAYER_WARMUP_MS: 2000,
  STATUS_TIMEOUT_MS: 6000,
} as const

// Mỗi phiên giữ riêng bộ hẹn giờ và đăng ký trạng thái của robot.
export interface CameraTimers {
  startTimer: ReturnType<typeof setTimeout> | null
  playerTimer: ReturnType<typeof setTimeout> | null
  readyTimer?: ReturnType<typeof setTimeout> | null
  watcher: CleanupFn | null
}

// Hủy cả chuỗi khởi động và yêu cầu kiểm tra còn chờ.
export const clearCameraTimers = (ref: MutableRefObject<CameraTimers>): void => {
  if (ref.current.startTimer) clearTimeout(ref.current.startTimer)
  if (ref.current.playerTimer) clearTimeout(ref.current.playerTimer)
  if (ref.current.readyTimer) clearTimeout(ref.current.readyTimer)
  ref.current.watcher?.()
  ref.current = { startTimer: null, playerTimer: null, readyTimer: null, watcher: null }
}

// Chỉ nhận phản hồi camera của robot đang được kiểm tra.
export const watchCameraCheck = (
  botId: string,
  onStatus: (status: CameraPiStatus) => void,
  onTimeout: () => void
): CleanupFn =>
  startMqttStatusWatcher({
    botId,
    timeoutMs: CAMERA_STREAM_TIMING.STATUS_TIMEOUT_MS,
    matcher: (payload) => parseCameraStatusPayload(payload) !== null,
    onMatch: (payload) => onStatus(parseCameraStatusPayload(payload) ?? 'unknown'),
    onTimeout,
  })
