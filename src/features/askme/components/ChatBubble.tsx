import type { FC } from 'react'
import { useTranslation } from 'react-i18next'
import type { ChatMessage, ChatSource } from '../askme.types'

const SOURCE_ICON_MAP: Record<ChatSource, string> = {
  text: 'fa-keyboard',
  mic: 'fa-microphone',
  gesture: 'fa-hand',
}

export const NoticeRow: FC<{ readonly text: string; readonly isError: boolean }> = ({
  text,
  isError,
}) => {
  const modClass = isError ? 'askme__notice--error' : 'askme__notice--system'
  const icon = isError ? 'fa-triangle-exclamation' : 'fa-circle-info'

  return (
    <div className="d-flex justify-content-center">
      <div className={`askme__notice ${modClass} px-3 py-1 rounded-pill small`}>
        <i className={`fa-solid ${icon} me-1`} />
        <span>{text}</span>
      </div>
    </div>
  )
}

const BubbleMedia: FC<{ readonly message: ChatMessage }> = ({ message }) => {
  const { t } = useTranslation()
  if (message.imageDataUrl) {
    return (
      <img
        src={message.imageDataUrl}
        alt={t('askme.capturedImageAlt')}
        className="askme__bubble-img rounded mt-1 d-block"
      />
    )
  }
  if (!message.hadImage) return null
  return (
    <div className="askme__bubble-archived mt-1 small">
      <i className="fa-regular fa-image me-1" />
      {t('askme.capturedImageArchived')}
    </div>
  )
}

const resolveBubbleVisual = (message: ChatMessage) => {
  const isUser = message.role === 'user'
  return {
    rowClass: isUser ? 'askme__bubble-row--user' : 'askme__bubble-row--bot',
    bubbleClass: isUser ? 'askme__bubble--user' : 'askme__bubble--bot',
    pendingClass: message.isPending ? 'askme__bubble--pending' : '',
    icon: isUser ? SOURCE_ICON_MAP[message.source] : 'fa-robot',
    senderKey: isUser ? 'askme.senderUser' : 'askme.senderBot',
  }
}

// Thành phần hiển thị một dòng tin nhắn, bong bóng tạm hoặc thông báo hệ thống
export const ChatBubble: FC<{ readonly message: ChatMessage }> = ({ message }) => {
  const { t } = useTranslation()
  if (message.role === 'system' || message.role === 'error') {
    const text = message.i18nKey ? t(message.i18nKey, message.i18nParams) : message.text
    return <NoticeRow isError={message.role === 'error'} text={text ?? ''} />
  }
  const v = resolveBubbleVisual(message)
  const content = message.i18nKey ? t(message.i18nKey, message.i18nParams) : message.text

  return (
    <div className={`askme__bubble-row ${v.rowClass}`}>
      <div className={`askme__bubble ${v.bubbleClass} ${v.pendingClass}`.trim()}>
        <div className="askme__bubble-sender d-flex align-items-center gap-1">
          <i className={`fa-solid ${v.icon}`} />
          <span>{t(v.senderKey)}</span>
        </div>
        <div className="askme__bubble-text">{content}</div>
        <BubbleMedia message={message} />
      </div>
    </div>
  )
}
