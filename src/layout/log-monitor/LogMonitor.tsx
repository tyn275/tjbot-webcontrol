import { useEffect, useRef, type FC } from 'react'
import { useTranslation } from 'react-i18next'
import type { LogEntry } from '../../services/logger/log.service'

export interface LogMonitorProps {
  logs: readonly LogEntry[]
}

const NEAR_BOTTOM_PX = 50

// Khung hiển thị nhật ký lệnh hệ thống ở chân trang
export const LogMonitor: FC<LogMonitorProps> = ({ logs }) => {
  const { t } = useTranslation()
  const boxRef = useRef<HTMLDivElement>(null)
  const stickRef = useRef(true)

  const handleScroll = () => {
    const box = boxRef.current
    if (!box) return
    stickRef.current = box.scrollHeight - box.scrollTop - box.clientHeight < NEAR_BOTTOM_PX
  }

  useEffect(() => {
    const box = boxRef.current
    if (box && stickRef.current) box.scrollTop = box.scrollHeight
  }, [logs])

  return (
    <div className="log-monitor" ref={boxRef} onScroll={handleScroll}>
      {logs.length === 0 ? (
        <div className="log-monitor__line">{t('readyLog')}</div>
      ) : (
        logs.map((entry) => (
          <div
            key={entry.id}
            className={
              entry.level === 'error'
                ? 'log-monitor__line log-monitor__line--error'
                : 'log-monitor__line'
            }
          >
            {entry.message}
          </div>
        ))
      )}
    </div>
  )
}
