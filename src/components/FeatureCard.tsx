import type { FC, ReactNode } from 'react'

interface Props {
  readonly className?: string
  readonly children: ReactNode
}

// Khung thẻ chuẩn hóa dùng chung cho các phân hệ điều khiển robot
export const FeatureCard: FC<Props> = ({ className = '', children }) => (
  <div className={`card p-4 shadow-sm border-0 h-100 feature-card ${className}`.trim()}>
    {children}
  </div>
)
