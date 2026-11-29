import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { FeatureCardHeader } from '../../../components/FeatureCardHeader'
import { MuscleToggle } from './MuscleToggle'
import { RobotArmIcon } from './RobotArmIcon'
import type { MuscleState } from '../arm.commands'

interface Props {
  readonly muscle: MuscleState
  readonly onToggle: (state: MuscleState) => void
}

// Thanh tiêu đề phân hệ cánh tay robot với logo cánh tay và công tắc cơ bắp
export const ArmHeader: FC<Props> = ({ muscle, onToggle }) => {
  const { t } = useTranslation()

  return (
    <FeatureCardHeader
      variant="arm"
      icon={<RobotArmIcon />}
      title={t('arm.cardTitle')}
      subtitle={t('arm.cardSubtitle')}
      rightSlot={<MuscleToggle muscle={muscle} onToggle={onToggle} />}
    />
  )
}
