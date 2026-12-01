import { useState, type FC } from 'react'
import { useTranslation } from 'react-i18next'
import { GESTURE_RULES, getBlockedReason, type GestureRuleDef } from '../gesture.rules'
import { GESTURE_TIMING } from '../gesture.types'

interface Props {
  readonly isConnected: boolean
  readonly hasKey: boolean
}

const LegendRow: FC<{
  readonly rule: GestureRuleDef
  readonly isConnected: boolean
  readonly hasKey: boolean
}> = ({ rule, isConnected, hasKey }) => {
  const { t } = useTranslation()
  const blocked = getBlockedReason(rule, { isConnected, hasKey })
  const disabledClass = blocked ? 'gesture__legend-row--disabled' : ''
  const blockedKey =
    blocked === 'notConnected' ? 'gesture.blockedTagNotConnected' : 'gesture.blockedTagNoKey'

  return (
    <div
      className={`gesture__legend-row ${disabledClass} d-flex flex-wrap align-items-center justify-content-between gap-2 px-2 py-1 rounded`.trim()}
    >
      <div className="gesture__legend-description d-flex flex-wrap align-items-center gap-2">
        <span className="gesture__legend-name fw-semibold text-dark d-inline-flex align-items-center gap-2">
          <i className={`fa-solid ${rule.iconClass} gesture__legend-icon`} />
          {t(rule.labelKey)}
        </span>
        <span className="gesture__legend-effect text-muted">{t(rule.effectKey)}</span>
      </div>
      {blocked && <span className="badge gesture__blocked-badge">{t(blockedKey)}</span>}
    </div>
  )
}

// Bảng chú giải 4 cử chỉ mặc định mở, giãn đều theo chiều cao khung camera và thu gọn được
export const GestureLegend: FC<Props> = ({ isConnected, hasKey }) => {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(true)
  const holdSeconds = Math.round(GESTURE_TIMING.HOLD_MS / 1000)
  const heightClass = isOpen ? 'h-100 d-flex flex-column' : ''

  return (
    <div className={`gesture__legend rounded p-2 ${heightClass}`.trim()}>
      <div className="d-flex align-items-center justify-content-between gap-2">
        <div className="small">
          <span className="fw-bold text-dark me-2">{t('gesture.legendTitle')}</span>
          <span className="text-danger fw-semibold">
            {t('gesture.legendGuide', { seconds: holdSeconds })}
          </span>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary py-0 px-2"
          aria-expanded={isOpen}
          aria-label={t('gesture.legendTitle')}
          onClick={() => setIsOpen((v) => !v)}
        >
          <i className={`fa-solid ${isOpen ? 'fa-chevron-up' : 'fa-chevron-down'}`} />
        </button>
      </div>
      {isOpen && (
        <div className="d-flex flex-column justify-content-between flex-grow-1 gap-2 mt-2">
          {GESTURE_RULES.map((rule) => (
            <LegendRow key={rule.id} rule={rule} isConnected={isConnected} hasKey={hasKey} />
          ))}
        </div>
      )}
    </div>
  )
}
