// Các kiểu dữ liệu và hằng số chuẩn của phân hệ cánh tay robot
export const ARM_MUSCLE_STATE = {
  ON: 'on',
  OFF: 'off',
} as const

export type MuscleState = (typeof ARM_MUSCLE_STATE)[keyof typeof ARM_MUSCLE_STATE]

export const ARM_WAVE_SPEED = {
  FAST: 'fast',
  SLOW: 'slow',
} as const

export type WaveSpeed = (typeof ARM_WAVE_SPEED)[keyof typeof ARM_WAVE_SPEED]

export const ARM_WAVE_OFF = 'off'
