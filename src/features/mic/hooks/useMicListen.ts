import { useState, useCallback, useRef, type MutableRefObject } from 'react'
import { dispatchRobotCommand } from '../../../services/mqtt/mqtt-client'
import { startMqttStatusWatcher, type CleanupFn } from '../../../services/mqtt/status-watcher'
import { parseSpeechResult } from '../../../services/mqtt/speech-parser'
import { buildListenCommand } from '../mic.commands'
import { clampMicTimeout } from '../mic.utils'
import { DEFAULT_MIC_LANGUAGE, MIC_POWER_STATE, type MicLanguage } from '../mic.types'
import { useMicStopGuard } from './useMicStopGuard'

// Hook con quản lý các trạng thái nhập liệu và kết quả nhận diện
const useListenState = () => {
  const [timeout, setTimeoutVal] = useState(5)
  const [lang, setLang] = useState<MicLanguage>(DEFAULT_MIC_LANGUAGE)
  const [s2tOutput, setS2tOutput] = useState('')
  const [lastCommand, setLastCommand] = useState('')
  const [isListening, setIsListening] = useState(false)

  return {
    timeout,
    setTimeoutVal,
    lang,
    setLang,
    s2tOutput,
    setS2tOutput,
    lastCommand,
    setLastCommand,
    isListening,
    setIsListening,
  }
}

interface ActionDeps {
  readonly botId: string
  readonly isConnected: boolean
  readonly state: ReturnType<typeof useListenState>
  readonly cleanupRef: MutableRefObject<CleanupFn | null>
  readonly markStarted: (botId: string) => void
  readonly markFinished: () => void
}

const dispatchListenOff = (targetBotId: string, setLastCommand: (cmd: string) => void): void => {
  const cmd = buildListenCommand(MIC_POWER_STATE.OFF)
  setLastCommand(cmd)
  dispatchRobotCommand(targetBotId, cmd, true)
}

const useListenStop = (deps: ActionDeps) => {
  return useCallback(() => {
    deps.markFinished()
    deps.cleanupRef.current?.()
    deps.cleanupRef.current = null
    const cmd = buildListenCommand(MIC_POWER_STATE.OFF)
    deps.state.setLastCommand(cmd)
    dispatchRobotCommand(deps.botId, cmd, deps.isConnected)
    deps.state.setIsListening(false)
  }, [deps])
}

const triggerListenWatcher = (deps: ActionDeps, sec: number) => {
  deps.cleanupRef.current = startMqttStatusWatcher({
    botId: deps.botId,
    timeoutMs: sec * 1000 + 4000,
    matcher: (payload) => parseSpeechResult(payload) !== null,
    onMatch: (payload) => {
      deps.markFinished()
      deps.state.setS2tOutput(parseSpeechResult(payload) ?? '')
      deps.state.setIsListening(false)
    },
    onTimeout: () => {
      deps.markFinished()
      deps.state.setIsListening(false)
    },
  })
}

const useListenStart = (deps: ActionDeps) => {
  return useCallback(() => {
    deps.cleanupRef.current?.()
    deps.cleanupRef.current = null
    const sec = clampMicTimeout(deps.state.timeout)
    const cmd = buildListenCommand(MIC_POWER_STATE.ON, sec, deps.state.lang)
    deps.state.setLastCommand(cmd)
    deps.state.setS2tOutput('')
    if (!dispatchRobotCommand(deps.botId, cmd, deps.isConnected)) {
      deps.markFinished()
      return
    }
    deps.markStarted(deps.botId)
    deps.state.setIsListening(true)
    triggerListenWatcher(deps, sec)
  }, [deps])
}

// Hook quản lý tác vụ lắng nghe nhận diện giọng nói AI và hiển thị văn bản
export const useMicListen = (botId: string, isConnected = false, isActive = true) => {
  const state = useListenState()
  const cleanupRef = useRef<CleanupFn | null>(null)
  const { setIsListening, setLastCommand } = state
  const guard = useMicStopGuard({
    botId,
    isConnected,
    isActive,
    cleanupRef,
    onDeactivateLocal: () => setIsListening(false),
    onRemoteStop: (targetBotId) => dispatchListenOff(targetBotId, setLastCommand),
  })
  const deps: ActionDeps = { botId, isConnected, state, cleanupRef, ...guard }
  const startListen = useListenStart(deps)
  const stopListen = useListenStop(deps)

  return { ...state, startListen, stopListen }
}
