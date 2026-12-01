import type { FC, ReactNode } from 'react'

export type FeatureVariant = 'led' | 'arm' | 'audio' | 'mic' | 'camera' | 'assistant'

interface Props {
  readonly variant: FeatureVariant
  readonly icon: ReactNode
  readonly title: string
  readonly subtitle: string
  readonly rightSlot?: ReactNode
}

// Khối tiêu đề chuẩn gồm biểu tượng phân hệ, tên chức năng và cụm điều khiển phụ
export const FeatureCardHeader: FC<Props> = ({ variant, icon, title, subtitle, rightSlot }) => (
  <div className="d-flex align-items-center mb-3 flex-wrap gap-3">
    <div className="d-flex align-items-center">
      <div className={`feature-card__icon-box feature-card__icon-box--${variant} me-3`}>{icon}</div>
      <div>
        <h5 className="fw-bold text-dark mb-0">{title}</h5>
        <small className="text-muted">{subtitle}</small>
      </div>
    </div>
    {rightSlot}
  </div>
)
