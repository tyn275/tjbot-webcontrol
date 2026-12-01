import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import type { CountdownState } from '../gesture.types'

interface Props {
  readonly countdown: CountdownState
}

// Lớp phủ đồng hồ đếm ngược 3 -> 2 -> 1 và thanh tiến trình giữ cử chỉ trên video
export const GestureCountdownOverlay: FC<Props> = ({ countdown }) => {
  const { t } = useTranslation()
  if (countdown.isCooldown) {
    return (
      <div className="gesture__cooldown-pill px-3 py-1 rounded-pill">
        <i className="fa-solid fa-hourglass-half me-1" />
        {t('gesture.cooldownHint')}
      </div>
    )
  }
  if (!countdown.gesture) return null

  return (
    <div className="gesture__countdown-overlay">
      <div className="gesture__countdown-number">{countdown.secondsLeft}</div>
      <div className="gesture__countdown-label">
        {t('gesture.holdHint', { seconds: countdown.secondsLeft })}
      </div>
      <progress className="gesture__progress mt-1" value={countdown.progressPercent} max={100} />
    </div>
  )
}
