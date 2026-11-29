import type { FC, ReactNode } from 'react'

interface Props {
  readonly outerClassName: string
  readonly boxClassName: string
  readonly labelClassName: string
  readonly icon: ReactNode
  readonly label: string
}

// Khung đĩa tròn mô phỏng trạng thái trực quan dùng chung cho các phân hệ
export const FeatureDiskSim: FC<Props> = ({
  outerClassName,
  boxClassName,
  labelClassName,
  icon,
  label,
}) => (
  <div className={`text-center border-end ${outerClassName}`}>
    <div
      className={`p-2 bg-white rounded d-flex flex-column align-items-center justify-content-center border ${boxClassName}`}
    >
      <div className="feature-card__disk">{icon}</div>
      <div className={labelClassName}>{label}</div>
    </div>
  </div>
)
