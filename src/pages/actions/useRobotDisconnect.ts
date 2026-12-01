import { useEffect, useRef } from 'react'

// Dọn tác vụ đúng một lần khi phiên MQTT chuyển sang ngoại tuyến.
export const useRobotDisconnect = (connected: boolean, onDisconnect: () => void): void => {
  const callback = useRef(onDisconnect)
  callback.current = onDisconnect
  const previous = useRef(connected)
  useEffect(() => {
    const disconnected = previous.current && !connected
    previous.current = connected
    if (disconnected) callback.current()
  }, [connected])
}
