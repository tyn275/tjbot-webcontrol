import { useState, useCallback } from 'react'
import { dispatchRobotCommand } from '../../../services/mqtt/mqtt-client'
import { buildMuscleCommand } from '../arm.commands'
import { ARM_MUSCLE_STATE, type MuscleState } from '../arm.types'

interface MuscleParams {
  readonly botId: string
  readonly isConnected: boolean
}

// Gửi lệnh đóng/ngắt cơ bắp servo cánh tay qua kết nối MQTT
const emitMuscle = (state: MuscleState, botId: string, isConnected: boolean): boolean => {
  const cmd = buildMuscleCommand(state)
  return dispatchRobotCommand(botId, cmd, isConnected)
}

// Hook quản lý trạng thái kích hoạt cơ bắp servo cánh tay
export const useArmMuscle = ({ botId, isConnected }: MuscleParams) => {
  const [muscle, setMuscle] = useState<MuscleState>(ARM_MUSCLE_STATE.ON)

  const sendMuscle = useCallback(
    (next: MuscleState) => {
      if (emitMuscle(next, botId, isConnected)) setMuscle(next)
    },
    [botId, isConnected]
  )

  const ensureMuscleOn = useCallback(() => {
    if (muscle !== ARM_MUSCLE_STATE.ON) sendMuscle(ARM_MUSCLE_STATE.ON)
  }, [muscle, sendMuscle])

  return { muscle, sendMuscle, ensureMuscleOn }
}
