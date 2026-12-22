import { Plus } from 'lucide-react'
import type { ComponentProps, ReactNode, Ref } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface SectionHeadProps {
  id: string
  title: string
  headingRef?: Ref<HTMLHeadingElement>
  /** 제목 옆의 건수 등 짧은 보조 정보 */
  meta?: ReactNode
}

/** 상세 탭 안 구역의 제목. 항목을 지운 뒤 포커스를 받을 수 있도록 제목에 tabIndex를 둔다. */
export function SectionHead({ id, title, headingRef, meta }: SectionHeadProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <h2 id={id} ref={headingRef} className="heading-6" tabIndex={-1}>
        {title}
      </h2>
      {meta}
    </div>
  )
}

/** 접힌 추가 폼을 여는 버튼. 폼이 열린 동안에는 폼이 이 자리를 대신한다. */
export function AddButton({ className, children, ...props }: ComponentProps<typeof Button>) {
  return (
    <Button variant="secondary" size="sm" className={cn('justify-self-start', className)} {...props}>
      <Plus />
      {children}
    </Button>
  )
}

/** 목록이 비었을 때의 한 줄 안내 */
export function EmptyLine({ children }: { children: ReactNode }) {
  return <p className="body-6 text-muted-foreground">{children}</p>
}
