// Giới hạn thời gian thu âm nằm trong khoảng an toàn cho phần cứng (2-20 giây)
const MIN_TIMEOUT = 2
const MAX_TIMEOUT = 20
const DEFAULT_TIMEOUT = 5

export const clampMicTimeout = (val: number): number => {
  if (Number.isNaN(val)) return DEFAULT_TIMEOUT
  return Math.min(MAX_TIMEOUT, Math.max(MIN_TIMEOUT, Math.round(val)))
}
