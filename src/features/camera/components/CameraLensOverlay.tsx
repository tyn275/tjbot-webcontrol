import type { FC } from 'react'

interface Props {
  readonly isStreaming: boolean
}

// Biểu tượng ống kính mắt robot mô phỏng trạng thái chờ hoặc đang thu phát
export const CameraLensOverlay: FC<Props> = ({ isStreaming }) => (
  <div className="position-absolute top-50 start-50 translate-middle text-center w-100">
    <div className={`mx-auto camera__lens ${isStreaming ? 'camera__lens--streaming' : ''}`}>
      <div className="camera__lens-core">
        <i className="fa-solid fa-eye-slash camera__lens-icon" />
      </div>
    </div>
    <div className="mt-2 text-muted camera__eye-hint">
      <i className="fa-solid fa-eye text-secondary" />
    </div>
  </div>
)
