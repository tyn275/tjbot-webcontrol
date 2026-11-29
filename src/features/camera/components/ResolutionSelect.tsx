import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { CAMERA_RESOLUTIONS, type CameraResolution } from '../camera.types'

interface Props {
  readonly value: CameraResolution
  readonly disabled?: boolean
  readonly onChange: (resolution: CameraResolution) => void
}

// Danh sách chọn cấu hình độ phân giải phần cứng camera Raspberry Pi
export const ResolutionSelect: FC<Props> = ({ value, disabled = false, onChange }) => {
  const { t } = useTranslation()

  return (
    <div className="col-12 col-sm-6">
      <label className="text-muted small fw-bold d-block mb-1 camera__field-label">
        {t('camera.resolutionLabel')}
      </label>
      <select
        className="form-select form-select-sm fw-semibold camera__resolution-select"
        aria-label={t('camera.resolutionLabel')}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as CameraResolution)}
      >
        {CAMERA_RESOLUTIONS.map((item) => (
          <option key={item.value} value={item.value}>
            {t(item.labelKey)}
          </option>
        ))}
      </select>
    </div>
  )
}
