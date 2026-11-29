import { useEffect, useRef } from 'react'
import { CAMERA_BADGE_MODE, type CameraBadgeMode } from '../camera.types'
import type { CameraPlayerApi, CameraTimersApi } from './camera-actions'

interface VisibilitySyncParams {
  readonly isActive: boolean
  readonly badgeMode: CameraBadgeMode
  readonly hlsUrl: string
  readonly timers: CameraTimersApi
  readonly player: CameraPlayerApi
}

const resumeIfOnline = (
  url: string,
  isPlayerActive: (target: string) => boolean,
  startPlayer: (target: string) => void
): void => {
  if (url && !isPlayerActive(url)) startPlayer(url)
}

// Dừng nạp luồng HLS khi người dùng chuyển tab khác và tự phát lại khi quay về Phòng tập
export const useTabStreamVisibility = (params: VisibilitySyncParams): void => {
  const wasActiveRef = useRef(params.isActive)
  const { isActive, badgeMode, hlsUrl } = params
  const { clearPlayerTimer } = params.timers
  const { stopPlayer, startPlayer, isPlayerActive } = params.player
  const resumeUrl = badgeMode !== CAMERA_BADGE_MODE.OFFLINE ? hlsUrl : ''

  useEffect(() => {
    if (wasActiveRef.current === isActive) return
    wasActiveRef.current = isActive
    if (!isActive) {
      clearPlayerTimer()
      stopPlayer()
      return
    }
    resumeIfOnline(resumeUrl, isPlayerActive, startPlayer)
  }, [isActive, resumeUrl, clearPlayerTimer, stopPlayer, startPlayer, isPlayerActive])
}
