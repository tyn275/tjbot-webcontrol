import { useState, useCallback, useEffect, useRef, type MutableRefObject } from 'react'
import { dispatchRobotCommand } from '../../../services/mqtt/mqtt-client'
import { parseSpeechResult } from '../../../services/mqtt/speech-parser'
import { startMqttStatusWatcher, type CleanupFn } from '../../../services/mqtt/status-watcher'
import { buildAskMeListenCommand } from '../askme.commands'
import { ASKME_LIMITS } from '../askme.types'

export interface UseAskMeVoiceOptions {
  readonly botId: string
  readonly isConnected: boolean
  readonly onStart: () => void
  readonly onResult: (text: string) => void
  readonly onFail: (i18nKey: string) => void
}

interface VoiceRefs {
  readonly optsRef: MutableRefObject<UseAskMeVoiceOptions>
  readonly watcherRef: MutableRefObject<CleanupFn | null>
  readonly listeningRef: MutableRefObject<boolean>
}

const clearVoiceWatcher = (refs: VoiceRefs, setIsListening: (v: boolean) => void): void => {
  refs.watcherRef.current?.()
  refs.watcherRef.current = null
  refs.listeningRef.current = false
  setIsListening(false)
}

const handleSpeechPayload = (
  payload: string,
  refs: VoiceRefs,
  setIsListening: (v: boolean) => void
): void => {
  clearVoiceWatcher(refs, setIsListening)
  const text = parseSpeechResult(payload) ?? ''
  if (text) {
    refs.optsRef.current.onResult(text)
    return
  }
  refs.optsRef.current.onFail('askme.micNoSpeech')
}

const attachListenWatcher = (refs: VoiceRefs, setIsListening: (v: boolean) => void): void => {
  const { botId } = refs.optsRef.current
  const timeoutMs = ASKME_LIMITS.LISTEN_TIMEOUT_SEC * 1000 + ASKME_LIMITS.LISTEN_GRACE_MS
  refs.watcherRef.current = startMqttStatusWatcher({
    botId,
    timeoutMs,
    matcher: (p) => parseSpeechResult(p) !== null,
    onMatch: (p) => handleSpeechPayload(p, refs, setIsListening),
    onTimeout: () => {
      clearVoiceWatcher(refs, setIsListening)
      refs.optsRef.current.onFail('askme.micNoSpeech')
    },
  })
}

const useStopListen = (refs: VoiceRefs, setIsListening: (v: boolean) => void) => {
  return useCallback(
    (botId = refs.optsRef.current.botId): void => {
      const wasListening = refs.listeningRef.current
      clearVoiceWatcher(refs, setIsListening)
      const { isConnected } = refs.optsRef.current
      if (wasListening && isConnected) {
        dispatchRobotCommand(botId, buildAskMeListenCommand({ state: 'off' }), isConnected)
      }
    },
    [refs, setIsListening]
  )
}

const useStartListen = (refs: VoiceRefs, setIsListening: (v: boolean) => void) => {
  return useCallback((): boolean => {
    clearVoiceWatcher(refs, setIsListening)
    const { botId, isConnected, onStart, onFail } = refs.optsRef.current
    if (!isConnected) {
      onFail('askme.errorMqttDisconnected')
      return false
    }
    const cmd = buildAskMeListenCommand({ state: 'on' })
    if (!dispatchRobotCommand(botId, cmd, isConnected)) return false
    refs.listeningRef.current = true
    setIsListening(true)
    onStart()
    attachListenWatcher(refs, setIsListening)
    return true
  }, [refs, setIsListening])
}

// Hook lắng nghe nhận diện giọng nói qua micro robot và báo kết quả về trang điều phối
export const useAskMeVoice = (opts: UseAskMeVoiceOptions) => {
  const [isListening, setIsListening] = useState(false)
  const optsRef = useRef(opts)
  optsRef.current = opts
  const watcherRef = useRef<CleanupFn | null>(null)
  const listeningRef = useRef(false)
  const refsRef = useRef<VoiceRefs>({ optsRef, watcherRef, listeningRef })

  const startListen = useStartListen(refsRef.current, setIsListening)
  const stopListen = useStopListen(refsRef.current, setIsListening)

  const { botId } = opts
  useEffect(() => () => stopListen(botId), [botId, stopListen])

  return { isListening, startListen, stopListen }
}
