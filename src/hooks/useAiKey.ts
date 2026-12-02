import { useCallback, useEffect, useRef, useState } from 'react'
import {
  loadAiKeySession,
  removeAiApiKey,
  saveAiKeySession,
} from '../services/storage/ai-key.storage'

const watchExpiry = (expiresAt: number, inspect: () => void) => {
  const timer = window.setTimeout(inspect, Math.max(0, expiresAt - Date.now()))
  const events = ['focus', 'online', 'offline', 'pageshow'] as const
  events.forEach((event) => window.addEventListener(event, inspect))
  document.addEventListener('visibilitychange', inspect)
  inspect()
  return () => {
    window.clearTimeout(timer)
    events.forEach((event) => window.removeEventListener(event, inspect))
    document.removeEventListener('visibilitychange', inspect)
  }
}

const useKeySession = () => {
  const [session, setSession] = useState(loadAiKeySession)
  const current = useRef(session)
  const [expired, setExpired] = useState(false)
  const clear = useCallback((byExpiry: boolean) => {
    removeAiApiKey()
    current.current = null
    setSession(null)
    setExpired(byExpiry)
  }, [])
  const saveKey = useCallback((key: string) => {
    const saved = saveAiKeySession(key)
    if (!saved) return false
    current.current = saved
    setSession(saved)
    setExpired(false)
    return true
  }, [])
  return { session, current, expired, setExpired, clear, saveKey }
}

const useValidKey = ({ session, current, clear }: ReturnType<typeof useKeySession>) => {
  const getValidKey = useCallback(() => {
    const saved = current.current
    if (saved && Date.now() >= saved.expiresAt) clear(true)
    return current.current?.apiKey ?? ''
  }, [current, clear])
  useEffect(() => {
    if (session) return watchExpiry(session.expiresAt, getValidKey)
  }, [session, getValidKey])
  return getValidKey
}

export const useAiKey = () => {
  const state = useKeySession()
  const { session, expired, setExpired, clear, saveKey } = state
  const getValidKey = useValidKey(state)
  const clearKey = useCallback(() => clear(false), [clear])
  const acknowledgeExpiry = useCallback(() => setExpired(false), [setExpired])
  return {
    apiKey: session?.apiKey ?? '',
    hasKey: Boolean(session),
    expiresAt: session?.expiresAt,
    getValidKey,
    saveKey,
    clearKey,
    expired,
    acknowledgeExpiry,
  }
}
