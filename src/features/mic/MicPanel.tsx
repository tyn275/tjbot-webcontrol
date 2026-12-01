import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { FeatureCard } from '../../components/FeatureCard'
import { FeatureCardHeader } from '../../components/FeatureCardHeader'
import { MicRecordSection } from './components/MicRecordSection'
import { MicListenSection } from './components/MicListenSection'
import { useMicRecord } from './hooks/useMicRecord'
import { useMicListen } from './hooks/useMicListen'

interface Props {
  readonly botId?: string
  readonly isConnected?: boolean
  readonly isActive?: boolean
}

// Bảng điều khiển trung tâm hệ thống Microphone robot (Mic Controller)
export const MicPanel: FC<Props> = ({ botId = 'tjbot1', isConnected = false, isActive = true }) => {
  const { t } = useTranslation()
  const record = useMicRecord(botId, isConnected, isActive)
  const listen = useMicListen(botId, isConnected, isActive)

  return (
    <FeatureCard>
      <FeatureCardHeader
        variant="mic"
        icon={<i className="fa-solid fa-microphone fa-2x" />}
        title={t('mic.title')}
        subtitle={t('mic.subtitle')}
      />
      <MicRecordSection record={record} />
      <div className="border-top my-3" />
      <MicListenSection listen={listen} />
    </FeatureCard>
  )
}
