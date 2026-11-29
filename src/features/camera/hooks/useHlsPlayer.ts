import { useRef, useCallback, useEffect, type MutableRefObject } from 'react'
import type Hls from 'hls.js'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { logDirectMessage } from '../../../services/logger/log.service'
import type { CleanupFn } from '../../../services/mqtt/status-watcher'
import {
  HLS_OPTIONS,
  createInitialPlayerState,
  handleHlsFatalError,
  resetVideoElement,
  safePlayVideo,
  type HlsPlayerState,
} from './hls-config'

interface StartStreamParams {
  readonly video: HTMLVideoElement
  readonly stateRef: MutableRefObject<HlsPlayerState>
  readonly streamUrl: string
  readonly onAbort: () => void
  readonly t: TFunction
}

const attachHlsStream = (
  { video, stateRef, streamUrl, onAbort, t }: StartStreamParams,
  HlsLib: typeof Hls
): Hls => {
  const hls = new HlsLib(HLS_OPTIONS)
  hls.loadSource(streamUrl)
  hls.attachMedia(video)
  hls.on(HlsLib.Events.MANIFEST_PARSED, () => {
    stateRef.current.manifestLoaded = true
    safePlayVideo(video)
  })
  hls.on(HlsLib.Events.ERROR, (_event, data) =>
    handleHlsFatalError({ HlsLib, hls, streamUrl, stateRef, onAbort, t }, data)
  )
  return hls
}

const attachSafariStream = (video: HTMLVideoElement, streamUrl: string): CleanupFn => {
  const onLoaded = () => safePlayVideo(video)
  video.src = streamUrl
  video.addEventListener('loadedmetadata', onLoaded)
  return () => video.removeEventListener('loadedmetadata', onLoaded)
}

const launchStream = async (params: StartStreamParams): Promise<void> => {
  try {
    const { default: HlsLib } = await import('hls.js')
    if (params.stateRef.current.activeUrl !== params.streamUrl) return
    if (HlsLib.isSupported()) {
      params.stateRef.current.hls = attachHlsStream(params, HlsLib)
      return
    }
    if (params.video.canPlayType('application/vnd.apple.mpegurl')) {
      params.stateRef.current.safariCleanup = attachSafariStream(params.video, params.streamUrl)
    }
  } catch {
    if (params.stateRef.current.activeUrl !== params.streamUrl) return
    logDirectMessage(params.t('camera.logHlsNetworkError'))
    params.onAbort()
  }
}

const clearPlayerState = (
  video: HTMLVideoElement | null,
  stateRef: MutableRefObject<HlsPlayerState>
): void => {
  const state = stateRef.current
  if (state.retryTimer) clearTimeout(state.retryTimer)
  state.hls?.destroy()
  state.safariCleanup?.()
  stateRef.current = createInitialPlayerState()
  resetVideoElement(video)
}

const startStreamPlayback = (
  video: HTMLVideoElement | null,
  stateRef: MutableRefObject<HlsPlayerState>,
  opts: { readonly streamUrl: string; readonly onAbort: () => void; readonly t: TFunction }
): void => {
  clearPlayerState(video, stateRef)
  if (!video) return
  stateRef.current.activeUrl = opts.streamUrl
  void launchStream({ video, stateRef, ...opts })
}

// Hook quản lý vòng đời trình phát HLS và giải phóng hoàn toàn khi rời trang
export const useHlsPlayer = () => {
  const { t } = useTranslation()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const stateRef = useRef<HlsPlayerState>(createInitialPlayerState())
  const stopPlayer = useCallback(() => clearPlayerState(videoRef.current, stateRef), [])
  const isPlayerActive = useCallback(
    (streamUrl: string) => stateRef.current.activeUrl === streamUrl,
    []
  )
  const startPlayer = useCallback(
    (streamUrl: string) =>
      startStreamPlayback(videoRef.current, stateRef, { streamUrl, onAbort: stopPlayer, t }),
    [stopPlayer, t]
  )

  useEffect(() => () => clearPlayerState(videoRef.current, stateRef), [])
  return { videoRef, startPlayer, stopPlayer, isPlayerActive }
}
