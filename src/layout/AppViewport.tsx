import { useAiKey } from '../hooks/useAiKey'
import type { FC } from 'react'
import type { TabId } from './sidebar/Sidebar'
import { IntroPage } from '../features/intro/IntroPage'
import { GymPage } from '../pages/gym/GymPage'
import { GymPlaceholderCard } from '../pages/gym/GymPlaceholderCard'
import { ActionsPage } from '../pages/actions/ActionsPage'

interface Props {
  readonly activeTab: TabId
  readonly hasVisitedIntro: boolean
  readonly botId: string
  readonly isConnected: boolean
}

// Khung điều hướng hiển thị nội dung giao diện theo tab đang chọn
export const AppViewport: FC<Props> = ({ activeTab, hasVisitedIntro, botId, isConnected }) => {
  const aiKey = useAiKey()
  return (
    <div className="app-root__viewport">
      {hasVisitedIntro && (
        <div className={`h-100 ${activeTab !== 'intro' ? 'd-none' : ''}`}>
          <IntroPage />
        </div>
      )}
      <div className={`h-100 ${activeTab !== 'gym' ? 'd-none' : ''}`}>
        <GymPage botId={botId} isConnected={isConnected} isActive={activeTab === 'gym'} />
      </div>
      {activeTab === 'actions' && (
        <ActionsPage aiKey={aiKey} botId={botId} isConnected={isConnected} />
      )}
      {activeTab === 'wifi' && <GymPlaceholderCard titleKey="navWifi" />}
    </div>
  )
}
