import { useState, useCallback, useEffect, useRef, type MutableRefObject } from 'react'
import { env } from '../../../core/env'
import {
  CAMERA_BADGE_MODE,
  CAMERA_STATUS,
  DEFAULT_CAMERA_RESOLUTION,
  type CameraBadgeMode,
  type CameraResolution,
  type CameraStatusState,
} from '../camera.types'
import { useCameraConfig, type CameraConfigState } from './useCameraConfig'
import { useHlsPlayer } from './useHlsPlayer'
import {
  runCheckStatus,
  runPreviewHls,
  runStartCamera,
  runStopCamera,
  type ActionContext,
  type CameraPlayerApi,
  type CameraTimerBag,
  type CameraTimersApi,
} from './camera-actions'

const createTimerBag = (): CameraTimerBag => ({
  startTimer: null,
  playerTimer: null,
  watcher: null,
})

const clearWatchersOnly = (bagRef: MutableRefObject<CameraTimerBag>): void => {
  const bag = bagRef.current
  bag.watcher?.()
  bag.watcher = null
}

const clearAllBagTimers = (bagRef: MutableRefObject<CameraTimerBag>): void => {
  const bag = bagRef.current
  if (bag.startTimer) {
    clearTimeout(bag.startTimer)
    bag.startTimer = null
  }
  if (bag.playerTimer) {
    clearTimeout(bag.playerTimer)
    bag.playerTimer = null
  }
  clearWatchersOnly(bagRef)
}

const useCameraTimers = (botId: string, stopPlayer: () => void): CameraTimersApi => {
  const bagRef = useRef<CameraTimerBag>(createTimerBag())
  const clearCheckWatchers = useCallback(() => clearWatchersOnly(bagRef), [])
  const clearAllTimers = useCallback(() => clearAllBagTimers(bagRef), [])

  useEffect(() => {
    return () => {
      clearAllTimers()
      stopPlayer()
    }
  }, [botId, clearAllTimers, stopPlayer])

  return { bagRef, clearAllTimers, clearCheckWatchers }
}

const useCameraDisplayState = () => {
  const [resolution, setResolution] = useState<CameraResolution>(DEFAULT_CAMERA_RESOLUTION)
  const [badgeMode, setBadgeMode] = useState<CameraBadgeMode>(CAMERA_BADGE_MODE.OFFLINE)
  const [statusState, setStatusState] = useState<CameraStatusState>(CAMERA_STATUS.IDLE)
  const [commandLog, setCommandLog] = useState('')
  return {
    resolution,
    setResolution,
    badgeMode,
    setBadgeMode,
    statusState,
    setStatusState,
    commandLog,
    setCommandLog,
  }
}

const useResetOnBotChange = (botId: string, reset: () => void): void => {
  const isFirstRef = useRef(true)
  useEffect(() => {
    if (isFirstRef.current) {
      isFirstRef.current = false
      return
    }
    reset()
  }, [botId, reset])
}

const buildActionBindings = (ctx: ActionContext) => ({
  previewHls: () => runPreviewHls(ctx),
  checkStatus: () => runCheckStatus(ctx),
  startCamera: () => runStartCamera(ctx),
  stopCamera: () => runStopCamera(ctx),
})

const useCameraContext = (botId: string, isConnected: boolean, config: CameraConfigState) => {
  const display = useCameraDisplayState()
  const { setBadgeMode, setStatusState, setCommandLog } = display
  const { videoRef, startPlayer, stopPlayer, isPlayerActive } = useHlsPlayer()
  const timers = useCameraTimers(botId, stopPlayer)
  const resetDisplay = useCallback(() => {
    setBadgeMode(CAMERA_BADGE_MODE.OFFLINE)
    setStatusState(CAMERA_STATUS.IDLE)
    setCommandLog('')
  }, [setBadgeMode, setStatusState, setCommandLog])
  useResetOnBotChange(botId, resetDisplay)
  const player: CameraPlayerApi = { startPlayer, stopPlayer, isPlayerActive }
  const ctx: ActionContext = { botId, isConnected, config, display, timers, player }
  return { display, videoRef, ctx }
}

// Hook điều phối toàn bộ lệnh MQTT, luồng HLS và cấu hình phần cứng Camera
export const useCamera = (botId = env.defaultBotId, isConnected = false) => {
  const config = useCameraConfig(botId)
  const { display, videoRef, ctx } = useCameraContext(botId, isConnected, config)

  return {
    botId,
    ...config,
    ...display,
    videoRef,
    isStreaming: display.badgeMode === CAMERA_BADGE_MODE.LIVE,
    ...buildActionBindings(ctx),
  }
}

export type CameraController = ReturnType<typeof useCamera>
