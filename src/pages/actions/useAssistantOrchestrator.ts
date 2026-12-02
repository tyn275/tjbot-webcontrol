import { useState, useCallback, useEffect } from 'react'
import type { useAiKey } from '../../hooks/useAiKey'
import { useAskMeChat } from '../../features/askme/hooks/useAskMeChat'
import { useAskMeSpeech } from '../../features/askme/hooks/useAskMeSpeech'
import { useAssistantControls } from './useAssistantControls'
import { useGestureVision } from '../../features/gesture/hooks/useGestureVision'
import { useGestureRouter } from './useGestureRouter'
import { stopAssistant } from './stopAssistant'
import { useRobotDisconnect } from './useRobotDisconnect'
import { useAutoClearNotice } from './useAutoClearNotice'
import type { AssistantNotice } from '../../features/askme/askme.types'

interface OrchestratorOptions {
  readonly botId: string
  readonly isConnected: boolean
}

const useCoreFeatures = (
  opts: OrchestratorOptions,
  onError: (notice: AssistantNotice) => void,
  aiKey: ReturnType<typeof useAiKey>
) => {
  const [ttsEnabled, setTtsEnabled] = useState(true)
  const [cameraEnabled, setCameraEnabled] = useState(false)
  const speech = useAskMeSpeech(opts)
  const chat = useAskMeChat({
    getValidKey: aiKey.getValidKey,
    ttsEnabled,
    onSpeak: speech.speak,
    onError,
  })
  return { aiKey, ttsEnabled, setTtsEnabled, cameraEnabled, setCameraEnabled, speech, chat }
}

interface VisionBridgeArgs {
  readonly opts: OrchestratorOptions
  readonly core: ReturnType<typeof useCoreFeatures>
  readonly controls: ReturnType<typeof useAssistantControls>
  readonly isBusy: boolean
}

const useStopWebTasks = (
  core: VisionBridgeArgs['core'],
  controls: VisionBridgeArgs['controls'],
  isConnected: boolean
) => {
  const { stop } = core.chat
  const { stopTracking } = core.speech
  const { handleVoiceToggle } = controls
  const { setCameraEnabled } = core
  useRobotDisconnect(isConnected, () => {
    setCameraEnabled(false)
    handleVoiceToggle(false)
    stopTracking()
  })
  return useCallback(() => {
    stop()
    handleVoiceToggle(false)
    stopTracking()
  }, [stop, handleVoiceToggle, stopTracking])
}

const useVisionBridge = (
  { opts, core, controls, isBusy }: VisionBridgeArgs,
  onError: (notice: AssistantNotice) => void
) => {
  const onRest = useStopWebTasks(core, controls, opts.isConnected)
  const router = useGestureRouter({ chat: core.chat, voice: controls.voice, onRest, onError })
  const onDisableRequest = useCallback(() => core.setCameraEnabled(false), [core])
  return useGestureVision({
    ...opts,
    hasKey: core.aiKey.hasKey,
    enabled: core.cameraEnabled,
    isBusy,
    onDisableRequest,
    ...router,
  })
}

const createSendText = (core: VisionBridgeArgs['core'], clear: () => void) => (text: string) => {
  clear()
  return core.chat.sendText(text)
}

const assistantActions = (
  { opts, core, controls, isBusy }: VisionBridgeArgs,
  clear: () => void
) => {
  const stop = () => {
    clear()
    stopAssistant({
      ...opts,
      active: isBusy || core.cameraEnabled,
      report: core.chat.appendSystem,
      stopChat: core.chat.stop,
      stopMic: controls.handleVoiceToggle,
      stopTrackingSpeech: core.speech.stopTracking,
      setCameraEnabled: core.setCameraEnabled,
    })
  }
  return { sendText: createSendText(core, clear), stop }
}

const useKeyNotice = (aiKey: ReturnType<typeof useAiKey>) => {
  const notice = useAutoClearNotice<AssistantNotice>(5000)
  const { expired, acknowledgeExpiry } = aiKey
  const { show } = notice
  useEffect(() => {
    if (!expired) return
    show({ i18nKey: 'askme.keyExpired' })
    acknowledgeExpiry()
  }, [expired, acknowledgeExpiry, show])
  return notice
}

// Điều phối tác vụ theo phiên robot và giữ lịch sử khi cảnh báo tạm biến mất.
export const useAssistantOrchestrator = (
  opts: OrchestratorOptions,
  aiKey: ReturnType<typeof useAiKey>
) => {
  const notice = useKeyNotice(aiKey)
  const core = useCoreFeatures(opts, notice.show, aiKey)
  const controls = useAssistantControls(opts, core.chat, notice)
  const isBusy = core.chat.isThinking || controls.voice.isListening || core.speech.isSpeaking
  const gesture = useVisionBridge({ opts, core, controls, isBusy }, notice.show)
  const actions = assistantActions({ opts, core, controls, isBusy }, notice.clear)
  return {
    ...core,
    ...controls,
    gesture,
    ...actions,
    isBusy,
    warning: notice.value,
    reportError: notice.show,
  }
}
