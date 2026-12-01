import {
  useState,
  useCallback,
  useEffect,
  useRef,
  type MutableRefObject,
  type RefObject,
} from 'react'
import { dispatchRobotCommand } from '../../../services/mqtt/mqtt-client'
import { findGestureRule, getBlockedReason } from '../gesture.rules'
import {
  advanceTrigger,
  INITIAL_TRIGGER_STATE,
  toCountdownState,
  type TriggerObservation,
  type TriggerState,
} from '../gesture.trigger'
import {
  GESTURE_TIMING,
  INITIAL_COUNTDOWN_STATE,
  type CountdownState,
  type GestureFiredEvent,
  type GestureId,
  type GestureNotice,
  type GestureNoticeKey,
} from '../gesture.types'
import { captureVideoFrame } from '../utils/frame-capture'

export interface UseGestureTriggerOptions {
  readonly botId: string
  readonly isActive: boolean
  readonly isConnected: boolean
  readonly hasKey: boolean
  readonly isBusy: boolean
  readonly videoRef: RefObject<HTMLVideoElement | null>
  readonly onFire: (event: GestureFiredEvent) => void
  readonly onNotice: (notice: GestureNotice) => void
}

interface TriggerRefs {
  readonly optsRef: MutableRefObject<UseGestureTriggerOptions>
  readonly stateRef: MutableRefObject<TriggerState>
  readonly lastNoticeAtRef: MutableRefObject<Record<string, number>>
  readonly setCountdown: (c: CountdownState) => void
}

const emitThrottledNotice = (refs: TriggerRefs, key: GestureNoticeKey, now: number): void => {
  const prevAt = refs.lastNoticeAtRef.current[key] ?? -Infinity
  if (now - prevAt < GESTURE_TIMING.NOTICE_THROTTLE_MS) return
  refs.lastNoticeAtRef.current[key] = now
  refs.optsRef.current.onNotice({ key })
}

const filterObservationByAccess = (
  refs: TriggerRefs,
  obs: TriggerObservation,
  now: number
): TriggerObservation => {
  if (!obs.gesture || obs.score < GESTURE_TIMING.MIN_SCORE) return { gesture: null, score: 0 }
  const rule = findGestureRule(obs.gesture)
  if (!rule) return { gesture: null, score: 0 }
  const { isConnected, hasKey } = refs.optsRef.current
  const blocked = getBlockedReason(rule, { isConnected, hasKey })
  if (!blocked) return obs
  if (blocked === 'noKey') emitThrottledNotice(refs, 'blockedNoKey', now)
  return { gesture: null, score: 0 }
}

const sendCommands = (opts: UseGestureTriggerOptions, commands: readonly string[]): boolean => {
  for (const [sent, command] of commands.entries()) {
    if (dispatchRobotCommand(opts.botId, command, opts.isConnected)) continue
    opts.onNotice({ key: 'commandFailed', params: { sent, total: commands.length, command } })
    return false
  }
  return true
}

const fireGestureEvent = (refs: TriggerRefs, gesture: GestureId): void => {
  const rule = findGestureRule(gesture)
  if (!rule) return
  const { videoRef, onFire, onNotice } = refs.optsRef.current
  let imageBase64: string | undefined
  if (rule.capturesImage) {
    const cap = captureVideoFrame(videoRef.current)
    if (!cap.ok) {
      if (cap.reason === 'cors-blocked') onNotice({ key: 'corsBlocked' })
      return
    }
    imageBase64 = cap.base64Data
  }
  if (!sendCommands(refs.optsRef.current, rule.buildCommands())) return
  onFire({ gesture, imageBase64 })
}

const processObservationTick = (refs: TriggerRefs, rawObs: TriggerObservation): void => {
  const { isActive, isBusy } = refs.optsRef.current
  if (!isActive) return
  const now = performance.now()
  const obs =
    isBusy && rawObs.gesture !== 'Closed_Fist'
      ? { gesture: null, score: 0 }
      : filterObservationByAccess(refs, rawObs, now)
  const { state, fire } = advanceTrigger(refs.stateRef.current, obs, now)
  refs.stateRef.current = state
  refs.setCountdown(toCountdownState(state, now))
  if (fire) fireGestureEvent(refs, fire)
}

// Hook điều phối máy trạng thái giữ tay, khóa bận, chụp ảnh và gửi lệnh phần cứng
export const useGestureTrigger = (opts: UseGestureTriggerOptions) => {
  const [countdown, setCountdown] = useState<CountdownState>(INITIAL_COUNTDOWN_STATE)
  const optsRef = useRef(opts)
  optsRef.current = opts
  const stateRef = useRef<TriggerState>(INITIAL_TRIGGER_STATE)
  const lastNoticeAtRef = useRef<Record<string, number>>({})
  const refsRef = useRef<TriggerRefs>({ optsRef, stateRef, lastNoticeAtRef, setCountdown })

  useEffect(() => {
    if (opts.isActive) return
    stateRef.current = INITIAL_TRIGGER_STATE
    setCountdown(INITIAL_COUNTDOWN_STATE)
  }, [opts.isActive])

  const handleFrame = useCallback((obs: TriggerObservation) => {
    processObservationTick(refsRef.current, obs)
  }, [])

  return { countdown, handleFrame }
}
