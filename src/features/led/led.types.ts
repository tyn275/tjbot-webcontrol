// Các kiểu dữ liệu và hằng số chuẩn của phân hệ đèn LED
export const LED_POWER_STATE = {
  ON: 'on',
  OFF: 'off',
} as const

export type LedPowerState = (typeof LED_POWER_STATE)[keyof typeof LED_POWER_STATE]

export const LED_BLINK_SPEED = {
  FAST: 'fast',
  SLOW: 'slow',
} as const

export type LedBlinkSpeed = (typeof LED_BLINK_SPEED)[keyof typeof LED_BLINK_SPEED]

export const LED_RGB_CHANNEL = {
  R: 'r',
  G: 'g',
  B: 'b',
} as const

export type RgbChannel = (typeof LED_RGB_CHANNEL)[keyof typeof LED_RGB_CHANNEL]

export const LED_COLOR_OFF = 'black'
