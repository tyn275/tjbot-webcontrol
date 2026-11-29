import type { FC } from 'react'
import { useTranslation } from 'react-i18next'

interface Props {
  readonly isStreaming: boolean
  readonly onStart: () => void
  readonly onStop: () => void
}

// Cụm hai nút bật và tắt phần cứng camera vật lý trên robot
export const CameraPowerButtons: FC<Props> = ({ isStreaming, onStart, onStop }) => {
  const { t } = useTranslation()

  return (
    <div className="col-12">
      <div className="row g-2">
        <div className="col-6">
          <button
            type="button"
            className="btn btn-sm fw-bold w-100 text-white camera__btn-start"
            disabled={isStreaming}
            onClick={onStart}
          >
            <i className="fa-solid fa-video me-1" />
            {t('camera.btnStart')}
          </button>
        </div>
        <div className="col-6">
          <button
            type="button"
            className="btn btn-secondary btn-sm fw-bold w-100 camera__btn-stop"
            onClick={onStop}
          >
            <i className="fa-solid fa-video-slash me-1" />
            {t('camera.btnStop')}
          </button>
        </div>
      </div>
    </div>
  )
}
