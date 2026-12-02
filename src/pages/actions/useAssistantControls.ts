import { useCallback, useEffect, useRef, type MutableRefObject } from 'react'
import type { useAskMeChat } from '../../features/askme/hooks/useAskMeChat'
import { useAskMeVoice } from '../../features/askme/hooks/useAskMeVoice'

import type { AssistantNotice } from '../../features/askme/askme.types'

type ChatApi = ReturnType<typeof useAskMeChat>

const useVoiceStartCb = (chat: ChatApi, pendingIdRef: MutableRefObject<number | null>) =>
  useCallback(() => {
    pendingIdRef.current = chat.addPending('askme.listeningIndicator', 'mic')
  }, [chat, pendingIdRef])

const useVoiceResultCb = (chat: ChatApi, pendingIdRef: MutableRefObject<number | null>) =>
  useCallback(
    (text: string) => {
      const pendingId = pendingIdRef.current
      pendingIdRef.current = null
      if (pendingId !== null) chat.resolvePendingUser(pendingId, text, 'mic')
      else chat.appendUserText(text, 'mic')
      void chat.requestCurrentContext('mic')
    },
    [chat, pendingIdRef]
  )

const useVoiceFailCb = (
  chat: ChatApi,
  pendingIdRef: MutableRefObject<number | null>,
  show: (notice: AssistantNotice) => void
) =>
  useCallback(
    (i18nKey: string) => {
      const pendingId = pendingIdRef.current
      pendingIdRef.current = null
      if (pendingId !== null) chat.dropPending(pendingId)
      show({ i18nKey })
    },
    [chat, pendingIdRef, show]
  )

const useVoiceToggleAction = (
  chat: ChatApi,
  voice: ReturnType<typeof useAskMeVoice>,
  pendingIdRef: MutableRefObject<number | null>
) =>
  useCallback(
    (next: boolean) => {
      if (next) {
        voice.startListen()
        return
      }
      if (pendingIdRef.current !== null) chat.dropPending(pendingIdRef.current)
      pendingIdRef.current = null
      voice.stopListen()
    },
    [voice, chat, pendingIdRef]
  )

const usePendingVoice = (botId: string, dropPending: ChatApi['dropPending']) => {
  const pendingIdRef = useRef<number | null>(null)
  useEffect(
    () => () => {
      if (pendingIdRef.current !== null) dropPending(pendingIdRef.current)
      pendingIdRef.current = null
    },
    [botId, dropPending]
  )
  return pendingIdRef
}

// Quản lý luồng thu âm Mic qua robot và đồng bộ bong bóng chờ trong khung chat.
export const useAssistantControls = (
  opts: { botId: string; isConnected: boolean },
  chat: ChatApi,
  notice: { clear: () => void; show: (notice: AssistantNotice) => void }
) => {
  const pendingIdRef = usePendingVoice(opts.botId, chat.dropPending)
  const onStart = useVoiceStartCb(chat, pendingIdRef)
  const voice = useAskMeVoice({
    ...opts,
    onStart: () => {
      notice.clear()
      onStart()
    },
    onResult: useVoiceResultCb(chat, pendingIdRef),
    onFail: useVoiceFailCb(chat, pendingIdRef, notice.show),
  })
  const handleVoiceToggle = useVoiceToggleAction(chat, voice, pendingIdRef)
  return { voice, handleVoiceToggle }
}
