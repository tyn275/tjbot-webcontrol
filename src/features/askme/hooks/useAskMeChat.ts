import { useState, useCallback, useEffect, useRef, type MutableRefObject } from 'react'
import { resolveAiErrorNotice } from './askme-chat.errors'
import { generateContent } from '../../../services/ai/gemini-provider'
import type { AiImageContent } from '../../../services/ai/ai.types'
import { buildGeminiContext } from '../askme.context'
import type { AssistantNotice, ChatSource, VisionPromptPayload } from '../askme.types'
import { useChatStore, type ChatStoreApi } from './useChatStore'

export interface UseAskMeChatOptions {
  readonly getValidKey: () => string
  readonly ttsEnabled: boolean
  readonly onError: (notice: AssistantNotice) => void
  readonly onSpeak: (text: string) => void
}

interface RunAiParams {
  readonly source: ChatSource
  readonly overridePrompt?: string
  readonly image?: AiImageContent
}

interface ActiveTurn {
  readonly controller: AbortController
  readonly pendingId: number
}

interface RunnerRefs {
  readonly store: ChatStoreApi
  readonly optsRef: MutableRefObject<UseAskMeChatOptions>
  readonly abortRef: MutableRefObject<ActiveTurn | null>
  readonly setIsThinking: (v: boolean) => void
}

const beginTurn = (refs: RunnerRefs) => {
  cancelTurn(refs)
  const controller = new AbortController()
  const pendingId = refs.store.addPending('askme.typingIndicator', 'text')
  refs.abortRef.current = { controller, pendingId }
  refs.setIsThinking(true)
  return { controller, pendingId }
}

const reportFailure = (refs: RunnerRefs, pendingId: number, err: unknown): void => {
  refs.store.dropPending(pendingId)
  const notice = resolveAiErrorNotice(err)
  if (notice) refs.optsRef.current.onError(notice)
}

const executeAiRequest = async (refs: RunnerRefs, params: RunAiParams & { apiKey: string }) => {
  const { controller, pendingId } = beginTurn(refs)
  try {
    const messages = buildGeminiContext(refs.store.messagesRef.current, params.overridePrompt)
    const request = { messages, image: params.image }
    const resp = await generateContent(params.apiKey, request, controller.signal)
    if (controller.signal.aborted) return
    refs.store.appendAiReply(pendingId, resp.text, params.source)
    if (refs.optsRef.current.ttsEnabled) refs.optsRef.current.onSpeak(resp.text)
  } catch (err) {
    if (!controller.signal.aborted) reportFailure(refs, pendingId, err)
  } finally {
    if (refs.abortRef.current?.controller === controller) {
      refs.abortRef.current = null
      refs.setIsThinking(false)
    }
  }
}

const useRunAiTurn = (refs: RunnerRefs) =>
  useCallback(
    async (params: RunAiParams): Promise<void> => {
      const apiKey = refs.optsRef.current.getValidKey()
      if (!apiKey) {
        refs.optsRef.current.onError({ i18nKey: 'askme.errorMissingKey' })
        return
      }
      await executeAiRequest(refs, { ...params, apiKey })
    },
    [refs]
  )

const useSendText = (refs: RunnerRefs, runAiTurn: (p: RunAiParams) => Promise<void>) =>
  useCallback(
    async (raw: string): Promise<void> => {
      const text = raw.trim()
      if (!text) return
      if (!refs.optsRef.current.getValidKey()) {
        refs.optsRef.current.onError({ i18nKey: 'askme.errorMissingKey' })
        return
      }
      refs.store.appendUserText(text, 'text')
      await runAiTurn({ source: 'text' })
    },
    [refs, runAiTurn]
  )

const cancelTurn = (refs: RunnerRefs): void => {
  const turn = refs.abortRef.current
  if (!turn) return
  turn.controller.abort()
  refs.abortRef.current = null
  refs.store.dropPending(turn.pendingId)
  refs.setIsThinking(false)
}

const useSendImage = (runAiTurn: (p: RunAiParams) => Promise<void>) =>
  useCallback(
    (p: VisionPromptPayload, source: ChatSource) =>
      runAiTurn({
        source,
        overridePrompt: p.prompt,
        image: { mimeType: 'image/jpeg', base64Data: p.imageBase64 },
      }),
    [runAiTurn]
  )

const useChatApiActions = (refs: RunnerRefs) => {
  const runAiTurn = useRunAiTurn(refs)
  const sendText = useSendText(refs, runAiTurn)
  const sendPrompt = useCallback(
    (p: string, source: ChatSource) => runAiTurn({ source, overridePrompt: p }),
    [runAiTurn]
  )
  const sendImage = useSendImage(runAiTurn)
  const requestCurrentContext = useCallback(
    (source: ChatSource) => runAiTurn({ source }),
    [runAiTurn]
  )
  const stop = useCallback(() => cancelTurn(refs), [refs])
  return { sendText, sendPrompt, sendImage, requestCurrentContext, stop }
}

// Hook điều phối lịch sử chat, gọi API Gemini và kích hoạt đọc loa tự động
export const useAskMeChat = (opts: UseAskMeChatOptions) => {
  const store = useChatStore()
  const [isThinking, setIsThinking] = useState(false)
  const abortRef = useRef<ActiveTurn | null>(null)
  const optsRef = useRef(opts)
  optsRef.current = opts
  const refsRef = useRef<RunnerRefs>({ store, optsRef, abortRef, setIsThinking })
  const actions = useChatApiActions(refsRef.current)
  useEffect(() => () => abortRef.current?.controller.abort(), [])
  return { ...store, isThinking, ...actions }
}
