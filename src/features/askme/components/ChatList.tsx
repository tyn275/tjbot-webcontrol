import { useEffect, useRef, type FC } from 'react'
import { useTranslation } from 'react-i18next'
import type { ChatMessage } from '../askme.types'
import { ChatBubble } from './ChatBubble'

interface Props {
  readonly messages: readonly ChatMessage[]
}

// Khung cuộn hiển thị toàn bộ lịch sử trò chuyện hợp nhất
export const ChatList: FC<Props> = ({ messages }) => {
  const { t } = useTranslation()
  const listRef = useRef<HTMLDivElement | null>(null)
  const lastMsg = messages[messages.length - 1]

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages.length, lastMsg?.id, lastMsg?.isPending, lastMsg?.text])

  return (
    <div ref={listRef} className="askme__chat-list rounded p-3 mb-2">
      {messages.length === 0 && (
        <div className="text-muted text-center small my-auto askme__empty">
          <i className="fa-regular fa-comments d-block fs-4 mb-2" />
          {t('askme.emptyState')}
        </div>
      )}
      {messages.map((msg) => (
        <ChatBubble key={msg.id} message={msg} />
      ))}
    </div>
  )
}
