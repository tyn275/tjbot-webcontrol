import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { buildGreetingPrompt, buildVisionPrompt } from '../../features/askme/askme.prompts'
import type { useAskMeChat } from '../../features/askme/hooks/useAskMeChat'
import type { useAskMeVoice } from '../../features/askme/hooks/useAskMeVoice'
import type { GestureFiredEvent, GestureNotice } from '../../features/gesture/gesture.types'

type ChatApi = ReturnType<typeof useAskMeChat>
type VoiceApi = ReturnType<typeof useAskMeVoice>

interface GestureRouterOptions {
  readonly chat: ChatApi
  readonly voice: VoiceApi
  readonly onRest: () => void
}

const dispatchVisionEvent = (chat: ChatApi, ev: GestureFiredEvent, summary: string): void => {
  chat.appendGesture('gesture.fired.Pointing_Up', {
    imageBase64: ev.imageBase64,
    contextText: summary,
    inContext: true,
  })
  if (ev.imageBase64) {
    void chat.sendImage({ prompt: buildVisionPrompt(), imageBase64: ev.imageBase64 }, 'gesture')
  }
}

const dispatchGreetingEvent = (chat: ChatApi): void => {
  const prompt = buildGreetingPrompt(new Date().getHours())
  chat.appendGesture('gesture.fired.Open_Palm', { contextText: prompt, inContext: true })
  void chat.sendPrompt(prompt, 'gesture')
}

const handleGestureFired = (
  ev: GestureFiredEvent,
  deps: GestureRouterOptions & { readonly visionSummary: string }
): void => {
  if (ev.gesture === 'Open_Palm') return dispatchGreetingEvent(deps.chat)
  if (ev.gesture === 'Victory') {
    deps.chat.appendGesture('gesture.fired.Victory', { inContext: false })
    deps.voice.startListen()
    return
  }
  if (ev.gesture === 'Pointing_Up') return dispatchVisionEvent(deps.chat, ev, deps.visionSummary)
  if (ev.gesture === 'Closed_Fist') deps.onRest()
  deps.chat.appendGesture(`gesture.fired.${ev.gesture}`, { inContext: false })
  deps.chat.appendSystem(`gesture.done.${ev.gesture}`)
}

// Hook ánh xạ các sự kiện cử chỉ sang dòng lịch sử chat và lời gọi AI hoặc Mic
export const useGestureRouter = ({ chat, voice, onRest }: GestureRouterOptions) => {
  const { t } = useTranslation()
  const onFire = useCallback(
    (ev: GestureFiredEvent) =>
      handleGestureFired(ev, {
        chat,
        voice,
        onRest,
        visionSummary: t('askme.visionContextSummary'),
      }),
    [chat, voice, onRest, t]
  )
  const onNotice = useCallback(
    (notice: GestureNotice) => chat.appendError(`gesture.notice.${notice.key}`, notice.params),
    [chat]
  )
  return { onFire, onNotice }
}
