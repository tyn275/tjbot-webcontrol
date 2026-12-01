import {
  GESTURE_TIMING,
  INITIAL_COUNTDOWN_STATE,
  type CountdownState,
  type GestureId,
} from './gesture.types'

export type TriggerPhase = 'idle' | 'holding' | 'cooldown'

export interface TriggerState {
  readonly phase: TriggerPhase
  readonly gesture: GestureId | null
  readonly holdStartAt: number
  readonly lastSeenAt: number
  readonly cooldownUntil: number
}

export interface TriggerObservation {
  readonly gesture: GestureId | null
  readonly score: number
}

export interface TriggerAdvanceResult {
  readonly state: TriggerState
  readonly fire: GestureId | null
}

export const INITIAL_TRIGGER_STATE: TriggerState = {
  phase: 'idle',
  gesture: null,
  holdStartAt: 0,
  lastSeenAt: 0,
  cooldownUntil: 0,
}

const normalizeObservation = (obs: TriggerObservation): GestureId | null => {
  if (!obs.gesture || obs.score < GESTURE_TIMING.MIN_SCORE) return null
  return obs.gesture
}

const handleMissing = (state: TriggerState, now: number): TriggerAdvanceResult => {
  if (state.phase === 'holding' && now - state.lastSeenAt <= GESTURE_TIMING.GRACE_MS) {
    return { state, fire: null }
  }
  return { state: INITIAL_TRIGGER_STATE, fire: null }
}

const startCooldown = (gesture: GestureId, now: number): TriggerAdvanceResult => ({
  state: {
    phase: 'cooldown',
    gesture: null,
    holdStartAt: 0,
    lastSeenAt: 0,
    cooldownUntil: now + GESTURE_TIMING.COOLDOWN_MS,
  },
  fire: gesture,
})

const handleHolding = (
  state: TriggerState,
  gesture: GestureId,
  now: number
): TriggerAdvanceResult => {
  if (
    state.phase !== 'holding' ||
    state.gesture !== gesture ||
    now - state.lastSeenAt > GESTURE_TIMING.GRACE_MS
  ) {
    return {
      state: { phase: 'holding', gesture, holdStartAt: now, lastSeenAt: now, cooldownUntil: 0 },
      fire: null,
    }
  }
  if (now - state.holdStartAt >= GESTURE_TIMING.HOLD_MS) return startCooldown(gesture, now)
  return { state: { ...state, lastSeenAt: now }, fire: null }
}

// Cập nhật máy trạng thái ba pha (idle -> holding -> cooldown) thuần túy theo thời gian hiện tại
export const advanceTrigger = (
  state: TriggerState,
  observation: TriggerObservation,
  now: number
): TriggerAdvanceResult => {
  if (state.phase === 'cooldown' && now < state.cooldownUntil) {
    return { state, fire: null }
  }
  const activeState = state.phase === 'cooldown' ? INITIAL_TRIGGER_STATE : state
  const gesture = normalizeObservation(observation)
  return gesture ? handleHolding(activeState, gesture, now) : handleMissing(activeState, now)
}

// Chuyển đổi trạng thái máy đếm sang dữ liệu hiển thị đồng hồ đếm ngược trên video
export const toCountdownState = (state: TriggerState, now: number): CountdownState => {
  if (state.phase === 'cooldown') {
    return { ...INITIAL_COUNTDOWN_STATE, isCooldown: true }
  }
  if (state.phase !== 'holding' || !state.gesture) return INITIAL_COUNTDOWN_STATE
  const elapsed = Math.max(0, now - state.holdStartAt)
  const remaining = Math.max(0, GESTURE_TIMING.HOLD_MS - elapsed)
  return {
    gesture: state.gesture,
    secondsLeft: Math.max(1, Math.ceil(remaining / 1000)),
    progressPercent: Math.min(100, Math.round((elapsed / GESTURE_TIMING.HOLD_MS) * 100)),
    isCooldown: false,
  }
}
