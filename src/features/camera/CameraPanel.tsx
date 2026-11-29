import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { env } from '../../core/env'
import { FeatureCard } from '../../components/FeatureCard'
import { FeatureCardHeader } from '../../components/FeatureCardHeader'
import { CommandLogBar } from '../../components/CommandLogBar'
import { CameraControlBody } from './components/CameraControlBody'
import { useCamera } from './hooks/useCamera'

interface Props {
  readonly botId?: string
  readonly isConnected?: boolean
  readonly isActive?: boolean
}

// Bảng điều khiển trung tâm phân hệ thị giác Camera
export const CameraPanel: FC<Props> = ({
  botId = env.defaultBotId,
  isConnected = false,
  isActive = true,
}) => {
  const { t } = useTranslation()
  const ui = useCamera(botId, isConnected, isActive)

  return (
    <FeatureCard>
      <FeatureCardHeader
        variant="camera"
        icon={<i className="fa-solid fa-camera fa-2x" />}
        title={t('camera.title')}
        subtitle={t('camera.subtitle')}
      />
      <div className="w-100">
        <CameraControlBody ui={ui} />
        <CommandLogBar
          label={t('camera.commandOutput')}
          command={ui.commandLog}
          fallbackText={t('camera.waiting')}
        />
      </div>
    </FeatureCard>
  )
}
