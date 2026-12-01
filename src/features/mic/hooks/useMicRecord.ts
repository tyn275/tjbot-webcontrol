import { useState, useCallback, useRef, type MutableRefObject } from 'react'
import { dispatchRobotCommand } from '../../../services/mqtt/mqtt-client'
import type { CleanupFn } from '../../../services/mqtt/status-watcher'
import { buildRecordCommand } from '../mic.commands'
import { MIC_POWER_STATE } from '../mic.types'
import { clampMicTimeout } from '../mic.utils'
import { useMicStopGuard } from './useMicStopGuard'

// Khởi chạy bộ đếm thời gian dự phòng ngắt ghi âm
const startRecordTimer = (durationMs: number, onTimeout: () => void): CleanupFn => {
  const timer = setTimeout(onTimeout, durationMs)
  return () => clearTimeout(timer)
}

interface RecordDeps {
  readonly botId: string
  readonly isConnected: boolean
  readonly cleanupRef: MutableRefObject<CleanupFn | null>
  readonly setRecording: (val: boolean) => void
  readonly markStarted: (botId: string) => void
  readonly markFinished: () => void
}

const dispatchRecordOff = (targetBotId: string): void => {
  dispatchRobotCommand(targetBotId, buildRecordCommand(MIC_POWER_STATE.OFF), true)
}

const useRecordStop = (deps: RecordDeps) => {
  return useCallback(() => {
    deps.markFinished()
    deps.cleanupRef.current?.()
    deps.cleanupRef.current = null
    dispatchRobotCommand(deps.botId, buildRecordCommand(MIC_POWER_STATE.OFF), deps.isConnected)
    deps.setRecording(false)
  }, [deps])
}

const useRecordStart = (deps: RecordDeps, timeout: number) => {
  return useCallback(() => {
    deps.cleanupRef.current?.()
    deps.cleanupRef.current = null
    const sec = clampMicTimeout(timeout)
    const cmd = buildRecordCommand(MIC_POWER_STATE.ON, sec)
    if (!dispatchRobotCommand(deps.botId, cmd, deps.isConnected)) {
      deps.markFinished()
      return
    }
    deps.markStarted(deps.botId)
    deps.setRecording(true)
    deps.cleanupRef.current = startRecordTimer(sec * 1000 + 1000, () => {
      deps.markFinished()
      deps.setRecording(false)
    })
  }, [deps, timeout])
}

const useRecordGuard = (
  botId: string,
  cleanupRef: MutableRefObject<CleanupFn | null>,
  flags: {
    readonly isConnected: boolean
    readonly isActive: boolean
    readonly setRecording: (v: boolean) => void
  }
) =>
  useMicStopGuard({
    botId,
    isConnected: flags.isConnected,
    isActive: flags.isActive,
    cleanupRef,
    onDeactivateLocal: () => flags.setRecording(false),
    onRemoteStop: dispatchRecordOff,
  })

// Hook quản lý tác vụ thu âm và nói nhại lại qua loa robot
export const useMicRecord = (botId: string, isConnected = false, isActive = true) => {
  const [timeout, setTimeoutVal] = useState(5)
  const [isRecording, setIsRecording] = useState(false)
  const cleanupRef = useRef<CleanupFn | null>(null)
  const guard = useRecordGuard(botId, cleanupRef, {
    isConnected,
    isActive,
    setRecording: setIsRecording,
  })
  const deps: RecordDeps = {
    botId,
    isConnected,
    cleanupRef,
    setRecording: setIsRecording,
    ...guard,
  }
  const stopRecord = useRecordStop(deps)
  const startRecord = useRecordStart(deps, timeout)

  return { timeout, setTimeoutVal, isRecording, startRecord, stopRecord }
}
