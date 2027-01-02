import { useEffect, useId, useRef, type ReactNode } from 'react'

interface DialogProps {
  title: string
  children: ReactNode
  /** 없으면 Esc로 닫을 수 없다. */
  onClose?: () => void
}

export function Dialog({ title, children, onClose }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose?.()
      }}
      // 브라우저는 Esc를 두 번 누르면 onCancel을 막아도 창을 닫는다.
      onClose={(event) => {
        if (event.currentTarget.open) return
        if (onClose) onClose()
        else event.currentTarget.showModal()
      }}
    >
      <h2 id={titleId}>{title}</h2>
      {children}
    </dialog>
  )
}
