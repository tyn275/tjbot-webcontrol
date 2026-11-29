import type { FC, RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { CAMERA_BADGE_KEYS, CAMERA_BADGE_MODE, type CameraBadgeMode } from '../camera.types'
import { CameraLensOverlay } from './CameraLensOverlay'

interface Props {
  readonly badgeMode: CameraBadgeMode
  readonly videoRef: RefObject<HTMLVideoElement | null>
}

const BADGE_BG: Record<CameraBadgeMode, string> = {
  [CAMERA_BADGE_MODE.OFFLINE]: 'bg-secondary',
  [CAMERA_BADGE_MODE.LIVE]: 'bg-danger',
  [CAMERA_BADGE_MODE.VOD]: 'bg-info',
}

// Khung trình phát video camera kèm ống kính chờ và huy hiệu trạng thái
export const VideoPlayerBox: FC<Props> = ({ badgeMode, videoRef }) => {
  const { t } = useTranslation()
  const isLive = badgeMode !== CAMERA_BADGE_MODE.OFFLINE

  return (
    <div className="col-12 mb-2 text-center">
      <div className="p-2 rounded border position-relative camera__screen">
        <video
          ref={videoRef}
          className="w-100 rounded camera__video"
          controls={isLive}
          autoPlay
          playsInline
          muted
        />
        {!isLive && <CameraLensOverlay isStreaming={false} />}
        <div
          className={`position-absolute top-0 end-0 m-3 badge px-2 py-1 small camera__badge ${BADGE_BG[badgeMode]}`}
        >
          {isLive && <span className="camera__badge-dot" />}
          {t(CAMERA_BADGE_KEYS[badgeMode])}
        </div>
      </div>
    </div>
  )
}
