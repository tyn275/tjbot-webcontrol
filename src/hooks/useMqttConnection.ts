import { useState, useEffect } from 'react'
import {
  getSessionBotId,
  connectMqtt,
  disconnectMqtt,
  subscribeMqttStatus,
  isMqttConnected,
} from '../services/mqtt/mqtt-client'
import { logStartingNetwork, logDisconnectedManual } from '../services/logger/log.service'
import { isValidBotId } from '../core/bot-id'
import { env } from '../core/env'

const handleConnect = async (botId: string): Promise<boolean> => {
  logStartingNetwork(`wss://${env.mqttHost}:${env.mqttPort}...`)
  return connectMqtt(botId)
}

const handleDisconnect = async (): Promise<boolean> => {
  await disconnectMqtt()
  logDisconnectedManual()
  return false
}

const useUnloadDisconnect = (isConnected: boolean): void => {
  useEffect(() => {
    const handleUnload = () => {
      if (isConnected) void disconnectMqtt()
    }
    window.addEventListener('beforeunload', handleUnload)
    window.addEventListener('pagehide', handleUnload)
    return () => {
      window.removeEventListener('beforeunload', handleUnload)
      window.removeEventListener('pagehide', handleUnload)
    }
  }, [isConnected])
}

export const useMqttConnection = (botId: string) => {
  const [isConnected, setIsConnected] = useState(() => isMqttConnected())
  const [isConnecting, setIsConnecting] = useState(false)
  useEffect(() => subscribeMqttStatus(setIsConnected), [])
  const sessionBotId = getSessionBotId()
  useUnloadDisconnect(sessionBotId !== null)

  const toggleConnect = async () => {
    const trimmed = botId.trim()
    if (isConnecting || (!isConnected && !isValidBotId(trimmed))) return
    setIsConnecting(true)
    try {
      if (getSessionBotId() !== null) await handleDisconnect()
      else await handleConnect(trimmed)
    } finally {
      setIsConnecting(false)
    }
  }

  return { isConnected, isConnecting, sessionBotId, toggleConnect }
}
