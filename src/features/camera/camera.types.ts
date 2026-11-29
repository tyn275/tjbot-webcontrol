// Các kiểu dữ liệu và hằng số kỹ thuật chuẩn của phân hệ Camera
export const CAMERA_RESOLUTION = {
  QVGA: '320x240',
  VGA: '640x480',
  HD: '1280x720',
} as const

export type CameraResolution = (typeof CAMERA_RESOLUTION)[keyof typeof CAMERA_RESOLUTION]

export const DEFAULT_CAMERA_RESOLUTION: CameraResolution = CAMERA_RESOLUTION.QVGA

export const CAMERA_BADGE_MODE = {
  OFFLINE: 'offline',
  LIVE: 'live',
  VOD: 'vod',
} as const

export type CameraBadgeMode = (typeof CAMERA_BADGE_MODE)[keyof typeof CAMERA_BADGE_MODE]

export const CAMERA_STATUS = {
  IDLE: 'idle',
  CHECKING: 'checking',
  ON: 'on',
  OFF: 'off',
  UNKNOWN: 'unknown',
} as const

export type CameraStatusState = (typeof CAMERA_STATUS)[keyof typeof CAMERA_STATUS]

export type CameraPiStatus =
  typeof CAMERA_STATUS.ON | typeof CAMERA_STATUS.OFF | typeof CAMERA_STATUS.UNKNOWN

export type CameraPowerState = typeof CAMERA_STATUS.ON | typeof CAMERA_STATUS.OFF

export interface ResolutionOption {
  readonly value: CameraResolution
  readonly labelKey: string
}

export const CAMERA_RESOLUTIONS: readonly ResolutionOption[] = [
  { value: CAMERA_RESOLUTION.QVGA, labelKey: 'camera.resQvga' },
  { value: CAMERA_RESOLUTION.VGA, labelKey: 'camera.resVga' },
  { value: CAMERA_RESOLUTION.HD, labelKey: 'camera.resHd' },
] as const

export const CAMERA_URL_PLACEHOLDERS = {
  hls: 'https://.../hls/tjbot1/index.m3u8',
  rtsp: 'rtsp://user:pass@...:8554/tjbot1',
} as const

export const CAMERA_BADGE_KEYS: Record<CameraBadgeMode, string> = {
  [CAMERA_BADGE_MODE.OFFLINE]: 'camera.badgeOffline',
  [CAMERA_BADGE_MODE.LIVE]: 'camera.badgeLive',
  [CAMERA_BADGE_MODE.VOD]: 'camera.badgeVod',
} as const
