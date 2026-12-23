import { Ellipsis, Trash2 } from 'lucide-react'
import { useRef, useState, type ReactNode, type RefObject } from 'react'
import { ConfirmDelete } from '@/components/confirm-delete'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

interface RowMenuProps {
  /** 메뉴 버튼의 이름. 예: "1차 면접 전형 메뉴" */
  label: string
  /** 수정 폼을 닫은 뒤 포커스를 돌려받을 버튼. useInlineEdit의 triggerRef를 넘긴다. */
  triggerRef?: RefObject<HTMLButtonElement | null>
  /** 머리말처럼 버튼을 더 드러내야 할 때 secondary */
  variant?: 'ghost' | 'secondary'
  className?: string
  /** 수정, 순서 이동 등 DropdownMenuItem */
  children?: ReactNode
  /** 마지막 항목으로 삭제를 두고, 고르면 확인 대화상자를 연다. 취소하면 메뉴 버튼으로 포커스가 돌아온다. */
  remove?: { target: string; label?: string; onConfirm: () => void }
}

/**
 * 행마다 반복되던 수정·삭제·순서 버튼을 모은 작은 더보기 메뉴. 방향키 이동과 Esc 닫기는 Radix가 처리한다.
 * 메뉴가 닫히면 기본으로 메뉴 버튼에 포커스를 돌려주지만, 고른 동작이 포커스를 다른 곳(수정 폼의 첫 칸,
 * 확인 대화상자, 다른 화면의 제목)으로 옮겼다면 그 포커스를 빼앗지 않는다.
 */
export function RowMenu({ label, triggerRef, variant = 'ghost', className, children, remove }: RowMenuProps) {
  const ownRef = useRef<HTMLButtonElement>(null)
  const ref = triggerRef ?? ownRef
  const [deleting, setDeleting] = useState(false)

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button ref={ref} variant={variant} size="icon" className={cn('shrink-0', className)} aria-label={label} title={label}>
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onCloseAutoFocus={keepMovedFocus}>
          {children}
          {remove && (
            <>
              {children && <DropdownMenuSeparator />}
              <DropdownMenuItem onSelect={() => setDeleting(true)}>
                <Trash2 />
                {remove.label ?? '삭제'}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {remove && (
        <ConfirmDelete
          open={deleting}
          onOpenChange={setDeleting}
          target={remove.target}
          label={remove.label}
          onConfirm={remove.onConfirm}
          returnFocusRef={ref}
        />
      )}
    </>
  )
}

/** 메뉴가 사라진 시점에 포커스가 이미 다른 요소에 있으면 메뉴 버튼으로 되돌리지 않는다. */
function keepMovedFocus(event: Event) {
  const active = document.activeElement
  if (active && active !== document.body) event.preventDefault()
}
