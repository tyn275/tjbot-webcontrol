import type { FC, ReactNode } from 'react'

interface Props {
  readonly id: string
  readonly label: string
  readonly icon?: ReactNode
  readonly checked: boolean
  readonly disabled?: boolean
  readonly onChange: (checked: boolean) => void
}

// Công tắc gạt dùng chung dựa trên thành phần Bootstrap form-switch
export const ToggleSwitch: FC<Props> = ({
  id,
  label,
  icon,
  checked,
  disabled = false,
  onChange,
}) => (
  <div className="form-check form-switch ps-0 d-flex align-items-center gap-2 mb-0">
    <input
      id={id}
      type="checkbox"
      role="switch"
      className="form-check-input m-0"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
    />
    <label
      className="form-check-label small fw-semibold user-select-none d-inline-flex align-items-center gap-1"
      htmlFor={id}
    >
      {icon}
      <span>{label}</span>
    </label>
  </div>
)
