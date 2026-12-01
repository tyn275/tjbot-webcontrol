import { useState, useCallback } from 'react'
import { buildDefaultHlsUrl, buildDefaultRtspUrl } from '../../../services/media/stream-urls'

interface UrlFieldState {
  readonly custom: string | null
  readonly err: boolean
}

const INIT_URL_STATE: UrlFieldState = { custom: null, err: false }

// Hook con đồng bộ URL theo botId khi chưa tùy chỉnh và kiểm tra rỗng khi gửi
const useCameraUrlField = (defaultUrl: string) => {
  const [state, setState] = useState<UrlFieldState>(INIT_URL_STATE)
  const value = state.custom ?? defaultUrl

  const onChange = useCallback(
    (next: string) =>
      setState((p) => ({
        custom: next === defaultUrl ? null : next,
        err: next.trim() ? false : p.err,
      })),
    [defaultUrl]
  )
  const reset = useCallback(() => setState(INIT_URL_STATE), [])
  const validate = useCallback(() => {
    const valid = Boolean(value.trim())
    setState((p) => ({ ...p, err: !valid }))
    return valid
  }, [value])

  return { value, isCustom: state.custom !== null, hasError: state.err, onChange, reset, validate }
}

const useResetBothFields = (resetHls: () => void, resetRtsp: () => void) => {
  return useCallback(() => {
    resetHls()
    resetRtsp()
  }, [resetHls, resetRtsp])
}

// Hook quản lý trạng thái cấu hình hai đường dẫn HLS và RTSP của phân hệ Camera
export const useCameraConfig = (botId: string) => {
  const hls = useCameraUrlField(buildDefaultHlsUrl(botId))
  const rtsp = useCameraUrlField(buildDefaultRtspUrl(botId))
  const [isConfigOpen, setIsConfigOpen] = useState(false)
  const toggleConfig = useCallback(() => setIsConfigOpen((prev) => !prev), [])
  const resetDefaults = useResetBothFields(hls.reset, rtsp.reset)

  return {
    hls,
    rtsp,
    isCustomServer: hls.isCustom || rtsp.isCustom,
    isConfigOpen,
    setIsConfigOpen,
    toggleConfig,
    resetDefaults,
  }
}

export type CameraConfigState = ReturnType<typeof useCameraConfig>
