import type { FC, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { LED_BLINK_SPEED, type LedBlinkSpeed } from '../led.types'

interface Props {
  readonly speed: LedBlinkSpeed
  readonly onChange: (speed: LedBlinkSpeed) => void
}

export const BlinkSpeedSelect: FC<Props> = ({ speed, onChange }) => {
  const { t } = useTranslation()
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) =>
    onChange(e.target.value as LedBlinkSpeed)

  return (
    <div className="d-flex align-items-center gap-1 flex-grow-1">
      <span className="small text-muted fw-bold text-nowrap">{t('led.blinkSpeed')}</span>
      <select className="form-select form-select-sm" value={speed} onChange={handleSelect}>
        <option value={LED_BLINK_SPEED.FAST}>{t('led.speedFast')}</option>
        <option value={LED_BLINK_SPEED.SLOW}>{t('led.speedSlow')}</option>
      </select>
    </div>
  )
}
