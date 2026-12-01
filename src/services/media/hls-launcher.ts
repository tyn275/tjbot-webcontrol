import type { MutableRefObject } from 'react'
import type Hls from 'hls.js'
import type { TFunction } from 'i18next'
import { logErrorMessage } from '../logger/log.service'
import type { CleanupFn } from '../mqtt/status-watcher'
import {
  HLS_OPTIONS,
  attachVideoReadyWatcher,
  createInitialPlayerState,
  handleHlsFatalError,
  resetVideoElement,
  safePlayVideo,
  type HlsPlayerState,
} from './hls-config'

export interface StartStreamOpts {
  readonly streamUrl: string
  readonly onAbort: () => void
  readonly onPlaying: () => void
  readonly t: TFunction
}

interface LaunchParams {
  readonly video: HTMLVideoElement
  readonly stateRef: MutableRefObject<HlsPlayerState>
  readonly streamUrl: string
  readonly onAbort: () => void
  readonly t: TFunction
}

const attachHlsStream = (params: LaunchParams, HlsLib: typeof Hls): Hls => {
  const { video, stateRef, streamUrl, onAbort, t } = params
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

const bindMediaEngine = (params: LaunchParams, owner: HlsPlayerState, HlsLib: typeof Hls): void => {
  if (HlsLib.isSupported()) {
    owner.hls = attachHlsStream(params, HlsLib)
    return
  }
  if (params.video.canPlayType('application/vnd.apple.mpegurl')) {
    owner.safariCleanup = attachSafariStream(params.video, params.streamUrl)
    return
  }
  params.onAbort()
}

const launchStream = async (params: LaunchParams): Promise<void> => {
  const owner = params.stateRef.current
  const isStale = () => params.stateRef.current !== owner
  try {
    const { default: HlsLib } = await import('hls.js')
    if (!isStale()) bindMediaEngine(params, owner, HlsLib)
  } catch {
    if (isStale()) return
    logErrorMessage(params.t('logHlsNetworkError'))
    params.onAbort()
  }
}

// Dọn toàn bộ tài nguyên hls.js, listener video và bộ hẹn giờ thử lại
export const clearPlayerState = (
  video: HTMLVideoElement | null,
  stateRef: MutableRefObject<HlsPlayerState>
): void => {
  const state = stateRef.current
  if (state.retryTimer) clearTimeout(state.retryTimer)
  state.videoCleanup?.()
  state.hls?.destroy()
  state.safariCleanup?.()
  stateRef.current = createInitialPlayerState()
  resetVideoElement(video)
}

// Khởi chạy phiên phát HLS mới kèm theo dõi khung hình thật trên thẻ video
export const startStreamPlayback = (
  video: HTMLVideoElement | null,
  stateRef: MutableRefObject<HlsPlayerState>,
  opts: StartStreamOpts
): void => {
  clearPlayerState(video, stateRef)
  if (!video) return
  stateRef.current.activeUrl = opts.streamUrl
  stateRef.current.videoCleanup = attachVideoReadyWatcher(video, opts.onPlaying)
  void launchStream({
    video,
    stateRef,
    streamUrl: opts.streamUrl,
    onAbort: opts.onAbort,
    t: opts.t,
  })
}
