import type { MutableRefObject } from 'react'
import type Hls from 'hls.js'
import type { ErrorData, HlsConfig, RetryConfig } from 'hls.js'
import type { TFunction } from 'i18next'
import { logDirectMessage } from '../../../services/logger/log.service'
import type { CleanupFn } from '../../../services/mqtt/status-watcher'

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
  retryTimer: ReturnType<typeof setTimeout> | null
  activeUrl: string | null
  manifestLoaded: boolean
  reloadCount: number
  mediaRecoverTimes: number[]
}

export const createInitialPlayerState = (): HlsPlayerState => ({
  hls: null,
  safariCleanup: null,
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
  logDirectMessage(ctx.t('camera.logHlsMediaRecover'))
  ctx.hls.recoverMediaError()
}

// Xử lý lỗi nghiêm trọng của hls.js tùy theo giai đoạn nạp manifest hay phát luồng
export const handleHlsFatalError = (ctx: FatalErrorContext, data: ErrorData): void => {
  if (!data.fatal) return
  if (data.type === ctx.HlsLib.ErrorTypes.NETWORK_ERROR) {
    logDirectMessage(ctx.t('camera.logHlsNetworkError'))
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
