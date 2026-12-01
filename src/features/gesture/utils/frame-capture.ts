export type FrameCaptureResult =
  | { readonly ok: true; readonly mimeType: 'image/jpeg'; readonly base64Data: string }
  | { readonly ok: false; readonly reason: 'not-ready' | 'cors-blocked' | 'unknown' }

const MAX_CAPTURE_WIDTH = 640
const JPEG_QUALITY = 0.85

const computeCaptureSize = (video: HTMLVideoElement) => {
  const ratio = video.videoWidth > MAX_CAPTURE_WIDTH ? MAX_CAPTURE_WIDTH / video.videoWidth : 1
  return {
    width: Math.round(video.videoWidth * ratio),
    height: Math.round(video.videoHeight * ratio),
  }
}

const encodeCanvasJpeg = (video: HTMLVideoElement): string => {
  const { width, height } = computeCaptureSize(video)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')
  ctx.drawImage(video, 0, 0, width, height)
  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY)
  return dataUrl.split(',')[1] ?? ''
}

// Chụp khung hình JPEG từ video robot và bắt lỗi CORS nếu luồng HLS chặn đọc pixel
export const captureVideoFrame = (video: HTMLVideoElement | null): FrameCaptureResult => {
  if (!video || video.readyState < 2 || video.videoWidth === 0) {
    return { ok: false, reason: 'not-ready' }
  }
  try {
    const base64Data = encodeCanvasJpeg(video)
    return base64Data
      ? { ok: true, mimeType: 'image/jpeg', base64Data }
      : { ok: false, reason: 'unknown' }
  } catch (err) {
    const isCors = err instanceof DOMException && err.name === 'SecurityError'
    return { ok: false, reason: isCors ? 'cors-blocked' : 'unknown' }
  }
}
