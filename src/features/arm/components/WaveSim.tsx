import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { FeatureDiskSim } from '../../../components/FeatureDiskSim'

// Khối đĩa tròn mô phỏng hoạt ảnh vẫy tay của robot
export const WaveSim: FC = () => {
  const { t } = useTranslation()

  return (
    <FeatureDiskSim
      outerClassName="pe-4 me-2 arm-wave-sim"
      boxClassName="arm-wave-sim__box"
      labelClassName="mt-2 fw-bold text-muted small"
      icon={<i className="fa-solid fa-hand arm-wave-sim__icon" />}
      label={t('arm.waveScenario')}
    />
  )
}
