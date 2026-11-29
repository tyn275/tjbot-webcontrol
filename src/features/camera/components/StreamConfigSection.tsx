import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { CAMERA_URL_PLACEHOLDERS } from '../camera.types'
import type { CameraController } from '../hooks/useCamera'
import { StreamUrlField } from './StreamUrlField'

interface Props {
  readonly ui: CameraController
}

const HlsUrlField: FC<Props> = ({ ui }) => {
  const { t } = useTranslation()
  return (
    <StreamUrlField
      label={t('camera.hlsLabel')}
      value={ui.hls.value}
      placeholder={CAMERA_URL_PLACEHOLDERS.hls}
      prefixIconClass="fa-solid fa-download text-info"
      actionIconClass="fa-solid fa-play"
      actionLabel={t('camera.btnPreviewHls')}
      buttonClassName="btn btn-info text-white fw-bold camera__url-btn"
      hasError={ui.hls.hasError}
      errorText={t('camera.alertEmptyHls')}
      disabled={ui.isStreaming}
      onChange={ui.hls.onChange}
      onAction={ui.previewHls}
    />
  )
}

const RtspUrlField: FC<Props> = ({ ui }) => {
  const { t } = useTranslation()
  return (
    <StreamUrlField
      label={t('camera.rtspLabel')}
      value={ui.rtsp.value}
      placeholder={CAMERA_URL_PLACEHOLDERS.rtsp}
      prefixIconClass="fa-solid fa-upload text-warning"
      hasError={ui.rtsp.hasError}
      errorText={t('camera.alertEmptyRtsp')}
      disabled={ui.isStreaming}
      onChange={ui.rtsp.onChange}
    />
  )
}

const ConfigHeaderActions: FC<Props> = ({ ui }) => {
  const { t } = useTranslation()
  const toggleIcon = ui.isConfigOpen ? 'fa-chevron-up' : 'fa-chevron-down'
  const toggleKey = ui.isConfigOpen ? 'camera.btnCollapseConfig' : 'camera.btnExpandConfig'

  return (
    <div className="d-flex align-items-center gap-2">
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm fw-semibold camera__config-btn"
        disabled={ui.isStreaming || !ui.isCustomServer}
        title={t('camera.resetDefaultHint')}
        onClick={ui.resetDefaults}
      >
        <i className="fa-solid fa-rotate-left me-1" />
        {t('camera.btnResetDefault')}
      </button>
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm fw-semibold camera__config-btn"
        onClick={ui.toggleConfig}
      >
        <i className={`fa-solid ${toggleIcon} me-1`} />
        {t(toggleKey)}
      </button>
    </div>
  )
}

// Khối mở rộng cấu hình đường dẫn máy chủ phát luồng (mặc định thu gọn)
export const StreamConfigSection: FC<Props> = ({ ui }) => {
  const { t } = useTranslation()
  const badgeKey = ui.isCustomServer ? 'camera.serverCustomBadge' : 'camera.serverDefaultBadge'

  return (
    <div className="col-12 mt-2 pt-2 border-top">
      <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
        <div className="d-flex align-items-center gap-2 camera__config-toggle text-muted fw-semibold">
          <i className="fa-solid fa-gear" />
          <span>{t('camera.serverConfigSummary', { botId: ui.botId })}</span>
          <span className="badge bg-white text-secondary border">{t(badgeKey)}</span>
        </div>
        <ConfigHeaderActions ui={ui} />
      </div>
      {ui.isConfigOpen && (
        <div className="mt-2 p-2 bg-white rounded border">
          <div className="row g-2">
            <HlsUrlField ui={ui} />
            <RtspUrlField ui={ui} />
          </div>
        </div>
      )}
    </div>
  )
}
