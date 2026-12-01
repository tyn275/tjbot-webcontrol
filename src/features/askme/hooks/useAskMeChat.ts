import { useState, useCallback, useEffect, useRef, type MutableRefObject } from 'react'
import { handleAiError } from './askme-chat.errors'
import { generateContent } from '../../../services/ai/gemini-provider'
import type { AiImageContent } from '../../../services/ai/ai.types'
import { buildGeminiContext } from '../askme.context'
import type { ChatSource, VisionPromptPayload } from '../askme.types'
import { useChatStore, type ChatStoreApi } from './useChatStore'

export interface UseAskMeChatOptions {
  readonly apiKey: string
  readonly hasKey: boolean
  readonly ttsEnabled: boolean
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

const executeAiRequest = async (refs: RunnerRefs, params: RunAiParams): Promise<void> => {
  const { apiKey } = refs.optsRef.current
  const { controller, pendingId } = beginTurn(refs)
  try {
    const messages = buildGeminiContext(refs.store.messagesRef.current, params.overridePrompt)
    const resp = await generateContent(apiKey, { messages, image: params.image }, controller.signal)
    if (controller.signal.aborted) return
    refs.store.appendAiReply(pendingId, resp.text, params.source)
    if (refs.optsRef.current.ttsEnabled) refs.optsRef.current.onSpeak(resp.text)
  } catch (err) {
    if (!controller.signal.aborted) handleAiError(err, pendingId, refs.store)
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
      if (!refs.optsRef.current.hasKey) {
        refs.store.appendError('askme.errorMissingKey')
        return
      }
      await executeAiRequest(refs, params)
    },
    [refs]
  )

const useSendText = (refs: RunnerRefs, runAiTurn: (p: RunAiParams) => Promise<void>) =>
  useCallback(
    async (raw: string): Promise<void> => {
      const text = raw.trim()
      if (!text) return
      if (!refs.optsRef.current.hasKey) {
        refs.store.appendError('askme.errorMissingKey')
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

const useStopAction = (refs: RunnerRefs) =>
  useCallback(() => {
    if (!refs.abortRef.current) return
    cancelTurn(refs)
  }, [refs])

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
  const stop = useStopAction(refs)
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
