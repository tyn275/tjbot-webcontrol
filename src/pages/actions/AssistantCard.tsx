import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { FeatureCard } from '../../components/FeatureCard'
import { FeatureCardHeader } from '../../components/FeatureCardHeader'
import { ChatInput } from '../../features/askme/components/ChatInput'
import { ChatList } from '../../features/askme/components/ChatList'
import { KeySettings } from '../../features/askme/components/KeySettings'
import { GestureLegend } from '../../features/gesture/components/GestureLegend'
import { GestureViewport } from '../../features/gesture/components/GestureViewport'
import { useKeyCountdown } from './useKeyCountdown'
import { AssistantToolbar } from './AssistantToolbar'
import type { useAssistantOrchestrator } from './useAssistantOrchestrator'

type OrchestratorState = ReturnType<typeof useAssistantOrchestrator>
type TranslateFn = (k: string, p?: Record<string, string | number>) => string

interface ActiveStatusInfo {
  readonly icon: string
  readonly text: string
}

const resolveGestureActivity = (
  state: OrchestratorState,
  t: TranslateFn
): ActiveStatusInfo | null => {
  if (!state.cameraEnabled) return null
  const { countdown } = state.gesture
  if (countdown.isCooldown) return { icon: 'fa-hourglass-half', text: t('gesture.cooldownStatus') }
  if (countdown.gesture) {
    const label = t(`gesture.label.${countdown.gesture}`)
    return {
      icon: 'fa-hand',
      text: t('gesture.detectingStatus', { label, seconds: countdown.secondsLeft }),
    }
  }
  return state.isBusy ? { icon: 'fa-hand', text: t('gesture.busyStatus') } : null
}

const resolveActiveStatus = (state: OrchestratorState, t: TranslateFn): ActiveStatusInfo | null => {
  if (state.voice.isListening)
    return { icon: 'fa-microphone-lines', text: t('askme.statusMicListening') }
  if (state.speech.isSpeaking) return { icon: 'fa-volume-high', text: t('askme.statusSpeaking') }
  return resolveGestureActivity(state, t)
}

const resolveWarning = (state: OrchestratorState, t: TranslateFn): string => {
  const msg = state.warning
  return msg?.i18nKey ? t(msg.i18nKey, msg.i18nParams) : ''
}

const resolveGuidance = (retry: boolean, time: string, t: TranslateFn) => {
  if (retry) return { text: t('gesture.retryVideo'), icon: 'fa-triangle-exclamation' }
  if (time) return { text: t('askme.keyCountdown', { time }), icon: 'fa-clock' }
  return null
}

const ToolbarStatusPill: FC<{ readonly state: OrchestratorState }> = ({ state }) => {
  const { t } = useTranslation()
  const time = useKeyCountdown(state.aiKey.expiresAt)
  const warning = resolveWarning(state, t)
  const retry = state.gesture.videoProgress === 'retry'
  const guidance = resolveGuidance(retry, time, t)
  const active = guidance ?? resolveActiveStatus(state, t)
  const status = warning ? { text: warning, icon: 'fa-triangle-exclamation' } : active
  if (!status) return null
  const variant = warning ? 'error' : guidance ? 'warning' : 'activity'
  return (
    <span
      className={`actions-page__status-pill actions-page__status-pill--${variant} rounded-pill px-3 py-1 small`}
      role={warning ? 'alert' : 'status'}
    >
      <i className={`fa-solid ${status.icon} me-1`} />
      {status.text}
    </span>
  )
}

const AssistantCameraSection: FC<{
  readonly state: OrchestratorState
  readonly isConnected: boolean
}> = ({ state, isConnected }) => {
  if (!state.cameraEnabled) return null
  return (
    <div className="row g-3 mb-2">
      <div className="col-12 col-lg-5">
        <GestureViewport
          videoRef={state.gesture.videoRef}
          canvasRef={state.gesture.canvasRef}
          isStreaming={state.gesture.isStreaming}
          interrupted={state.gesture.videoProgress !== 'playing'}
          streamStatus={state.gesture.streamStatus}
          modelState={state.gesture.modelState}
          countdown={state.gesture.countdown}
        />
      </div>
      <div className="col-12 col-lg-7">
        <GestureLegend isConnected={isConnected} hasKey={state.aiKey.hasKey} />
      </div>
    </div>
  )
}

// Card hợp nhất Trợ lý AI chứa khóa trên tiêu đề, công tắc, camera 2 cột và khung chat
export const AssistantCard: FC<{
  readonly state: OrchestratorState
  readonly isConnected: boolean
}> = ({ state, isConnected }) => {
  const { t } = useTranslation()

  return (
    <FeatureCard>
      <FeatureCardHeader
        variant="assistant"
        icon={<i className="fa-solid fa-robot fs-4" />}
        title={t('askme.title')}
        subtitle={t('askme.subtitle')}
        rightSlot={
          <KeySettings
            key={String(state.aiKey.hasKey)}
            keyState={state.aiKey}
            onSaveError={() => state.reportError({ i18nKey: 'askme.keySaveFailed' })}
          />
        }
      />
      <AssistantToolbar
        ttsEnabled={state.ttsEnabled}
        onTtsChange={state.setTtsEnabled}
        isListening={state.voice.isListening}
        onVoiceToggle={state.handleVoiceToggle}
        cameraEnabled={state.cameraEnabled}
        onCameraToggle={state.setCameraEnabled}
        isConnected={isConnected}
        statusNode={<ToolbarStatusPill state={state} />}
      />
      <AssistantCameraSection state={state} isConnected={isConnected} />
      <ChatList messages={state.chat.messages} />
      <ChatInput
        canStop={isConnected || state.isBusy || state.cameraEnabled}
        canSend={!state.chat.isThinking}
        onSend={(txt) => void state.sendText(txt)}
        onStop={state.stop}
      />
    </FeatureCard>
  )
}
