import type { FC } from 'react'

interface Props {
  readonly label: string
  readonly value: string
  readonly placeholder: string
  readonly prefixIconClass: string
  readonly actionIconClass?: string
  readonly actionLabel?: string
  readonly buttonClassName?: string
  readonly hasError: boolean
  readonly errorText: string
  readonly disabled?: boolean
  readonly actionDisabled?: boolean
  readonly onChange: (value: string) => void
  readonly onAction?: () => void
}

// Ô nhập địa chỉ luồng video kèm nút thao tác tùy chọn và cảnh báo lỗi nội dòng
export const StreamUrlField: FC<Props> = (p) => (
  <div className="col-12">
    <label className="text-muted small fw-bold d-block mb-1 camera__field-label">{p.label}</label>
    <div className="input-group input-group-sm">
      <span className="input-group-text bg-white camera__input-prefix">
        <i className={p.prefixIconClass} />
      </span>
      <input
        type="text"
        className={`form-control camera__url-input ${p.hasError ? 'border-danger camera__url-input--invalid' : ''}`}
        value={p.value}
        placeholder={p.placeholder}
        aria-label={p.label}
        disabled={p.disabled}
        onChange={(e) => p.onChange(e.target.value)}
      />
      {p.onAction && p.actionLabel && (
        <button
          type="button"
          className={p.buttonClassName ?? 'btn btn-outline-secondary'}
          disabled={p.actionDisabled ?? p.disabled}
          onClick={p.onAction}
        >
          {p.actionIconClass && <i className={`${p.actionIconClass} me-1`} />}
          {p.actionLabel}
        </button>
      )}
    </div>
    {p.hasError && <div className="text-danger fw-bold mt-1 camera__alert">{p.errorText}</div>}
  </div>
)
