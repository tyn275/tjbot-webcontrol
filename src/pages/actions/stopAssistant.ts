import { dispatchRobotRest } from '../../services/mqtt/robot-rest'

interface StopAssistantOptions {
  readonly botId: string
  readonly isConnected: boolean
  readonly active: boolean
  readonly report: (key: string) => void
  readonly stopChat: () => void
  readonly stopMic: (enabled: boolean) => void
  readonly stopTrackingSpeech: () => void
  readonly setCameraEnabled: (enabled: boolean) => void
}

// Dừng cục bộ trước khi yêu cầu robot về nghỉ để xử lý cả khi mất mạng.
export const stopAssistant = (opts: StopAssistantOptions): void => {
  opts.setCameraEnabled(false)
  opts.stopChat()
  opts.stopMic(false)
  opts.stopTrackingSpeech()
  const sent = opts.isConnected && dispatchRobotRest(opts.botId)
  if (opts.active) opts.report('askme.stoppedNotice')
  else if (sent) opts.report('askme.restSent')
}
