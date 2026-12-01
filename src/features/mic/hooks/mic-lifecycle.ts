// Bộ theo dõi trạng thái tác vụ mic đang chạy trên một robot cụ thể
export interface MicTaskTracker {
  activeBotId: string | null
}

// Đầu vào kiểm tra chuyển trạng thái vòng đời mic
export interface MicLifecycleInput {
  readonly botId: string
  readonly isConnected: boolean
  readonly isActive: boolean
}

// Quyết định dọn dẹp cục bộ và gửi lệnh tắt tới robot
export interface MicStopDecision {
  readonly shouldDeactivateLocal: boolean
  readonly stopBotId: string | null
}

export const createMicTaskTracker = (): MicTaskTracker => ({
  activeBotId: null,
})

export const markMicTaskStarted = (tracker: MicTaskTracker, botId: string): void => {
  tracker.activeBotId = botId
}

export const markMicTaskFinished = (tracker: MicTaskTracker): void => {
  tracker.activeBotId = null
}

// Quyết định có cần dọn trạng thái cục bộ và gửi lệnh tắt khi đổi tab, đổi robot hoặc mất kết nối
export const decideStopOnEffect = (
  tracker: MicTaskTracker,
  input: MicLifecycleInput
): MicStopDecision => {
  const runningBot = tracker.activeBotId
  if (!runningBot) return { shouldDeactivateLocal: false, stopBotId: null }
  if (!input.isConnected) {
    tracker.activeBotId = null
    return { shouldDeactivateLocal: true, stopBotId: null }
  }
  if (!input.isActive || runningBot !== input.botId) {
    tracker.activeBotId = null
    return { shouldDeactivateLocal: true, stopBotId: runningBot }
  }
  return { shouldDeactivateLocal: false, stopBotId: null }
}

// Quyết định có cần gửi lệnh tắt lần cuối khi component bị gỡ khỏi cây DOM
export const decideStopOnUnmount = (
  tracker: MicTaskTracker,
  isConnected: boolean
): string | null => {
  const runningBot = tracker.activeBotId
  tracker.activeBotId = null
  if (!runningBot || !isConnected) return null
  return runningBot
}
