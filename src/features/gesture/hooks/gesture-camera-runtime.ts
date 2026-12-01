import type { MutableRefObject } from 'react'
import { useHlsPlayer } from '../../../hooks/useHlsPlayer'
import type { CameraPiStatus } from '../../../services/media/camera-status'
import {
  CAMERA_STREAM_TIMING,
  clearCameraTimers,
  watchCameraCheck,
  type CameraTimers,
} from '../../../services/media/camera-session'
import { dispatchRobotCommand, isMqttConnected } from '../../../services/mqtt/mqtt-client'
import {
  buildGestureCameraCommand,
  buildGestureCheckCameraCommand,
  buildGestureStreamServerCommand,
} from '../gesture.commands'
import type { GestureNotice, GestureNoticeKey, GestureStreamStatus } from '../gesture.types'

export const STREAM_READY_TIMEOUT_MS = 12000

export interface GestureCameraControlOpts {
  readonly botId: string
  readonly isConnected: boolean
  readonly enabled: boolean
  readonly onDisableRequest: () => void
  readonly onNotice: (notice: GestureNotice) => void
}

export interface CameraRuntime {
  readonly botId: string
  readonly hlsUrl: string
  readonly rtspUrl: string
  readonly timersRef: MutableRefObject<CameraTimers>
  readonly ownsRef: MutableRefObject<boolean>
  readonly statusRef: MutableRefObject<GestureStreamStatus>
  readonly player: ReturnType<typeof useHlsPlayer>
  readonly setStatus: (s: GestureStreamStatus) => void
  readonly optsRef: MutableRefObject<GestureCameraControlOpts>
}

const updateStatus = (rt: CameraRuntime, next: GestureStreamStatus): void => {
  rt.statusRef.current = next
  rt.setStatus(next)
}

const hasPlayableFrame = (video: HTMLVideoElement | null): boolean =>
  Boolean(video && !video.paused && video.readyState >= 2 && video.videoWidth > 0)

const clearReadyTimer = (ref: MutableRefObject<CameraTimers>): void => {
  if (!ref.current.readyTimer) return
  clearTimeout(ref.current.readyTimer)
  ref.current.readyTimer = null
}

// Dừng toàn bộ bộ đếm, trình phát HLS và trả camera về trạng thái nghỉ
export const teardownCamera = (rt: CameraRuntime, nextStatus: GestureStreamStatus): void => {
  const shouldPowerOff = rt.ownsRef.current
  rt.ownsRef.current = false
  clearCameraTimers(rt.timersRef)
  rt.player.stopPlayer()
  updateStatus(rt, nextStatus)
  if (shouldPowerOff && isMqttConnected()) {
    dispatchRobotCommand(rt.botId, buildGestureCameraCommand('off'), true)
  }
}

// Chuyển luồng sang trạng thái lỗi một lần duy nhất khi hết hạn hoặc HLS thất bại
export const failCameraStream = (rt: CameraRuntime, noticeKey: GestureNoticeKey): void => {
  const current = rt.statusRef.current
  if (!rt.optsRef.current.enabled || !rt.optsRef.current.isConnected) return
  if (current === 'error' || current === 'idle' || current === 'offline') return
  teardownCamera(rt, 'error')
  rt.optsRef.current.onNotice({ key: noticeKey })
}

// Chỉ bật trạng thái LIVE khi phần tử video đã nhận và giải mã được khung hình thật
export const markCameraPlaying = (rt: CameraRuntime): void => {
  if (!rt.optsRef.current.enabled || !rt.optsRef.current.isConnected) return
  if (rt.statusRef.current !== 'starting') return
  clearReadyTimer(rt.timersRef)
  updateStatus(rt, 'live')
}

const scheduleReadyTimeout = (rt: CameraRuntime): void => {
  clearReadyTimer(rt.timersRef)
  rt.timersRef.current.readyTimer = setTimeout(() => {
    rt.timersRef.current.readyTimer = null
    failCameraStream(rt, 'streamTimeout')
  }, STREAM_READY_TIMEOUT_MS)
}

const scheduleOwnStart = (rt: CameraRuntime): void => {
  rt.ownsRef.current = true
  updateStatus(rt, 'starting')
  scheduleReadyTimeout(rt)
  dispatchRobotCommand(rt.botId, buildGestureStreamServerCommand(rt.rtspUrl), isMqttConnected())
  rt.timersRef.current.startTimer = setTimeout(() => {
    rt.timersRef.current.startTimer = null
    if (!dispatchRobotCommand(rt.botId, buildGestureCameraCommand('on'), isMqttConnected())) {
      teardownCamera(rt, 'offline')
    }
  }, CAMERA_STREAM_TIMING.START_DELAY_MS)
  rt.timersRef.current.playerTimer = setTimeout(() => {
    rt.timersRef.current.playerTimer = null
    rt.player.startPlayer(rt.hlsUrl)
  }, CAMERA_STREAM_TIMING.PLAYER_WARMUP_MS)
}

const startExistingStream = (rt: CameraRuntime): void => {
  rt.ownsRef.current = false
  if (rt.player.isPlayerActive(rt.hlsUrl) && hasPlayableFrame(rt.player.videoRef.current)) {
    updateStatus(rt, 'live')
    return
  }
  updateStatus(rt, 'starting')
  scheduleReadyTimeout(rt)
  rt.player.startPlayer(rt.hlsUrl)
}

const handleCameraUnknown = (rt: CameraRuntime): void => {
  teardownCamera(rt, 'unknown')
  rt.optsRef.current.onNotice({ key: 'cameraUnknown' })
  rt.optsRef.current.onDisableRequest()
}

const applyPiStatus = (rt: CameraRuntime, status: CameraPiStatus): void => {
  if (status === 'on') return startExistingStream(rt)
  if (status === 'off') return scheduleOwnStart(rt)
  handleCameraUnknown(rt)
}

// Kiểm tra trạng thái camera robot qua MQTT rồi điều phối mở luồng HLS an toàn
export const probeAndStartCamera = (rt: CameraRuntime): void => {
  clearCameraTimers(rt.timersRef)
  updateStatus(rt, 'checking')
  if (!dispatchRobotCommand(rt.botId, buildGestureCheckCameraCommand(), isMqttConnected())) {
    updateStatus(rt, 'offline')
    return
  }
  rt.timersRef.current.watcher = watchCameraCheck(
    rt.botId,
    (status) => applyPiStatus(rt, status),
    () => handleCameraUnknown(rt)
  )
}
