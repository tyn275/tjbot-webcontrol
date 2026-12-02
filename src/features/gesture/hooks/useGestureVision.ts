import { useRef, type RefObject } from 'react'
import { type GestureFiredEvent, type GestureNotice } from '../gesture.types'
import { useGestureCamera } from './useGestureCamera'
import { useGestureVideoProgress } from './useGestureVideoProgress'
import { useGestureRecognizer } from './useGestureRecognizer'
import { useGestureTrigger } from './useGestureTrigger'

export interface UseGestureVisionOptions {
  readonly botId: string
  readonly isConnected: boolean
  readonly hasKey: boolean
  readonly enabled: boolean
  readonly isBusy: boolean
  readonly onDisableRequest: () => void
  readonly onFire: (event: GestureFiredEvent) => void
  readonly onNotice: (notice: GestureNotice) => void
}

const handleFrameError = (opts: UseGestureVisionOptions): void => {
  opts.onNotice({ key: 'frameFailed' })
  opts.onDisableRequest()
}

const useVisionStages = (
  opts: UseGestureVisionOptions,
  canvasRef: RefObject<HTMLCanvasElement | null>
) => {
  const camera = useGestureCamera(opts)
  const trigger = useGestureTrigger({
    ...opts,
    isActive: opts.enabled && camera.isStreaming,
    videoRef: camera.videoRef,
  })
  const recognizer = useGestureRecognizer({
    ...opts,
    canvasRef,
    ...camera,
    onFrame: trigger.handleFrame,
    onFrameError: () => handleFrameError(opts),
    onModelError: () => opts.onNotice({ key: 'modelLoadFailed' }),
  })
  return { camera, trigger, recognizer }
}

// Hook công khai duy nhất kết hợp luồng camera robot, nhận diện MediaPipe và máy đếm cử chỉ
export const useGestureVision = (opts: UseGestureVisionOptions) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const { camera, trigger, recognizer } = useVisionStages(opts, canvasRef)

  return {
    videoRef: camera.videoRef,
    canvasRef,
    videoProgress: useGestureVideoProgress(
      camera.videoRef,
      opts.enabled && opts.isConnected && camera.isStreaming,
      opts.botId
    ),
    streamStatus: camera.streamStatus,
    isStreaming: camera.isStreaming,
    modelState: recognizer.modelState,
    countdown: trigger.countdown,
  }
}
