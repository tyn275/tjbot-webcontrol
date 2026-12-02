import { useEffect, useState, type RefObject } from 'react'
import type { GestureVideoProgress } from '../gesture.types'

const INTERRUPTION_MS = 10_000
const RETRY_HINT_MS = 30_000

const observeFrames = (video: HTMLVideoElement, onFrame: () => void) => {
  if (typeof video.requestVideoFrameCallback === 'function') {
    const next = () => {
      onFrame()
      frame = video.requestVideoFrameCallback(next)
    }
    let frame = video.requestVideoFrameCallback(next)
    return () => video.cancelVideoFrameCallback(frame)
  }
  let lastTime = video.currentTime
  const sample = () => {
    if (video.currentTime !== lastTime && video.readyState >= 2) onFrame()
    lastTime = video.currentTime
  }
  video.addEventListener('timeupdate', sample)
  return () => video.removeEventListener('timeupdate', sample)
}

const progressAfter = (elapsed: number): GestureVideoProgress => {
  if (elapsed >= RETRY_HINT_MS) return 'retry'
  if (elapsed >= INTERRUPTION_MS) return 'interrupted'
  return 'playing'
}

const observeVisibleTime = (tick: (elapsed: number) => void) => {
  let since = performance.now()
  let hiddenAt = since
  const sample = () => tick((document.hidden ? hiddenAt : performance.now()) - since)
  const visibility = () => {
    if (document.hidden) hiddenAt = performance.now()
    else since += performance.now() - hiddenAt
  }
  const timer = window.setInterval(sample, 500)
  document.addEventListener('visibilitychange', visibility)
  const stop = () => {
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', visibility)
  }
  const reset = () => {
    since = document.hidden ? hiddenAt : performance.now()
  }
  return { stop, reset }
}

const monitorVideo = (video: HTMLVideoElement, publish: (next: GestureVideoProgress) => void) => {
  let current: GestureVideoProgress = 'playing'
  const update = (next: GestureVideoProgress) => {
    if (next === current) return
    current = next
    publish(next)
  }
  const clock = observeVisibleTime((elapsed) => update(progressAfter(elapsed)))
  const stopFrames = observeFrames(video, () => {
    clock.reset()
    update('playing')
  })
  return () => {
    stopFrames()
    clock.stop()
  }
}

export const useGestureVideoProgress = (
  videoRef: RefObject<HTMLVideoElement | null>,
  active: boolean,
  botId: string
): GestureVideoProgress => {
  const [progress, setProgress] = useState<GestureVideoProgress>('playing')
  useEffect(() => {
    setProgress('playing')
    if (active && videoRef.current) return monitorVideo(videoRef.current, setProgress)
  }, [active, botId, videoRef])
  return active ? progress : 'playing'
}
