import type { FC, RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import type { CountdownState, GestureStreamStatus } from '../gesture.types'
import type { RecognizerModelState } from '../hooks/useGestureRecognizer'
import { GestureCountdownOverlay } from './GestureCountdownOverlay'

interface ViewportProps {
  readonly videoRef: RefObject<HTMLVideoElement | null>
  readonly canvasRef: RefObject<HTMLCanvasElement | null>
  readonly isStreaming: boolean
  readonly interrupted: boolean
  readonly streamStatus: GestureStreamStatus
  readonly modelState: RecognizerModelState
  readonly countdown: CountdownState
}

const StreamBadge: FC<{
  readonly isStreaming: boolean
  readonly modelState: RecognizerModelState
  readonly interrupted: boolean
}> = ({ isStreaming, modelState, interrupted }) => {
  const { t } = useTranslation()
  const badgeMod = isStreaming ? 'gesture__badge--live' : 'gesture__badge--offline'

  return (
    <div className="gesture__badges d-flex gap-2 align-items-center">
      <span className={`badge gesture__badge ${badgeMod}`}>
        {isStreaming ? t('gesture.badgeLive') : t('gesture.badgeOffline')}
      </span>
      {interrupted && (
        <span className="badge gesture__badge gesture__badge--warning">
          {t('gesture.videoInterrupted')}
        </span>
      )}
      {!interrupted && modelState === 'loading' && (
        <span className="badge bg-info text-dark">{t('gesture.loadingModel')}</span>
      )}
      {!interrupted && modelState === 'ready' && (
        <span className="badge bg-success">{t('gesture.modelReady')}</span>
      )}
    </div>
  )
}

const resolvePlaceholderIcon = (streamStatus: GestureStreamStatus): string => {
  if (streamStatus === 'checking' || streamStatus === 'starting') return 'fa-spinner fa-spin'
  if (streamStatus === 'error') return 'fa-triangle-exclamation'
  return 'fa-video-slash'
}

// Khung hiển thị video Camera Robot kèm canvas vẽ 21 khớp xương và đồng hồ đếm ngược
export const GestureViewport: FC<ViewportProps> = (p) => {
  const { t } = useTranslation()
  const statusKey = `gesture.status${p.streamStatus[0]?.toUpperCase()}${p.streamStatus.slice(1)}`
  const placeholderIcon = resolvePlaceholderIcon(p.streamStatus)

  return (
    <div className="gesture__viewport rounded overflow-hidden position-relative">
      <video
        ref={p.videoRef}
        className="gesture__video"
        crossOrigin="anonymous"
        playsInline
        muted
        autoPlay
      />
      <canvas ref={p.canvasRef} className="gesture__canvas" />
      <StreamBadge
        isStreaming={p.isStreaming}
        modelState={p.modelState}
        interrupted={p.interrupted}
      />
      {!p.isStreaming && (
        <div className="gesture__placeholder text-center">
          <i className={`fa-solid ${placeholderIcon} fa-2x mb-2 d-block`} />
          <span className="small">{t(statusKey)}</span>
        </div>
      )}
      <GestureCountdownOverlay countdown={p.countdown} />
    </div>
  )
}
