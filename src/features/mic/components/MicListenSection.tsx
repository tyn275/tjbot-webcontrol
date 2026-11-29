import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { CommandLogBar } from '../../../components/CommandLogBar'
import { FeatureDiskSim } from '../../../components/FeatureDiskSim'
import { MicListenControlForm } from './MicListenControlForm'
import type { useMicListen } from '../hooks/useMicListen'

interface Props {
  readonly listen: ReturnType<typeof useMicListen>
}

// Khối chức năng lắng nghe và nhận diện giọng nói AI (Speech to Text)
export const MicListenSection: FC<Props> = ({ listen }) => {
  const { t } = useTranslation()
  const iconClass = `fa-solid fa-brain mic__icon-listen ${listen.isListening ? 'mic__pulse-blue' : ''}`

  return (
    <div className="row g-3 align-items-center">
      <div className="col-auto">
        <FeatureDiskSim
          outerClassName="pe-3 mic__disk-container"
          boxClassName="mic__disk-container--listen"
          labelClassName="mic__disk-label mic__disk-label--listen"
          icon={<i className={iconClass} />}
          label={t('mic.labelListen')}
        />
      </div>
      <div className="col mic__sub-col">
        <label className="form-label fw-semibold text-secondary small mb-1">
          {t('mic.sectionListen')}
        </label>
        <MicListenControlForm listen={listen} />
        <CommandLogBar
          label={t('mic.commandOutput')}
          command={listen.lastCommand}
          fallbackText={t('mic.waiting')}
        />
      </div>
    </div>
  )
}
