import { useState, useEffect, useRef } from 'react'
import { useHlsPlayer } from '../../../hooks/useHlsPlayer'
import type { CameraTimers } from '../../../services/media/camera-session'
import { buildDefaultHlsUrl, buildDefaultRtspUrl } from '../../../services/media/stream-urls'
import type { GestureStreamStatus } from '../gesture.types'
import {
  failCameraStream,
  markCameraPlaying,
  probeAndStartCamera,
  teardownCamera,
  type CameraRuntime,
  type GestureCameraControlOpts,
} from './gesture-camera-runtime'

export type UseGestureCameraOptions = GestureCameraControlOpts

const useRuntimeRefs = (opts: UseGestureCameraOptions) => {
  const [status, setStatus] = useState<GestureStreamStatus>('idle')
  const statusRef = useRef<GestureStreamStatus>('idle')
  const timersRef = useRef<CameraTimers>({ startTimer: null, playerTimer: null, watcher: null })
  const ownsRef = useRef(false)
  const optsRef = useRef(opts)
  optsRef.current = opts
  return { status, setStatus, statusRef, timersRef, ownsRef, optsRef }
}

const useCameraRuntime = (opts: UseGestureCameraOptions) => {
  const { status, ...refs } = useRuntimeRefs(opts)
  const rtRef = useRef<CameraRuntime>(null as unknown as CameraRuntime)
  const player = useHlsPlayer({
    onVideoPlaying: () => markCameraPlaying(rtRef.current),
    onPlaybackError: () => failCameraStream(rtRef.current, 'streamFailed'),
  })
  rtRef.current = {
    botId: opts.botId,
    hlsUrl: buildDefaultHlsUrl(opts.botId),
    rtspUrl: buildDefaultRtspUrl(opts.botId),
    player,
    ...refs,
  }
  return { videoRef: player.videoRef, status, rtRef }
}

// Hook quản lý vòng đời sở hữu camera robot và đồng bộ luồng HLS không xung đột Phòng tập
export const useGestureCamera = (opts: UseGestureCameraOptions) => {
  const { videoRef, status, rtRef } = useCameraRuntime(opts)

  useEffect(() => {
    const rt = rtRef.current
    if (!opts.enabled || !opts.isConnected) {
      teardownCamera(rt, opts.enabled ? 'offline' : 'idle')
      return
    }
    probeAndStartCamera(rt)
    return () => teardownCamera(rt, 'idle')
  }, [opts.enabled, opts.isConnected, opts.botId, rtRef])

  return { videoRef, streamStatus: status, isStreaming: status === 'live' }
}
