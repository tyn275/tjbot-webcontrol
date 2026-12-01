import { useState, type FC, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

interface Props {
  readonly canStop: boolean
  readonly canSend: boolean
  readonly onSend: (text: string) => void
  readonly onStop: () => void
}

interface ActionButtonsProps {
  readonly canStop: boolean
  readonly canSubmit: boolean
  readonly onStop: () => void
}

const ChatActionButtons: FC<ActionButtonsProps> = ({ canStop, canSubmit, onStop }) => {
  const { t } = useTranslation()
  return (
    <>
      <button
        type="submit"
        className="btn btn-sm askme__btn-accent fw-semibold text-nowrap"
        disabled={!canSubmit}
      >
        <i className="fa-solid fa-paper-plane me-1" />
        {t('askme.btnSend')}
      </button>
      <button
        type="button"
        className="btn btn-sm btn-outline-danger fw-semibold text-nowrap"
        disabled={!canStop}
        onClick={onStop}
      >
        <i className="fa-solid fa-stop me-1" />
        {t('askme.btnStop')}
      </button>
    </>
  )
}

// Khung nhập câu hỏi văn bản kèm nút Gửi và nút dừng các tác vụ đang chạy
export const ChatInput: FC<Props> = ({ canStop, canSend, onSend, onStop }) => {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed || !canSend) return
    onSend(trimmed)
    setText('')
  }

  return (
    <form onSubmit={handleSubmit} className="d-flex gap-2 align-items-center">
      <input
        type="text"
        className="form-control form-control-sm"
        placeholder={t('askme.inputPlaceholder')}
        aria-label={t('askme.inputPlaceholder')}
        value={text}
        disabled={!canSend}
        onChange={(e) => setText(e.target.value)}
      />
      <ChatActionButtons
        canStop={canStop}
        canSubmit={canSend && Boolean(text.trim())}
        onStop={onStop}
      />
    </form>
  )
}
