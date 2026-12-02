// Định nghĩa các kiểu dữ liệu, sự kiện giao tiếp và hằng số thời gian cho phân hệ Cử chỉ
export const GESTURE_IDS = [
  'Open_Palm',
  'Victory',
  'Pointing_Up',
  'Thumb_Up',
  'Closed_Fist',
] as const

export type GestureId = (typeof GESTURE_IDS)[number]

export interface GestureFiredEvent {
  readonly gesture: GestureId
  readonly imageBase64?: string
}

export type GestureNoticeKey =
  | 'blockedNoKey'
  | 'corsBlocked'
  | 'cameraUnknown'
  | 'modelLoadFailed'
  | 'frameFailed'
  | 'commandFailed'
  | 'streamFailed'
  | 'streamTimeout'

export interface GestureNotice {
  readonly key: GestureNoticeKey
  readonly params?: Readonly<Record<string, string | number>>
}

export type GestureBlockedReason = 'notConnected' | 'noKey' | null

export type GestureVideoProgress = 'playing' | 'interrupted' | 'retry'

export type GestureStreamStatus =
  'idle' | 'checking' | 'starting' | 'live' | 'offline' | 'unknown' | 'error'

export interface CountdownState {
  readonly gesture: GestureId | null
  readonly secondsLeft: number
  readonly progressPercent: number
  readonly isCooldown: boolean
}

export const GESTURE_TIMING = {
  HOLD_MS: 3000,
  GRACE_MS: 350,
  COOLDOWN_MS: 4000,
  MIN_SCORE: 0.6,
  NOTICE_THROTTLE_MS: 10000,
} as const

export const GESTURE_CAMERA_RESOLUTION = '320x240' as const

export const INITIAL_COUNTDOWN_STATE: CountdownState = {
  gesture: null,
  secondsLeft: 0,
  progressPercent: 0,
  isCooldown: false,
}
