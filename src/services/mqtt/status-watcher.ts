import { subscribeMqttMessage } from './mqtt-client'
import { getStatusTopic } from './mqtt-topics'

export type CleanupFn = () => void

export interface StatusWatcherOptions {
  readonly botId: string
  readonly timeoutMs: number
  readonly matcher: (payload: string) => boolean
  readonly onMatch: (payload: string) => void
  readonly onTimeout: () => void
}

// Khởi chạy bộ lắng nghe gói tin trạng thái MQTT kèm đồng hồ dự phòng
export const startMqttStatusWatcher = (opts: StatusWatcherOptions): CleanupFn => {
  const statusTopic = getStatusTopic(opts.botId)
  const timer = setTimeout(() => {
    cleanup()
    opts.onTimeout()
  }, opts.timeoutMs)

  const unsubscribe = subscribeMqttMessage((topic, payload) => {
    if (topic === statusTopic && opts.matcher(payload)) {
      cleanup()
      opts.onMatch(payload)
    }
  })

  const cleanup = () => {
    clearTimeout(timer)
    unsubscribe()
  }
  return cleanup
}
