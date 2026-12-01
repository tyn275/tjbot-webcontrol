import { useCallback, useEffect, useRef, type MutableRefObject } from 'react'
import type { CleanupFn } from '../../../services/mqtt/status-watcher'
import {
  createMicTaskTracker,
  decideStopOnEffect,
  decideStopOnUnmount,
  markMicTaskFinished,
  markMicTaskStarted,
  type MicTaskTracker,
} from './mic-lifecycle'

export interface MicGuardOptions {
  readonly botId: string
  readonly isConnected: boolean
  readonly isActive: boolean
  readonly cleanupRef: MutableRefObject<CleanupFn | null>
  readonly onDeactivateLocal: () => void
  readonly onRemoteStop: (targetBotId: string) => void
}

const clearLocalCleanup = (cleanupRef: MutableRefObject<CleanupFn | null>): void => {
  cleanupRef.current?.()
  cleanupRef.current = null
}

const useLatestGuardReader = (opts: MicGuardOptions): (() => MicGuardOptions) => {
  const latestRef = useRef(opts)
  useEffect(() => {
    latestRef.current = opts
  })
  return useCallback(() => latestRef.current, [])
}

const useTransitionStopEffect = (
  trackerRef: MutableRefObject<MicTaskTracker>,
  getLatest: () => MicGuardOptions,
  opts: MicGuardOptions
): void => {
  const { botId, isConnected, isActive } = opts
  useEffect(() => {
    const decision = decideStopOnEffect(trackerRef.current, { botId, isConnected, isActive })
    if (!decision.shouldDeactivateLocal) return
    const latest = getLatest()
    clearLocalCleanup(latest.cleanupRef)
    latest.onDeactivateLocal()
    if (decision.stopBotId) latest.onRemoteStop(decision.stopBotId)
  }, [trackerRef, getLatest, botId, isConnected, isActive])
}

const useUnmountStopEffect = (
  trackerRef: MutableRefObject<MicTaskTracker>,
  getLatest: () => MicGuardOptions
): void => {
  useEffect(() => {
    const tracker = trackerRef.current
    return () => {
      const latest = getLatest()
      clearLocalCleanup(latest.cleanupRef)
      const stopBotId = decideStopOnUnmount(tracker, latest.isConnected)
      if (stopBotId) latest.onRemoteStop(stopBotId)
    }
  }, [trackerRef, getLatest])
}

// Hook bảo vệ vòng đời mic: tự dọn tài nguyên và gửi lệnh tắt khi rời trang, đổi robot hoặc unmount
export const useMicStopGuard = (opts: MicGuardOptions) => {
  const trackerRef = useRef<MicTaskTracker>(createMicTaskTracker())
  const getLatest = useLatestGuardReader(opts)
  useTransitionStopEffect(trackerRef, getLatest, opts)
  useUnmountStopEffect(trackerRef, getLatest)

  const markStarted = useCallback((botId: string) => {
    markMicTaskStarted(trackerRef.current, botId)
  }, [])
  const markFinished = useCallback(() => {
    markMicTaskFinished(trackerRef.current)
  }, [])

  return { markStarted, markFinished }
}
