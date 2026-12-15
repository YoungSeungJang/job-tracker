import { useEffect, useRef, useState } from 'react'

/**
 * 인라인 편집 열기/닫기와 포커스 이동을 함께 관리한다.
 * 열면 첫 입력 칸으로, 닫으면 편집을 연 버튼으로 포커스를 돌려준다.
 */
export function useInlineEdit<F extends HTMLElement>() {
  const [editing, setEditing] = useState(false)
  const fieldRef = useRef<F>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)

  useEffect(() => {
    if (editing) {
      fieldRef.current?.focus()
    } else if (restoreFocus.current) {
      restoreFocus.current = false
      triggerRef.current?.focus()
    }
  }, [editing])

  return {
    editing,
    fieldRef,
    triggerRef,
    open: () => setEditing(true),
    close: () => {
      restoreFocus.current = true
      setEditing(false)
    },
  }
}
