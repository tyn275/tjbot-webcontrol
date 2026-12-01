import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  type MutableRefObject,
  type RefObject,
} from 'react'
import type { GestureRecognizer } from '@mediapipe/tasks-vision'
import type { TriggerObservation } from '../gesture.trigger'
import { clearHandCanvas, drawHandLandmarks } from '../utils/hand-canvas'
import { extractObservation, loadGestureRecognizer } from '../utils/mediapipe-loader'

export type RecognizerModelState = 'idle' | 'loading' | 'ready' | 'error'

interface UseGestureRecognizerOpts {
  readonly videoRef: RefObject<HTMLVideoElement | null>
  readonly canvasRef: RefObject<HTMLCanvasElement | null>
  readonly enabled: boolean
  readonly isStreaming: boolean
  readonly onFrame: (obs: TriggerObservation) => void
  readonly onFrameError: () => void
  readonly onModelError: () => void
}

interface LoopParams {
  readonly videoRef: RefObject<HTMLVideoElement | null>
  readonly canvasRef: RefObject<HTMLCanvasElement | null>
  readonly recognizerRef: MutableRefObject<GestureRecognizer | null>
  readonly onFrameRef: MutableRefObject<(obs: TriggerObservation) => void>
}

interface ModelLoadOpts {
  readonly recognizerRef: MutableRefObject<GestureRecognizer | null>
  readonly setModelState: (s: RecognizerModelState) => void
  readonly onModelErrorRef: MutableRefObject<() => void>
}

const closeRecognizerRef = (ref: MutableRefObject<GestureRecognizer | null>): void => {
  ref.current?.close()
  ref.current = null
}

const initRecognizerModel = (opts: ModelLoadOpts): (() => void) => {
  let cancelled = false
  opts.setModelState('loading')
  loadGestureRecognizer()
    .then((inst) => {
      if (cancelled) return inst.close()
      opts.recognizerRef.current = inst
      opts.setModelState('ready')
    })
    .catch(() => {
      if (!cancelled) {
        opts.setModelState('error')
        opts.onModelErrorRef.current()
      }
    })
  return () => {
    cancelled = true
    closeRecognizerRef(opts.recognizerRef)
  }
}

const useMediaPipeModel = (shouldLoad: boolean, onModelError: () => void) => {
  const [modelState, setModelState] = useState<RecognizerModelState>('idle')
  const recognizerRef = useRef<GestureRecognizer | null>(null)
  const onModelErrorRef = useRef(onModelError)
  onModelErrorRef.current = onModelError

  useEffect(() => {
    if (!shouldLoad) {
      closeRecognizerRef(recognizerRef)
      setModelState('idle')
      return
    }
    if (recognizerRef.current) return
    return initRecognizerModel({ recognizerRef, setModelState, onModelErrorRef })
  }, [shouldLoad])

  return { modelState, recognizerRef }
}

const tryProcessTick = (p: LoopParams, lastTime: number): number => {
  const video = p.videoRef.current
  const canvas = p.canvasRef.current
  const recognizer = p.recognizerRef.current
  if (!video || !canvas || !recognizer) return lastTime
  if (video.readyState < 2 || video.currentTime === lastTime) return lastTime
  const res = recognizer.recognizeForVideo(video, performance.now())
  if (res.landmarks.length > 0) drawHandLandmarks(canvas, video, res.landmarks)
  else clearHandCanvas(canvas)
  p.onFrameRef.current(extractObservation(res))
  return video.currentTime
}

const startDetectionLoop = (p: LoopParams, onError: () => void): (() => void) => {
  let rafId = 0
  let lastTime = -1
  const tick = () => {
    try {
      lastTime = tryProcessTick(p, lastTime)
    } catch {
      onError()
      return
    }
    rafId = requestAnimationFrame(tick)
  }
  rafId = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(rafId)
    clearHandCanvas(p.canvasRef.current)
  }
}

const useFrameCallback = <T>(callback: T) => {
  const ref = useRef(callback)
  useLayoutEffect(() => {
    ref.current = callback
  }, [callback])
  return ref
}

// Hook nạp mô hình MediaPipe offline và chạy vòng lặp nhận diện cử chỉ trên luồng video robot
export const useGestureRecognizer = (opts: UseGestureRecognizerOpts) => {
  const isActive = opts.enabled && opts.isStreaming
  const { modelState, recognizerRef } = useMediaPipeModel(isActive, opts.onModelError)
  const onFrameRef = useFrameCallback(opts.onFrame)
  const errorRef = useFrameCallback(opts.onFrameError)
  const { videoRef, canvasRef } = opts

  useEffect(() => {
    if (isActive && modelState === 'ready') {
      return startDetectionLoop({ videoRef, canvasRef, recognizerRef, onFrameRef }, () =>
        errorRef.current()
      )
    }
    clearHandCanvas(canvasRef.current)
    onFrameRef.current({ gesture: null, score: 0 })
  }, [isActive, modelState, videoRef, canvasRef, recognizerRef, onFrameRef, errorRef])

  return { modelState }
}
