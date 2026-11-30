import {
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
  type MutableRefObject,
  type PointerEvent,
  type RefObject,
} from 'react'
import { computeAngleFromMouse } from '../components/angle-dial.canvas'

interface DragOptions {
  readonly canvasRef: RefObject<HTMLCanvasElement | null>
  readonly onChange: (angle: number) => void
  readonly onCommit: (angle: number) => void
}

interface DragState {
  isDragging: boolean
  lastAngle: number
}

const handlePointerMove = (e: globalThis.PointerEvent, state: DragState, opts: DragOptions) => {
  if (!state.isDragging || !opts.canvasRef.current) return
  const next = computeAngleFromMouse(opts.canvasRef.current, e.clientX, e.clientY)
  state.lastAngle = next
  opts.onChange(next)
}

const commitDrag = (state: DragState, onCommit: (angle: number) => void): void => {
  if (!state.isDragging) return
  state.isDragging = false
  onCommit(state.lastAngle)
}

// Giữ tham chiếu tùy chọn mới nhất nhằm tránh đăng ký lại sự kiện chuột liên tục
const useLatest = <T>(value: T): MutableRefObject<T> => {
  const ref = useRef(value)
  useLayoutEffect(() => {
    ref.current = value
  })
  return ref
}

interface DragEventRefs {
  readonly stateRef: MutableRefObject<DragState>
  readonly optsRef: MutableRefObject<DragOptions>
}

const bindDragEvents = ({ stateRef, optsRef }: DragEventRefs): (() => void) => {
  const onMove = (e: globalThis.PointerEvent) =>
    handlePointerMove(e, stateRef.current, optsRef.current)
  const onUp = () => commitDrag(stateRef.current, optsRef.current.onCommit)
  const onCancel = () => {
    stateRef.current.isDragging = false
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onCancel)
  return () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onCancel)
  }
}

const useDragEvents = (
  stateRef: MutableRefObject<DragState>,
  optsRef: MutableRefObject<DragOptions>
) => {
  useEffect(() => bindDragEvents({ stateRef, optsRef }), [stateRef, optsRef])
}

// Hook hỗ trợ tương tác kéo rê con trỏ trên Canvas để tính góc quay đĩa
export const useDialDrag = (opts: DragOptions) => {
  const stateRef = useRef<DragState>({ isDragging: false, lastAngle: 0 })
  const optsRef = useLatest(opts)
  useDragEvents(stateRef, optsRef)

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLCanvasElement>) => {
      const { canvasRef, onChange } = optsRef.current
      stateRef.current.isDragging = true
      if (!canvasRef.current) return
      const next = computeAngleFromMouse(canvasRef.current, e.clientX, e.clientY)
      stateRef.current.lastAngle = next
      onChange(next)
    },
    [optsRef]
  )

  return { onPointerDown }
}
