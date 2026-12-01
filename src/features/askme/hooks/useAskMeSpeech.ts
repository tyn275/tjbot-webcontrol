import { useState, useCallback, useEffect, useRef, type MutableRefObject } from 'react'
import { sanitizeForTts } from '../../../services/ai/tts-sanitizer'
import { estimateTtsDurationMs, watchAudioPlayback } from '../../../services/audio/tts-timing'
import { dispatchRobotCommand } from '../../../services/mqtt/mqtt-client'
import type { CleanupFn } from '../../../services/mqtt/status-watcher'
import { buildAskMeSilentCommand, buildAskMeTtsCommand } from '../askme.commands'
import { ASKME_DEFAULTS } from '../askme.types'

interface SpeechOptions {
  readonly botId: string
  readonly isConnected: boolean
}

interface SpeechRefs {
  readonly botRef: MutableRefObject<SpeechOptions>
  readonly watcherRef: MutableRefObject<CleanupFn | null>
  readonly speakingRef: MutableRefObject<boolean>
}

const stopWatcherOnly = (refs: SpeechRefs, setIsSpeaking: (v: boolean) => void): void => {
  refs.watcherRef.current?.()
  refs.watcherRef.current = null
  refs.speakingRef.current = false
  setIsSpeaking(false)
}

const useSpeakAction = (refs: SpeechRefs, setIsSpeaking: (v: boolean) => void) => {
  return useCallback(
    (rawText: string): void => {
      const clean = sanitizeForTts(rawText)
      const { botId, isConnected } = refs.botRef.current
      if (!clean || !isConnected) return
      stopWatcherOnly(refs, setIsSpeaking)
      const cmd = buildAskMeTtsCommand({ text: clean })
      if (!dispatchRobotCommand(botId, cmd, isConnected)) return
      refs.speakingRef.current = true
      setIsSpeaking(true)
      const ms = estimateTtsDurationMs(clean, ASKME_DEFAULTS.TTS_LANG)
      refs.watcherRef.current = watchAudioPlayback(botId, ms, () =>
        stopWatcherOnly(refs, setIsSpeaking)
      )
    },
    [refs, setIsSpeaking]
  )
}

const useSilentAction = (refs: SpeechRefs, setIsSpeaking: (v: boolean) => void) => {
  return useCallback(
    (botId = refs.botRef.current.botId): void => {
      const wasSpeaking = refs.speakingRef.current
      stopWatcherOnly(refs, setIsSpeaking)
      const { isConnected } = refs.botRef.current
      if (wasSpeaking && isConnected) {
        dispatchRobotCommand(botId, buildAskMeSilentCommand(), isConnected)
      }
    },
    [refs, setIsSpeaking]
  )
}

// Hook điều khiển đọc câu trả lời qua loa robot và theo dõi trạng thái đang phát
export const useAskMeSpeech = (opts: SpeechOptions) => {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const botRef = useRef(opts)
  botRef.current = opts
  const watcherRef = useRef<CleanupFn | null>(null)
  const speakingRef = useRef(false)
  const refsRef = useRef<SpeechRefs>({ botRef, watcherRef, speakingRef })

  const speak = useSpeakAction(refsRef.current, setIsSpeaking)
  const silent = useSilentAction(refsRef.current, setIsSpeaking)

  const { botId } = opts
  useEffect(() => () => silent(botId), [botId, silent])

  const stopTracking = useCallback(() => stopWatcherOnly(refsRef.current, setIsSpeaking), [])
  return { isSpeaking, speak, stopTracking }
}
