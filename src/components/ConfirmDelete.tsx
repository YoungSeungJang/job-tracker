import { useEffect, useRef, useState } from 'react'

interface ConfirmDeleteProps {
  /** 스크린 리더용 대상 이름. 예: "1차 면접 기록" */
  target: string
  onConfirm: () => void
  label?: string
  size?: 'sm' | 'md'
}

/**
 * 두 단계 삭제 버튼. 브라우저 확인 창 대신 같은 자리에서 확인을 받는다.
 */
export function ConfirmDelete({ target, onConfirm, label = '삭제', size = 'sm' }: ConfirmDeleteProps) {
  const [confirming, setConfirming] = useState(false)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)

  useEffect(() => {
    if (confirming) {
      confirmRef.current?.focus()
    } else if (returnFocus.current) {
      returnFocus.current = false
      triggerRef.current?.focus()
    }
  }, [confirming])

  const buttonClass = size === 'sm' ? 'button-sm' : 'button-md'

  if (!confirming) {
    return (
      <button
        ref={triggerRef}
        type="button"
        className={`btn btn-ghost btn-danger-text ${buttonClass}`}
        aria-label={`${target} ${label}`}
        onClick={() => setConfirming(true)}
      >
        {label}
      </button>
    )
  }

  return (
    <span
      className="confirm-delete"
      role="group"
      aria-label={`${target} 삭제 확인`}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          returnFocus.current = true
          setConfirming(false)
        }
      }}
    >
      <span className="caption-2 confirm-text">되돌릴 수 없습니다</span>
      <button
        ref={confirmRef}
        type="button"
        className={`btn btn-danger ${buttonClass}`}
        aria-label={`${target} 삭제 확정`}
        onClick={onConfirm}
      >
        삭제 확정
      </button>
      <button
        type="button"
        className={`btn btn-ghost ${buttonClass}`}
        onClick={() => {
          returnFocus.current = true
          setConfirming(false)
        }}
      >
        취소
      </button>
    </span>
  )
}
