import type { FC, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ToggleSwitch } from '../../components/ToggleSwitch'

interface Props {
  readonly ttsEnabled: boolean
  readonly onTtsChange: (next: boolean) => void
  readonly isListening: boolean
  readonly onVoiceToggle: (next: boolean) => void
  readonly cameraEnabled?: boolean
  readonly onCameraToggle?: (next: boolean) => void
  readonly isConnected: boolean
  readonly statusNode?: ReactNode
}

// Thanh ba công tắc đóng khung kèm biểu tượng cho đọc loa, thu âm Mic và Camera cử chỉ
export const AssistantToolbar: FC<Props> = (p) => {
  const { t } = useTranslation()

  return (
    <div className="border-top pt-2 mb-2">
      <div className="actions-page__toolbar rounded px-2 py-2 d-flex flex-wrap align-items-center gap-3">
        <ToggleSwitch
          id="assistantTtsSwitch"
          label={t('askme.autoSpeakLabel')}
          icon={<i className="fa-solid fa-volume-high text-primary" />}
          checked={p.isConnected && p.ttsEnabled}
          disabled={!p.isConnected}
          onChange={p.onTtsChange}
        />
        <ToggleSwitch
          id="assistantVoiceSwitch"
          label={t('askme.voiceToggleLabel')}
          icon={<i className="fa-solid fa-microphone text-primary" />}
          checked={p.isConnected && p.isListening}
          disabled={!p.isConnected}
          onChange={p.onVoiceToggle}
        />
        {p.onCameraToggle && (
          <ToggleSwitch
            id="assistantCameraSwitch"
            label={t('askme.cameraToggleLabel')}
            icon={<i className="fa-solid fa-video text-danger" />}
            checked={p.isConnected && Boolean(p.cameraEnabled)}
            disabled={!p.isConnected}
            onChange={p.onCameraToggle}
          />
        )}
        {p.statusNode && <div className="ms-auto">{p.statusNode}</div>}
      </div>
    </div>
  )
}
