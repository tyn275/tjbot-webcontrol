import { useRef, useCallback, useEffect, type MutableRefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { createInitialPlayerState, type HlsPlayerState } from '../services/media/hls-config'
import { clearPlayerState, startStreamPlayback } from '../services/media/hls-launcher'

export interface UseHlsPlayerOptions {
  readonly onVideoPlaying?: () => void
  readonly onPlaybackError?: () => void
}

const useCallbacksReader = (options?: UseHlsPlayerOptions) => {
  const callbacksRef = useRef<UseHlsPlayerOptions | undefined>(options)
  useEffect(() => {
    callbacksRef.current = options
  })
  return useCallback(() => callbacksRef.current, [])
}

const useStopHandlers = (
  videoRef: MutableRefObject<HTMLVideoElement | null>,
  stateRef: MutableRefObject<HlsPlayerState>,
  getCallbacks: () => UseHlsPlayerOptions | undefined
) => {
  const stopPlayer = useCallback(
    () => clearPlayerState(videoRef.current, stateRef),
    [videoRef, stateRef]
  )
  const handleAbort = useCallback(() => {
    stopPlayer()
    getCallbacks()?.onPlaybackError?.()
  }, [stopPlayer, getCallbacks])
  return { stopPlayer, handleAbort }
}

// Hook quản lý vòng đời trình phát HLS và giải phóng hoàn toàn khi rời trang
export const useHlsPlayer = (options?: UseHlsPlayerOptions) => {
  const { t } = useTranslation()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const stateRef = useRef<HlsPlayerState>(createInitialPlayerState())
  const getCallbacks = useCallbacksReader(options)
  const { stopPlayer, handleAbort } = useStopHandlers(videoRef, stateRef, getCallbacks)
  const startPlayer = useCallback(
    (streamUrl: string) =>
      startStreamPlayback(videoRef.current, stateRef, {
        streamUrl,
        onAbort: handleAbort,
        onPlaying: () => getCallbacks()?.onVideoPlaying?.(),
        t,
      }),
    [handleAbort, getCallbacks, t]
  )
  const isPlayerActive = useCallback((url: string) => stateRef.current.activeUrl === url, [])
  useEffect(() => () => clearPlayerState(videoRef.current, stateRef), [])
  return { videoRef, startPlayer, stopPlayer, isPlayerActive }
}
