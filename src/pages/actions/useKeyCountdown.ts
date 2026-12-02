import { useEffect, useState } from 'react'

const WARNING_SECONDS = 120

const getRemaining = (expiresAt?: number): number => {
  if (!expiresAt) return 0
  const seconds = Math.ceil((expiresAt - Date.now()) / 1000)
  return seconds > 0 && seconds <= WARNING_SECONDS ? seconds : 0
}

export const useKeyCountdown = (expiresAt?: number): string => {
  const [seconds, setSeconds] = useState(() => getRemaining(expiresAt))
  useEffect(() => {
    const update = () => setSeconds(getRemaining(expiresAt))
    update()
    if (!expiresAt) return
    const timer = window.setInterval(update, 250)
    document.addEventListener('visibilitychange', update)
    window.addEventListener('pageshow', update)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
      window.removeEventListener('pageshow', update)
    }
  }, [expiresAt])
  if (!expiresAt || !seconds) return ''
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0')
  return minutes + ':' + String(seconds % 60).padStart(2, '0')
}
