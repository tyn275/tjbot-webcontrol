import { buildCommand } from '../../services/mqtt/command'
import { buildRobotRestCommands } from '../../services/mqtt/robot-rest'
import type { GestureBlockedReason, GestureId } from './gesture.types'

export interface GestureRuleDef {
  readonly id: GestureId
  readonly iconClass: string
  readonly labelKey: string
  readonly effectKey: string
  readonly needsAi: boolean
  readonly capturesImage: boolean
  readonly buildCommands: () => readonly string[]
}

export interface GestureAccessStatus {
  readonly isConnected: boolean
  readonly hasKey: boolean
}

// Bảng quy tắc cử chỉ dùng chung duy nhất cho cả xử lý lệnh lẫn bảng chú giải giao diện
export const GESTURE_RULES: readonly GestureRuleDef[] = [
  {
    id: 'Open_Palm',
    iconClass: 'fa-hand',
    labelKey: 'gesture.label.Open_Palm',
    effectKey: 'gesture.effect.Open_Palm',
    needsAi: true,
    capturesImage: false,
    buildCommands: () => [buildCommand('Head', 'on', 'green'), buildCommand('Wavehand', 'fast', 2)],
  },
  {
    id: 'Victory',
    iconClass: 'fa-hand-peace',
    labelKey: 'gesture.label.Victory',
    effectKey: 'gesture.effect.Victory',
    needsAi: true,
    capturesImage: false,
    buildCommands: () => [buildCommand('Head', 'on', 'blue')],
  },
  {
    id: 'Pointing_Up',
    iconClass: 'fa-hand-point-up',
    labelKey: 'gesture.label.Pointing_Up',
    effectKey: 'gesture.effect.Pointing_Up',
    needsAi: true,
    capturesImage: true,
    buildCommands: () => [buildCommand('Head', 'on', 'yellow')],
  },
  {
    id: 'Thumb_Up',
    iconClass: 'fa-thumbs-up',
    labelKey: 'gesture.label.Thumb_Up',
    effectKey: 'gesture.effect.Thumb_Up',
    needsAi: false,
    capturesImage: false,
    buildCommands: () => [
      buildCommand('Rainbow', '7Color'),
      buildCommand('Wavehand', 'fast', 3),
      buildCommand('Play', 'hello.mp3'),
    ],
  },
  {
    id: 'Closed_Fist',
    iconClass: 'fa-hand-fist',
    labelKey: 'gesture.label.Closed_Fist',
    effectKey: 'gesture.effect.Closed_Fist',
    needsAi: false,
    capturesImage: false,
    buildCommands: buildRobotRestCommands,
  },
] as const

// Tìm cấu hình quy tắc theo mã cử chỉ
export const findGestureRule = (id: GestureId): GestureRuleDef | undefined => {
  return GESTURE_RULES.find((rule) => rule.id === id)
}

// Kiểm tra lý do bị chặn để đồng bộ giữa làm mờ chú giải và chặn đếm cử chỉ
export const getBlockedReason = (
  rule: GestureRuleDef,
  status: GestureAccessStatus
): GestureBlockedReason => {
  if (!status.isConnected) return 'notConnected'
  if (rule.needsAi && !status.hasKey) return 'noKey'
  return null
}
