import type { NormalizedLandmark } from '@mediapipe/tasks-vision'

const HAND_CONNECTIONS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
]

const readThemeColors = (canvas: HTMLCanvasElement) => {
  const styles = getComputedStyle(canvas)
  return {
    connector: styles.getPropertyValue('--gesture-connector').trim() || 'currentColor',
    landmark: styles.getPropertyValue('--gesture-landmark').trim() || 'currentColor',
  }
}

const syncCanvasSize = (canvas: HTMLCanvasElement, video: HTMLVideoElement): void => {
  if (video.videoWidth === 0 || video.videoHeight === 0) return
  if (canvas.width !== video.videoWidth) canvas.width = video.videoWidth
  if (canvas.height !== video.videoHeight) canvas.height = video.videoHeight
}

const drawConnectors = (
  ctx: CanvasRenderingContext2D,
  landmarks: readonly NormalizedLandmark[],
  color: string
): void => {
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  const { width, height } = ctx.canvas
  for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
    const start = landmarks[startIdx]
    const end = landmarks[endIdx]
    if (!start || !end) continue
    ctx.beginPath()
    ctx.moveTo(start.x * width, start.y * height)
    ctx.lineTo(end.x * width, end.y * height)
    ctx.stroke()
  }
}

const drawPoints = (
  ctx: CanvasRenderingContext2D,
  landmarks: readonly NormalizedLandmark[],
  color: string
): void => {
  ctx.fillStyle = color
  const { width, height } = ctx.canvas
  for (const pt of landmarks) {
    ctx.beginPath()
    ctx.arc(pt.x * width, pt.y * height, 4, 0, Math.PI * 2)
    ctx.fill()
  }
}

// Xóa sạch khung vẽ khớp xương bàn tay trên canvas overlay
export const clearHandCanvas = (canvas: HTMLCanvasElement | null): void => {
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  ctx?.clearRect(0, 0, canvas.width, canvas.height)
}

// Vẽ 21 khớp xương bàn tay bằng các biến màu CSS định nghĩa tại :root
export const drawHandLandmarks = (
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  hands: readonly (readonly NormalizedLandmark[])[]
): void => {
  syncCanvasSize(canvas, video)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const colors = readThemeColors(canvas)
  for (const landmarks of hands) {
    drawConnectors(ctx, landmarks, colors.connector)
    drawPoints(ctx, landmarks, colors.landmark)
  }
}
