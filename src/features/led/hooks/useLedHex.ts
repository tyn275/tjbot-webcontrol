import { useState, useCallback } from 'react'
import { resolveColorName } from '../led.commands'
import { LED_BLINK_SPEED, type LedBlinkSpeed } from '../led.types'
import { useLedActions } from './useLedActions'

const formatHexInput = (raw: string): string => {
  const clean = raw.trim().toUpperCase()
  return (clean.startsWith('#') ? clean : `#${clean}`).slice(0, 7)
}

const readDefaultHex = (): string =>
  getComputedStyle(document.documentElement).getPropertyValue('--led-default').trim().toUpperCase()

const useLedState = () => {
  const [defaultHex] = useState(readDefaultHex)
  const [hexColor, setHexColor] = useState(defaultHex)
  const [blinkTimes, setBlinkTimes] = useState<number>(5)
  const [blinkSpeed, setBlinkSpeed] = useState<LedBlinkSpeed>(LED_BLINK_SPEED.FAST)

  const handleHexChange = useCallback((raw: string) => {
    setHexColor(formatHexInput(raw))
  }, [])

  return {
    defaultHex,
    hexColor,
    blinkTimes,
    blinkSpeed,
    setBlinkTimes,
    setBlinkSpeed,
    handleHexChange,
  }
}

export const useLedHex = (botId: string, isConnected = false) => {
  const state = useLedState()
  const actions = useLedActions({
    botId,
    hex: state.hexColor,
    times: state.blinkTimes,
    speed: state.blinkSpeed,
    isConnected,
  })

  return {
    ...state,
    colorName: resolveColorName(state.hexColor),
    ...actions,
  }
}
