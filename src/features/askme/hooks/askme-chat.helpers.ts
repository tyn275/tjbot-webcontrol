import { ASKME_LIMITS, type ChatMessage, type ChatSource } from '../askme.types'

let nextMessageSeq = 1

export interface GestureMsgOpts {
  readonly imageBase64?: string
  readonly contextText?: string
  readonly inContext?: boolean
}

// Sinh mã định danh tăng dần cho mỗi tin nhắn trong phiên
export const createMessageId = (): number => {
  const current = nextMessageSeq
  nextMessageSeq += 1
  return current
}

// Chuẩn hóa chuỗi base64 ảnh chụp thành data URL hiển thị trong thẻ img
export const toJpegDataUrl = (imageBase64: string): string => {
  return imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`
}

const stripOldImages = (list: readonly ChatMessage[]): ChatMessage[] => {
  let keptImages = 0
  const reversed = [...list].reverse().map((msg) => {
    if (!msg.imageDataUrl) return msg
    keptImages += 1
    if (keptImages <= ASKME_LIMITS.MAX_IMAGE_MESSAGES) return msg
    return { ...msg, imageDataUrl: undefined, hadImage: true }
  })
  return reversed.reverse()
}

// Giới hạn tối đa 50 tin nhắn và nén ảnh các tin nhắn cũ
export const pruneChatMessages = (list: readonly ChatMessage[]): ChatMessage[] => {
  return stripOldImages(list.slice(-ASKME_LIMITS.MAX_MESSAGES))
}

// Thay thế một tin nhắn theo id bằng bản ghi mới
export const replaceChatById = (
  list: readonly ChatMessage[],
  targetId: number,
  replacement: ChatMessage
): ChatMessage[] => pruneChatMessages(list.map((m) => (m.id === targetId ? replacement : m)))

export const buildUserTextMsg = (text: string, source: ChatSource): ChatMessage => ({
  id: createMessageId(),
  role: 'user',
  source,
  text,
  inContext: true,
  isPending: false,
})

export const buildAiReplyMsg = (id: number, text: string, source: ChatSource): ChatMessage => ({
  id,
  role: 'ai',
  source,
  text,
  inContext: true,
  isPending: false,
})

export const buildGestureMsg = (i18nKey: string, opts: GestureMsgOpts = {}): ChatMessage => ({
  id: createMessageId(),
  role: 'user',
  source: 'gesture',
  i18nKey,
  imageDataUrl: opts.imageBase64 ? toJpegDataUrl(opts.imageBase64) : undefined,
  hadImage: Boolean(opts.imageBase64),
  contextText: opts.contextText,
  inContext: opts.inContext ?? false,
  isPending: false,
})

export const buildPendingMsg = (i18nKey: string, source: ChatSource): ChatMessage => ({
  id: createMessageId(),
  role: source === 'text' && i18nKey === 'askme.typingIndicator' ? 'ai' : 'user',
  source,
  i18nKey,
  inContext: false,
  isPending: true,
})

// Tạo tin nhắn hệ thống hoặc thông báo lỗi theo khóa đa ngôn ngữ
export const buildNoticeMessage = (
  role: 'system' | 'error',
  i18nKey: string,
  i18nParams?: Readonly<Record<string, string | number>>
): ChatMessage => ({
  id: createMessageId(),
  role,
  source: 'text',
  i18nKey,
  i18nParams,
  inContext: false,
  isPending: false,
})
