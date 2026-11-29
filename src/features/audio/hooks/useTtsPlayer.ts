import { useState, useCallback, useEffect, useRef } from 'react'
import type { CleanupFn } from '../../../services/mqtt/status-watcher'
import { watchAudioPlayback } from '../audio.utils'

// Hook con quản lý vòng đời hoạt ảnh đọc văn bản
export const useTtsPlayer = (botId: string) => {
  const [isReading, setIsReading] = useState(false)
  const cleanupRef = useRef<CleanupFn | null>(null)

  const stopActive = useCallback(() => {
    cleanupRef.current?.()
    cleanupRef.current = null
    setIsReading(false)
  }, [])

  useEffect(() => () => stopActive(), [stopActive])

  const play = useCallback(
    (durationMs: number) => {
      stopActive()
      setIsReading(true)
      cleanupRef.current = watchAudioPlayback(botId, durationMs, stopActive)
    },
    [botId, stopActive]
  )

  return { isReading, play, stopActive }
}
