import { useState, type FC, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { AskMeKeyState } from '../askme.types'

interface KeyInputProps {
  readonly draft: string
  readonly showKey: boolean
  readonly hasKey: boolean
  readonly onDraftChange: (v: string) => void
  readonly onToggleShow: () => void
  readonly onClear: () => void
}

const KeyActionButton: FC<{
  readonly hasKey: boolean
  readonly canSave: boolean
  readonly onClear: () => void
}> = ({ hasKey, canSave, onClear }) => {
  const { t } = useTranslation()
  if (hasKey) {
    return (
      <button
        type="button"
        className="btn btn-outline-danger fw-semibold text-nowrap askme__key-action-btn"
        onClick={onClear}
      >
        {t('askme.keyClear')}
      </button>
    )
  }
  return (
    <button
      type="submit"
      className="btn askme__btn-accent fw-semibold text-nowrap askme__key-action-btn"
      disabled={!canSave}
    >
      {t('askme.keySave')}
    </button>
  )
}

const KeyInputGroup: FC<KeyInputProps> = (p) => {
  const { t } = useTranslation()
  const eyeIcon = p.showKey ? 'fa-eye-slash' : 'fa-eye'
  const eyeLabel = p.showKey ? t('askme.keyToggleHide') : t('askme.keyToggleShow')
  const addonClass = p.hasKey ? 'askme__key-addon--saved' : 'askme__key-addon--missing'

  return (
    <div className="input-group input-group-sm askme__key-input-group">
      <span className={`input-group-text ${addonClass}`}>
        <i className="fa-solid fa-key" />
      </span>
      <input
        type={p.showKey ? 'text' : 'password'}
        className="form-control"
        placeholder={t('askme.keyPlaceholder')}
        aria-label={t('askme.keyLabel')}
        value={p.draft}
        readOnly={p.hasKey}
        onChange={(e) => p.onDraftChange(e.target.value)}
      />
      <button
        type="button"
        className="btn btn-outline-secondary askme__key-eye-btn"
        aria-label={eyeLabel}
        onClick={p.onToggleShow}
      >
        <i className={`fa-solid fa-fw ${eyeIcon}`} />
      </button>
      <KeyActionButton hasKey={p.hasKey} canSave={Boolean(p.draft.trim())} onClear={p.onClear} />
    </div>
  )
}

// Khối nhập và quản lý Gemini API Key dạng thanh đơn đặt gọn bên phải tiêu đề
export const KeySettings: FC<{
  readonly keyState: AskMeKeyState
  readonly onSaveError: () => void
}> = ({ keyState, onSaveError }) => {
  const [draft, setDraft] = useState(keyState.apiKey)
  const [showKey, setShowKey] = useState(false)

  const handleSave = (e: FormEvent) => {
    e.preventDefault()
    if (keyState.hasKey || !draft.trim()) return
    setShowKey(false)
    if (!keyState.saveKey(draft)) onSaveError()
  }

  const handleClear = () => {
    setShowKey(false)
    keyState.clearKey()
    setDraft('')
  }

  return (
    <form onSubmit={handleSave} className="ms-auto d-flex align-items-center">
      <KeyInputGroup
        draft={draft}
        showKey={showKey}
        hasKey={keyState.hasKey}
        onDraftChange={setDraft}
        onToggleShow={() => setShowKey((v) => !v)}
        onClear={handleClear}
      />
    </form>
  )
}
