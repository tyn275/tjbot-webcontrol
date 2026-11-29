import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { CommandLogBar } from '../../../components/CommandLogBar'
import { FeatureDiskSim } from '../../../components/FeatureDiskSim'
import { TtsForm } from './TtsForm'
import type { useAudioTts } from '../hooks/useAudioTts'

interface Props {
  readonly tts: ReturnType<typeof useAudioTts>
}

// Khối chức năng chuyển đổi văn bản thành giọng nói (Tập đọc - TTS)
export const TtsSection: FC<Props> = ({ tts }) => {
  const { t } = useTranslation()
  const iconClass = `fa-solid fa-book-open-reader audio__icon-book ${tts.isReading ? 'audio__reading-animation' : ''}`

  return (
    <div className="row g-3 align-items-center">
      <div className="col-auto">
        <FeatureDiskSim
          outerClassName="pe-3 audio__disk-container"
          boxClassName="audio__disk-container--reading"
          labelClassName="audio__disk-label audio__disk-label--reading"
          icon={<i className={iconClass} />}
          label={t('audio.labelTapdoc')}
        />
      </div>
      <div className="col audio__tts-col">
        <label className="form-label fw-semibold text-secondary small mb-1">
          {t('audio.sectionTts')}
        </label>
        <TtsForm tts={tts} />
        <CommandLogBar
          label={t('audio.commandOutput')}
          command={tts.lastCommand}
          fallbackText={t('audio.waiting')}
        />
      </div>
    </div>
  )
}
