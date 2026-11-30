import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { FeatureDiskSim } from '../../../components/FeatureDiskSim'
import { MicRecordButtons } from './MicRecordButtons'
import type { useMicRecord } from '../hooks/useMicRecord'

interface Props {
  readonly record: ReturnType<typeof useMicRecord>
}

const RecordControlBox: FC<Props> = ({ record }) => {
  const { t } = useTranslation()

  return (
    <div className="d-flex flex-wrap gap-2 align-items-end bg-light p-2 rounded border">
      <div className="mic__time-box">
        <label className="text-muted small fw-bold d-block mb-1">{t('mic.timeSeconds')}</label>
        <input
          type="number"
          className="form-control form-control-sm text-center"
          value={record.timeout}
          min="2"
          max="20"
          aria-label={t('mic.timeSeconds')}
          onChange={(e) => record.setTimeoutVal(Number(e.target.value))}
        />
      </div>
      <MicRecordButtons onStart={record.startRecord} onStop={record.stopRecord} />
    </div>
  )
}

// Khối điều khiển chức năng nghe và nói nhại lại qua loa robot (Record)
export const MicRecordSection: FC<Props> = ({ record }) => {
  const { t } = useTranslation()
  const iconClass = `fa-solid fa-microphone-lines mic__icon-record ${record.isRecording ? 'mic__pulse-orange' : ''}`

  return (
    <div className="row g-3 align-items-center mb-3">
      <div className="col-auto">
        <FeatureDiskSim
          outerClassName="pe-3 mic__disk-container"
          boxClassName="mic__disk-container--record"
          labelClassName="mic__disk-label mic__disk-label--record"
          icon={<i className={iconClass} />}
          label={t('mic.labelRecord')}
        />
      </div>
      <div className="col mic__sub-col">
        <label className="form-label fw-semibold text-secondary small mb-1">
          {t('mic.sectionRecord')}
        </label>
        <RecordControlBox record={record} />
        <div className="text-danger small mt-2 feature-card__guide fw-semibold">
          {t('mic.recordNotice')}
        </div>
      </div>
    </div>
  )
}
