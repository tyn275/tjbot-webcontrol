import type { MutableRefObject } from 'react'
import { maskSecrets } from '../../../core/secret-mask'
import { dispatchRobotCommand, isMqttConnected } from '../../../services/mqtt/mqtt-client'
import {
  watchCameraCheck,
  type CameraTimers,
  CAMERA_STREAM_TIMING,
} from '../../../services/media/camera-session'
import {
  buildCameraCommand,
  buildCheckCameraCommand,
  buildSetStreamingServerCommand,
  buildSetVideoStreamCommand,
} from '../camera.commands'
import {
  CAMERA_BADGE_MODE,
  CAMERA_STATUS,
  type CameraBadgeMode,
  type CameraPiStatus,
  type CameraResolution,
  type CameraStatusState,
} from '../camera.types'
import type { CameraConfigState } from './useCameraConfig'

export interface CameraDisplayApi {
  readonly resolution: CameraResolution
  readonly setBadgeMode: (mode: CameraBadgeMode) => void
  readonly setStatusState: (state: CameraStatusState) => void
  readonly setCommandLog: (cmd: string) => void
}

export interface CameraTimersApi {
  readonly bagRef: MutableRefObject<CameraTimers>
  readonly clearAllTimers: () => void
  readonly clearCheckWatchers: () => void
  readonly clearPlayerTimer: () => void
}

export interface CameraPlayerApi {
  readonly startPlayer: (url: string) => void
  readonly stopPlayer: () => void
  readonly isPlayerActive: (url: string) => boolean
}

export interface ActionContext {
  readonly botId: string
  readonly isConnected: boolean
  readonly config: CameraConfigState
  readonly display: CameraDisplayApi
  readonly timers: CameraTimersApi
  readonly player: CameraPlayerApi
}

const applyPiStatus = (ctx: ActionContext, state: CameraPiStatus): void => {
  ctx.display.setStatusState(state)
  if (state === CAMERA_STATUS.ON) {
    ctx.display.setBadgeMode(CAMERA_BADGE_MODE.LIVE)
    const hlsUrl = ctx.config.hls.value.trim()
    if (hlsUrl && !ctx.player.isPlayerActive(hlsUrl)) ctx.player.startPlayer(hlsUrl)
    return
  }
  if (state === CAMERA_STATUS.OFF) {
    ctx.timers.clearAllTimers()
    ctx.player.stopPlayer()
    ctx.display.setBadgeMode(CAMERA_BADGE_MODE.OFFLINE)
  }
}

export const runCheckStatus = (ctx: ActionContext): void => {
  const cmd = buildCheckCameraCommand()
  ctx.display.setCommandLog(cmd)
  ctx.timers.clearCheckWatchers()
  if (!dispatchRobotCommand(ctx.botId, cmd, ctx.isConnected)) return
  ctx.display.setStatusState(CAMERA_STATUS.CHECKING)
  ctx.timers.bagRef.current.watcher = watchCameraCheck(
    ctx.botId,
    (status) => applyPiStatus(ctx, status),
    () => ctx.display.setStatusState(CAMERA_STATUS.UNKNOWN)
  )
}

export const runPreviewHls = (ctx: ActionContext): void => {
  if (!ctx.config.hls.validate()) return
  ctx.timers.clearAllTimers()
  const hlsUrl = ctx.config.hls.value.trim()
  const cmd = buildSetVideoStreamCommand(hlsUrl)
  ctx.display.setCommandLog(maskSecrets(cmd))
  if (!dispatchRobotCommand(ctx.botId, cmd, ctx.isConnected)) return
  ctx.display.setBadgeMode(CAMERA_BADGE_MODE.VOD)
  ctx.player.startPlayer(hlsUrl)
}

const dispatchDelayedStart = (ctx: ActionContext): void => {
  const startCmd = buildCameraCommand(CAMERA_STATUS.ON, ctx.display.resolution)
  ctx.display.setCommandLog(startCmd)
  if (!dispatchRobotCommand(ctx.botId, startCmd, isMqttConnected())) {
    ctx.timers.clearAllTimers()
    ctx.display.setBadgeMode(CAMERA_BADGE_MODE.OFFLINE)
    ctx.display.setStatusState(CAMERA_STATUS.OFF)
  }
}

const scheduleCameraSequence = (ctx: ActionContext, hlsUrl: string): void => {
  const bag = ctx.timers.bagRef.current
  bag.startTimer = setTimeout(() => {
    bag.startTimer = null
    dispatchDelayedStart(ctx)
  }, CAMERA_STREAM_TIMING.START_DELAY_MS)
  bag.playerTimer = setTimeout(() => {
    bag.playerTimer = null
    ctx.player.startPlayer(hlsUrl)
  }, CAMERA_STREAM_TIMING.PLAYER_WARMUP_MS)
}

export const runStartCamera = (ctx: ActionContext): void => {
  const validRtsp = ctx.config.rtsp.validate()
  const validHls = ctx.config.hls.validate()
  if (!validRtsp || !validHls) {
    ctx.config.setIsConfigOpen(true)
    return
  }
  ctx.timers.clearAllTimers()
  const srvCmd = buildSetStreamingServerCommand(ctx.config.rtsp.value.trim())
  ctx.display.setCommandLog(maskSecrets(srvCmd))
  if (!dispatchRobotCommand(ctx.botId, srvCmd, ctx.isConnected)) return
  ctx.display.setBadgeMode(CAMERA_BADGE_MODE.LIVE)
  ctx.display.setStatusState(CAMERA_STATUS.IDLE)
  scheduleCameraSequence(ctx, ctx.config.hls.value.trim())
}

export const runStopCamera = (ctx: ActionContext): void => {
  ctx.timers.clearAllTimers()
  const stopCmd = buildCameraCommand(CAMERA_STATUS.OFF)
  ctx.display.setCommandLog(stopCmd)
  dispatchRobotCommand(ctx.botId, stopCmd, ctx.isConnected)
  ctx.player.stopPlayer()
  ctx.display.setBadgeMode(CAMERA_BADGE_MODE.OFFLINE)
  ctx.display.setStatusState(CAMERA_STATUS.OFF)
}
