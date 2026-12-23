import { useEffect, useRef, useState } from 'react'

/**
 * 인라인 편집 열기/닫기와 포커스 이동을 함께 관리한다.
 * 열면 폼이 첫 입력 칸에 포커스를 주고, 닫으면 편집을 연 버튼으로 포커스를 돌려준다.
 */
export function useInlineEdit() {
  const [editing, setEditing] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)

  useEffect(() => {
    if (!editing && restoreFocus.current) {
      restoreFocus.current = false
      triggerRef.current?.focus()
    }
  }, [editing])

  return {
    editing,
    triggerRef,
    open: () => setEditing(true),
    close: () => {
      restoreFocus.current = true
      setEditing(false)
    },
  }
}
