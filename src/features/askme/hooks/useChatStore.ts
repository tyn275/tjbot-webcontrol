import { useState, useCallback, useRef, type MutableRefObject } from 'react'
import {
  buildAiReplyMsg,
  buildGestureMsg,
  buildNoticeMessage,
  buildPendingMsg,
  buildUserTextMsg,
  pruneChatMessages,
  replaceChatById,
  type GestureMsgOpts,
} from './askme-chat.helpers'
import type { ChatMessage, ChatSource } from '../askme.types'

type CommitFn = (updater: (prev: readonly ChatMessage[]) => ChatMessage[]) => void

const useCommitStore = () => {
  const [messages, setMessages] = useState<readonly ChatMessage[]>([])
  const ref = useRef<readonly ChatMessage[]>([])
  const commit: CommitFn = useCallback((updater) => {
    const next = updater(ref.current)
    ref.current = next
    setMessages(next)
  }, [])
  return { messages, ref, commit }
}

const useAppendUser = (commit: CommitFn) =>
  useCallback(
    (text: string, source: ChatSource) =>
      commit((prev) => pruneChatMessages([...prev, buildUserTextMsg(text, source)])),
    [commit]
  )

const useAppendAi = (commit: CommitFn) =>
  useCallback(
    (id: number, text: string, source: ChatSource) =>
      commit((prev) => replaceChatById(prev, id, buildAiReplyMsg(id, text, source))),
    [commit]
  )

const useAppendGesture = (commit: CommitFn) =>
  useCallback(
    (i18nKey: string, opts: GestureMsgOpts = {}) =>
      commit((prev) => pruneChatMessages([...prev, buildGestureMsg(i18nKey, opts)])),
    [commit]
  )

const useAppendSystem = (commit: CommitFn) =>
  useCallback(
    (key: string, params?: Readonly<Record<string, string | number>>) =>
      commit((prev) => pruneChatMessages([...prev, buildNoticeMessage(key, params)])),
    [commit]
  )

const useAddPending = (commit: CommitFn) =>
  useCallback(
    (i18nKey: string, source: ChatSource = 'text'): number => {
      const msg = buildPendingMsg(i18nKey, source)
      commit((prev) => pruneChatMessages([...prev, msg]))
      return msg.id
    },
    [commit]
  )

const useResolvePending = (commit: CommitFn) =>
  useCallback(
    (id: number, text: string, source: ChatSource) =>
      commit((prev) => replaceChatById(prev, id, { ...buildUserTextMsg(text, source), id })),
    [commit]
  )

export interface ChatStoreApi {
  readonly messages: readonly ChatMessage[]
  readonly messagesRef: MutableRefObject<readonly ChatMessage[]>
  readonly appendUserText: (text: string, source: ChatSource) => void
  readonly appendAiReply: (pendingId: number, text: string, source: ChatSource) => void
  readonly appendGesture: (i18nKey: string, opts?: GestureMsgOpts) => void
  readonly appendSystem: (k: string, p?: Readonly<Record<string, string | number>>) => void
  readonly addPending: (i18nKey: string, source?: ChatSource) => number
  readonly resolvePendingUser: (id: number, text: string, source: ChatSource) => void
  readonly dropPending: (id: number) => void
}

// Hook quản lý danh sách tin nhắn và đồng bộ ref cho các thao tác liên tiếp
export const useChatStore = (): ChatStoreApi => {
  const { messages, ref, commit } = useCommitStore()
  return {
    messages,
    messagesRef: ref,
    appendUserText: useAppendUser(commit),
    appendAiReply: useAppendAi(commit),
    appendGesture: useAppendGesture(commit),
    appendSystem: useAppendSystem(commit),
    addPending: useAddPending(commit),
    resolvePendingUser: useResolvePending(commit),
    dropPending: useCallback(
      (id) => commit((prev) => prev.filter((msg) => msg.id !== id || !msg.isPending)),
      [commit]
    ),
  }
}
