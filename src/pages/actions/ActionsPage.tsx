import type { FC } from 'react'
import type { useAiKey } from '../../hooks/useAiKey'
import { AssistantCard } from './AssistantCard'
import { useAssistantOrchestrator } from './useAssistantOrchestrator'

interface Props {
  readonly aiKey: ReturnType<typeof useAiKey>
  readonly botId: string
  readonly isConnected: boolean
}

// Trang Hành động hiển thị một thẻ Trợ lý AI hợp nhất toàn chiều ngang như Phòng tập
export const ActionsPage: FC<Props> = ({ botId, isConnected, aiKey }) => {
  const state = useAssistantOrchestrator({ botId, isConnected }, aiKey)

  return (
    <div className="actions-page container-fluid px-0">
      <div className="row m-0">
        <div className="col-12 px-0">
          <AssistantCard state={state} isConnected={isConnected} />
        </div>
      </div>
    </div>
  )
}
