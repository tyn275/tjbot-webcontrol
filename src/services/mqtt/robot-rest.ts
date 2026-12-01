import { buildCommand } from './command'
import { dispatchRobotCommand } from './mqtt-client'

// Gom các lệnh ngắt loa, tắt đèn và dừng vẫy tay.
export const buildRobotRestCommands = (): readonly string[] => [
  buildCommand('Silent'),
  buildCommand('Head', 'off', 'black'),
  buildCommand('Wavehand', 'off'),
]

// Thử gửi từng lệnh để các bộ phận có thể dừng độc lập.
export const dispatchRobotRest = (botId: string): boolean => {
  let sent = true
  for (const command of buildRobotRestCommands()) {
    if (!dispatchRobotCommand(botId, command)) sent = false
  }
  return sent
}
