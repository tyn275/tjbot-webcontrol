import type { FC } from 'react'

interface Props {
  readonly label: string
  readonly command: string
  readonly fallbackText?: string
  readonly className?: string
}

// Dòng hiển thị chuỗi lệnh MQTT vừa phát ở chân mỗi khối điều khiển
export const CommandLogBar: FC<Props> = ({ label, command, fallbackText = '', className = '' }) => {
  const displayCommand = command || fallbackText

  return (
    <div className={`text-muted mt-2 feature-card__log ${className}`.trim()} title={displayCommand}>
      {label} <span className="text-primary fw-bold">{displayCommand}</span>
    </div>
  )
}
