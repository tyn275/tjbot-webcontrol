import type { GestureRecognizer, GestureRecognizerResult } from '@mediapipe/tasks-vision'
import { env } from '../../../core/env'
import type { TriggerObservation } from '../gesture.trigger'
import { GESTURE_IDS, type GestureId } from '../gesture.types'

const isGestureId = (name: string): name is GestureId =>
  (GESTURE_IDS as readonly string[]).includes(name)

// Bóc tách nhãn cử chỉ và điểm tin cậy cao nhất từ kết quả MediaPipe
export const extractObservation = (res: GestureRecognizerResult): TriggerObservation => {
  const top = res.gestures[0]?.[0]
  if (!top || !isGestureId(top.categoryName)) return { gesture: null, score: 0 }
  return { gesture: top.categoryName, score: top.score }
}

const resolveMediaPipePaths = () => {
  const base = env.basePath.endsWith('/') ? env.basePath : `${env.basePath}/`
  return {
    wasmRoot: `${base}mediapipe/wasm`,
    modelPath: `${base}mediapipe/gesture_recognizer.task`,
  }
}

// Khởi tạo mô hình nhận diện cử chỉ ưu tiên GPU và tự lùi về CPU nếu thiết bị không hỗ trợ
export const loadGestureRecognizer = async (): Promise<GestureRecognizer> => {
  const { FilesetResolver, GestureRecognizer: RecognizerCls } =
    await import('@mediapipe/tasks-vision')
  const { wasmRoot, modelPath } = resolveMediaPipePaths()
  const vision = await FilesetResolver.forVisionTasks(wasmRoot)
  try {
    return await RecognizerCls.createFromOptions(vision, {
      baseOptions: { modelAssetPath: modelPath, delegate: 'GPU' },
      runningMode: 'VIDEO',
      numHands: 1,
    })
  } catch {
    return await RecognizerCls.createFromOptions(vision, {
      baseOptions: { modelAssetPath: modelPath, delegate: 'CPU' },
      runningMode: 'VIDEO',
      numHands: 1,
    })
  }
}
