import { useCallback, useEffect, useRef, useState } from 'react'

// Mỗi thông báo mới bắt đầu lại thời gian hiển thị trên thanh công cụ.
export const useAutoClearNotice = <T>(delayMs: number) => {
  const [value, setValue] = useState<T | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const clear = useCallback(() => {
    clearTimeout(timer.current)
    setValue(null)
  }, [])
  const show = useCallback(
    (next: T) => {
      clearTimeout(timer.current)
      setValue(next)
      timer.current = setTimeout(() => setValue(null), delayMs)
    },
    [delayMs]
  )
  useEffect(() => () => clearTimeout(timer.current), [])
  return { value, clear, show }
}
