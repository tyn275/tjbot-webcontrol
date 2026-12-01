import type { MutableRefObject } from 'react'
import type Hls from 'hls.js'
import type { ErrorData, HlsConfig, RetryConfig } from 'hls.js'
import type { TFunction } from 'i18next'
import { logErrorMessage } from '../logger/log.service'
import type { CleanupFn } from '../mqtt/status-watcher'

const MAX_MANIFEST_RETRIES = 15
const MAX_RELOAD_CYCLES = 2
const RELOAD_DELAY_MS = 2000
const MAX_MEDIA_RECOVERIES = 3
const MEDIA_RECOVER_WINDOW_MS = 10000

const MANIFEST_RETRY_POLICY: RetryConfig = {
  maxNumRetry: MAX_MANIFEST_RETRIES,
  retryDelayMs: 1500,
  maxRetryDelayMs: 3000,
  backoff: 'linear',
  shouldRetry: (_cfg, retryCount) => retryCount < MAX_MANIFEST_RETRIES,
}

const MANIFEST_LOAD_CONFIG = {
  maxTimeToFirstByteMs: 8000,
  maxLoadTimeMs: 15000,
  timeoutRetry: MANIFEST_RETRY_POLICY,
  errorRetry: MANIFEST_RETRY_POLICY,
}

export const HLS_OPTIONS: Partial<HlsConfig> = {
  enableWorker: true,
  lowLatencyMode: true,
  manifestLoadPolicy: { default: MANIFEST_LOAD_CONFIG },
  playlistLoadPolicy: { default: MANIFEST_LOAD_CONFIG },
}

export interface HlsPlayerState {
  hls: Hls | null
  safariCleanup: CleanupFn | null
  videoCleanup: CleanupFn | null
  retryTimer: ReturnType<typeof setTimeout> | null
  activeUrl: string | null
  manifestLoaded: boolean
  reloadCount: number
  mediaRecoverTimes: number[]
}

export const createInitialPlayerState = (): HlsPlayerState => ({
  hls: null,
  safariCleanup: null,
  videoCleanup: null,
  retryTimer: null,
  activeUrl: null,
  manifestLoaded: false,
  reloadCount: 0,
  mediaRecoverTimes: [],
})

export interface FatalErrorContext {
  readonly HlsLib: typeof Hls
  readonly hls: Hls
  readonly streamUrl: string
  readonly stateRef: MutableRefObject<HlsPlayerState>
  readonly onAbort: () => void
  readonly t: TFunction
}

export const safePlayVideo = (video: HTMLVideoElement): void => {
  video.play().catch(() => {
    video.muted = true
    void video.play()
  })
}

export const resetVideoElement = (video: HTMLVideoElement | null): void => {
  if (!video) return
  video.pause()
  video.removeAttribute('src')
  video.load()
}

// Theo dõi thời điểm thẻ video thực sự giải mã và phát khung hình đầu tiên
export const attachVideoReadyWatcher = (
  video: HTMLVideoElement,
  onReady: () => void
): CleanupFn => {
  let notified = false
  const check = () => {
    if (notified || video.paused || video.readyState < 2 || video.videoWidth <= 0) return
    notified = true
    onReady()
  }
  const events = ['playing', 'loadeddata', 'canplay', 'resize'] as const
  events.forEach((name) => video.addEventListener(name, check))
  return () => events.forEach((name) => video.removeEventListener(name, check))
}

const scheduleManifestReload = (ctx: FatalErrorContext): void => {
  const state = ctx.stateRef.current
  if (state.reloadCount >= MAX_RELOAD_CYCLES) {
    ctx.onAbort()
    return
  }
  state.reloadCount += 1
  if (state.retryTimer) clearTimeout(state.retryTimer)
  state.retryTimer = setTimeout(() => {
    state.retryTimer = null
    ctx.hls.loadSource(ctx.streamUrl)
  }, RELOAD_DELAY_MS)
}

const recoverMedia = (ctx: FatalErrorContext): void => {
  const state = ctx.stateRef.current
  const now = Date.now()
  state.mediaRecoverTimes = [...state.mediaRecoverTimes, now].filter(
    (time) => now - time < MEDIA_RECOVER_WINDOW_MS
  )
  if (state.mediaRecoverTimes.length > MAX_MEDIA_RECOVERIES) {
    ctx.onAbort()
    return
  }
  logErrorMessage(ctx.t('logHlsMediaRecover'))
  ctx.hls.recoverMediaError()
}

// Xử lý lỗi nghiêm trọng của hls.js tùy theo giai đoạn nạp manifest hay phát luồng
export const handleHlsFatalError = (ctx: FatalErrorContext, data: ErrorData): void => {
  if (!data.fatal) return
  if (data.type === ctx.HlsLib.ErrorTypes.NETWORK_ERROR) {
    logErrorMessage(ctx.t('logHlsNetworkError'))
    if (ctx.stateRef.current.manifestLoaded) ctx.hls.startLoad()
    else scheduleManifestReload(ctx)
    return
  }
  if (data.type === ctx.HlsLib.ErrorTypes.MEDIA_ERROR) {
    recoverMedia(ctx)
    return
  }
  ctx.onAbort()
}
