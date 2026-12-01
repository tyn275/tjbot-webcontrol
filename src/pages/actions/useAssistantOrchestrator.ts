import { useState, useCallback, useRef, useEffect } from 'react'
import { useAiKey } from '../../hooks/useAiKey'
import { useAskMeChat } from '../../features/askme/hooks/useAskMeChat'
import { useAskMeSpeech } from '../../features/askme/hooks/useAskMeSpeech'
import { useAssistantControls } from './useAssistantControls'
import { useGestureVision } from '../../features/gesture/hooks/useGestureVision'
import { useGestureRouter } from './useGestureRouter'
import { stopAssistant } from './stopAssistant'
import { useRobotDisconnect } from './useRobotDisconnect'
import { useAutoClearNotice } from './useAutoClearNotice'
import type { ChatMessage } from '../../features/askme/askme.types'

interface OrchestratorOptions {
  readonly botId: string
  readonly isConnected: boolean
}

const useCoreFeatures = (opts: OrchestratorOptions) => {
  const aiKey = useAiKey()
  const [ttsEnabled, setTtsEnabled] = useState(true)
  const [cameraEnabled, setCameraEnabled] = useState(false)
  const speech = useAskMeSpeech(opts)
  const chat = useAskMeChat({
    apiKey: aiKey.apiKey,
    hasKey: aiKey.hasKey,
    ttsEnabled,
    onSpeak: speech.speak,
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

const useVisionBridge = ({ opts, core, controls, isBusy }: VisionBridgeArgs) => {
  const onRest = useStopWebTasks(core, controls, opts.isConnected)
  const { onFire, onNotice } = useGestureRouter({ chat: core.chat, voice: controls.voice, onRest })
  const onDisableRequest = useCallback(() => core.setCameraEnabled(false), [core])
  return useGestureVision({
    ...opts,
    hasKey: core.aiKey.hasKey,
    enabled: core.cameraEnabled,
    isBusy,
    onDisableRequest,
    onFire,
    onNotice,
  })
}

const useToolbarNotice = (messages: readonly ChatMessage[]) => {
  const notice = useAutoClearNotice<ChatMessage>(5000)
  const previous = useRef(messages)
  const { show } = notice
  useEffect(() => {
    const errors = messages.filter((msg) => msg.role === 'error' && !previous.current.includes(msg))
    previous.current = messages
    const latest = errors[errors.length - 1]
    if (latest) show(latest)
  }, [messages, show])
  return notice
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

// Điều phối tác vụ theo phiên robot và giữ lịch sử khi cảnh báo tạm biến mất.
export const useAssistantOrchestrator = (opts: OrchestratorOptions) => {
  const core = useCoreFeatures(opts)
  const notice = useToolbarNotice(core.chat.messages)
  const controls = useAssistantControls(opts, core.chat, notice.clear)
  const isBusy = core.chat.isThinking || controls.voice.isListening || core.speech.isSpeaking
  const gesture = useVisionBridge({ opts, core, controls, isBusy })
  const actions = assistantActions({ opts, core, controls, isBusy }, notice.clear)
  return { ...core, ...controls, gesture, ...actions, isBusy, warning: notice.value }
}
