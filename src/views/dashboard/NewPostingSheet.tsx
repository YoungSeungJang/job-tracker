import { Plus } from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import type { PostingFormValues } from '@/data/schemas'
import { errorSummaryId, usePostingForm } from '@/hooks/use-posting-form'
import { PostingFormFields } from '../PostingFormFields'

const ID_PREFIX = 'sheet-posting'

interface NewPostingSheetProps {
  /** 저장. 등록 후처리(강조, 토스트, 조건 초기화)는 호출한 쪽이 맡는다. 저장하면 드로어를 닫는다. */
  onSubmit: (values: PostingFormValues) => void
  className?: string
}

/**
 * 지원 현황의 ‘공고 등록’ 버튼과 등록 드로어(좁은 화면에서는 전체 화면 시트).
 * - 열리면 회사명 칸에 포커스를 주고, 닫히면 ‘공고 등록’ 버튼으로 포커스를 돌려준다.
 * - 입력한 값이 없으면 바깥 클릭, Esc, 닫기, 취소로 바로 닫는다. 입력한 값이 있으면 버릴지 먼저 묻는다.
 * - 폼은 드로어가 열릴 때마다 새로 그려지므로, 닫으면 입력 내용이 비워진다.
 */
export function NewPostingSheet({ onSubmit, className }: NewPostingSheetProps) {
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dirtyRef = useRef(false)
  /** 확인을 연 순간 드로어 안에서 포커스가 있던 칸. ‘계속 작성’하면 여기로 돌아간다. */
  const resumeRef = useRef<HTMLElement | null>(null)

  const requestClose = () => {
    if (!dirtyRef.current) {
      setOpen(false)
      return
    }
    const active = document.activeElement
    resumeRef.current = active instanceof HTMLElement && active !== document.body ? active : null
    setConfirming(true)
  }

  return (
    <Sheet open={open} onOpenChange={(next) => (next ? setOpen(true) : requestClose())}>
      <SheetTrigger asChild>
        <Button ref={triggerRef} className={className}>
          <Plus />
          공고 등록
        </Button>
      </SheetTrigger>
      <SheetContent
        // 제목 한 줄만 두고 설명은 두지 않는다. 설명이 없음을 Radix에 알려 접근성 경고가 나지 않게 한다.
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          document.getElementById(`${ID_PREFIX}-company`)?.focus()
        }}
        onCloseAutoFocus={(event) => {
          // 방금 등록한 공고로 스크롤하는 중일 수 있으므로 버튼으로 포커스만 돌려주고 화면은 움직이지 않는다.
          event.preventDefault()
          triggerRef.current?.focus({ preventScroll: true })
        }}
      >
        <SheetHeader>
          <SheetTitle>공고 등록</SheetTitle>
        </SheetHeader>

        <NewPostingForm
          dirtyRef={dirtyRef}
          onCancel={requestClose}
          onSubmit={(values) => {
            dirtyRef.current = false
            onSubmit(values)
            setOpen(false)
          }}
        />

        <DiscardConfirm
          resumeRef={resumeRef}
          open={confirming}
          onOpenChange={setConfirming}
          onDiscard={() => {
            dirtyRef.current = false
            setOpen(false)
          }}
        />
      </SheetContent>
    </Sheet>
  )
}

function NewPostingForm({
  dirtyRef,
  onCancel,
  onSubmit,
}: {
  dirtyRef: RefObject<boolean>
  onCancel: () => void
  onSubmit: (values: PostingFormValues) => void
}) {
  const controller = usePostingForm({ onSubmit })
  const { isDirty } = controller.form.formState

  useEffect(() => {
    dirtyRef.current = isDirty
  }, [dirtyRef, isDirty])

  return (
    <form
      noValidate
      onSubmit={controller.submit}
      aria-describedby={controller.errorCount ? errorSummaryId(ID_PREFIX) : undefined}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="grid flex-1 content-start gap-6 overflow-y-auto px-4 py-6 sm:px-6">
        <PostingFormFields controller={controller} idPrefix={ID_PREFIX} columns={1} status="compact" />
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-border px-4 py-3 sm:px-6">
        <Button type="button" variant="ghost" onClick={onCancel}>
          취소
        </Button>
        {/* 좁은 화면에서는 주요 버튼을 남은 폭만큼 넓혀 누르기 쉽게 한다. */}
        <Button type="submit" className="max-sm:flex-1">
          공고 등록
        </Button>
      </div>
    </form>
  )
}

/**
 * 작성 중에 닫으려 할 때의 확인. 기본 포커스는 ‘계속 작성’이라 Enter를 눌러도 입력이 사라지지 않는다.
 * 계속 작성하면 확인을 열기 전에 있던 칸으로 포커스를 돌려준다.
 */
function DiscardConfirm({
  resumeRef,
  open,
  onOpenChange,
  onDiscard,
}: {
  resumeRef: RefObject<HTMLElement | null>
  open: boolean
  onOpenChange: (open: boolean) => void
  onDiscard: () => void
}) {
  const discarded = useRef(false)

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        className="gap-6 rounded-2xl p-6 sm:max-w-md"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          // 버리고 닫으면 드로어가 ‘공고 등록’ 버튼으로 포커스를 돌려준다.
          if (discarded.current) {
            discarded.current = false
            return
          }
          const resume = resumeRef.current?.isConnected ? resumeRef.current : document.getElementById(`${ID_PREFIX}-company`)
          resume?.focus()
        }}
      >
        <AlertDialogHeader className="place-items-start gap-2 text-left">
          <AlertDialogTitle className="heading-6">작성 중인 내용을 버릴까요?</AlertDialogTitle>
          <AlertDialogDescription className="body-6 text-muted-foreground">
            입력한 공고 정보는 저장되지 않고 사라집니다.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="-mx-6 -mb-6 rounded-b-2xl bg-muted/60 px-6 py-4">
          <AlertDialogCancel variant="ghost" size="sm">
            계속 작성
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="sm"
            onClick={() => {
              discarded.current = true
              onDiscard()
            }}
          >
            버리고 닫기
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
