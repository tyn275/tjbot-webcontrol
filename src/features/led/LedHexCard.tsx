import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { FeatureCard } from '../../components/FeatureCard'
import { FeatureCardHeader } from '../../components/FeatureCardHeader'
import { LedIcon } from './components/LedIcon'
import { LedHexSection } from './components/LedHexSection'
import { LedRgbSection } from './components/LedRgbSection'
import { LedRainbowSection } from './components/LedRainbowSection'

interface Props {
  readonly botId?: string
  readonly isConnected?: boolean
}

// Bảng điều khiển toàn bộ phân hệ đèn LED của robot
export const LedHexCard: FC<Props> = ({ botId = 'tjbot1', isConnected = false }) => {
  const { t } = useTranslation()

  return (
    <FeatureCard className="led">
      <FeatureCardHeader
        variant="led"
        icon={<LedIcon />}
        title={t('led.title')}
        subtitle={t('led.subtitle')}
      />
      <LedHexSection botId={botId} isConnected={isConnected} />
      <LedRgbSection botId={botId} isConnected={isConnected} />
      <LedRainbowSection botId={botId} isConnected={isConnected} />
    </FeatureCard>
  )
}
