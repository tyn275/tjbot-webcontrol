import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { CAMERA_STATUS, type CameraStatusState } from '../camera.types'

interface Props {
  readonly statusState: CameraStatusState
  readonly onCheck: () => void
}

const STATUS_META: Record<CameraStatusState, { readonly className: string; readonly key: string }> =
  {
    [CAMERA_STATUS.IDLE]: { className: 'text-muted', key: 'camera.statusUnchecked' },
    [CAMERA_STATUS.CHECKING]: { className: 'text-primary', key: 'camera.statusChecking' },
    [CAMERA_STATUS.ON]: { className: 'text-success', key: 'camera.statusOn' },
    [CAMERA_STATUS.OFF]: { className: 'text-secondary', key: 'camera.statusOff' },
    [CAMERA_STATUS.UNKNOWN]: { className: 'text-danger', key: 'camera.statusUnknown' },
  }

// Thanh truy vấn và hiển thị trạng thái kết nối camera trên robot
export const CameraStatusBar: FC<Props> = ({ statusState, onCheck }) => {
  const { t } = useTranslation()
  const meta = STATUS_META[statusState]

  return (
    <div className="col-12 col-sm-6">
      <label className="text-muted small fw-bold d-block mb-1 camera__field-label">
        {t('camera.statusLabel')}
      </label>
      <div className="d-flex align-items-center bg-white px-2 py-1 rounded border camera__status-box">
        <button
          type="button"
          className="btn btn-outline-primary btn-sm fw-bold me-2 camera__status-btn"
          onClick={onCheck}
        >
          <i className="fa-solid fa-square-poll-horizontal me-1" />
          {t('camera.btnCheckStatus')}
        </button>
        <span className={`fw-bold camera__status-text ${meta.className}`} title={t(meta.key)}>
          {statusState === CAMERA_STATUS.CHECKING && (
            <i className="fa-solid fa-spinner fa-spin me-1" />
          )}
          {t(meta.key)}
        </span>
      </div>
    </div>
  )
}
