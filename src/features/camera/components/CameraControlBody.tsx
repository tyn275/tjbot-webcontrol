import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import type { CameraController } from '../hooks/useCamera'
import { VideoPlayerBox } from './VideoPlayerBox'
import { ResolutionSelect } from './ResolutionSelect'
import { CameraStatusBar } from './CameraStatusBar'
import { CameraPowerButtons } from './CameraPowerButtons'
import { StreamConfigSection } from './StreamConfigSection'

interface Props {
  readonly ui: CameraController
}

// Khối thân chứa màn hình video, điều khiển chính và cấu hình server Camera
export const CameraControlBody: FC<Props> = ({ ui }) => {
  const { t } = useTranslation()

  return (
    <div className="bg-light p-3 rounded border">
      <div className="row g-2">
        <VideoPlayerBox badgeMode={ui.badgeMode} videoRef={ui.videoRef} />
        <ResolutionSelect
          value={ui.resolution}
          disabled={ui.isStreaming}
          onChange={ui.setResolution}
        />
        <CameraStatusBar statusState={ui.statusState} onCheck={ui.checkStatus} />
        <CameraPowerButtons
          isStreaming={ui.isStreaming}
          onStart={ui.startCamera}
          onStop={ui.stopCamera}
        />
        {ui.isStreaming && (
          <div className="col-12 text-danger feature-card__guide fw-semibold">
            {t('camera.lockHint')}
          </div>
        )}
        <StreamConfigSection ui={ui} />
      </div>
    </div>
  )
}
