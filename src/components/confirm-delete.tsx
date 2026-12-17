import { useRef, useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

interface ConfirmDeleteProps {
  /** 대화상자와 스크린 리더에 쓰는 대상 이름. 예: "1차 면접 기록" */
  target: string
  onConfirm: () => void
  label?: string
}

/**
 * 삭제 전에 확인 대화상자를 띄운다.
 * 삭제는 대화상자가 닫힌 뒤 실행해서, 호출한 쪽이 옮긴 포커스를 대화상자가 되돌리지 않게 한다.
 */
export function ConfirmDelete({ target, onConfirm, label = '삭제' }: ConfirmDeleteProps) {
  const [open, setOpen] = useState(false)
  const confirmed = useRef(false)

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (next) confirmed.current = false
        setOpen(next)
      }}
    >
      <AlertDialogTrigger asChild>
        <Button variant="destructive-ghost" size="sm" aria-label={`${target} ${label}`}>
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent
        className="gap-6 rounded-2xl p-6 sm:max-w-md"
        onCloseAutoFocus={(event) => {
          if (!confirmed.current) return
          event.preventDefault()
          confirmed.current = false
          onConfirm()
        }}
      >
        <AlertDialogHeader className="place-items-start gap-2 text-left">
          <AlertDialogTitle className="heading-6">{target} 삭제</AlertDialogTitle>
          <AlertDialogDescription className="body-6 text-muted-foreground">
            삭제하면 되돌릴 수 없습니다. 계속할까요?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="-mx-6 -mb-6 rounded-b-2xl bg-muted/60 px-6 py-4">
          <AlertDialogCancel variant="ghost" size="sm">
            취소
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="sm"
            onClick={() => {
              confirmed.current = true
            }}
          >
            삭제 확정
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
