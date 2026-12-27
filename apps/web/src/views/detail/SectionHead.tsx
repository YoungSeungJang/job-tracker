import { Plus } from 'lucide-react'
import type { ComponentProps, ReactNode, Ref } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface SectionHeadProps {
  id: string
  title: string
  headingRef?: Ref<HTMLHeadingElement>
  /** 제목 옆의 건수 등 짧은 보조 정보. 배지 대신 회색 글자로 둔다. */
  meta?: ReactNode
  /** 제목 아래 한 줄 안내 */
  description?: ReactNode
}

/** 상세 탭 안 구역의 제목. 항목을 지운 뒤 포커스를 받을 수 있도록 제목에 tabIndex를 둔다. */
export function SectionHead({ id, title, headingRef, meta, description }: SectionHeadProps) {
  return (
    <div className="grid gap-1">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id={id} ref={headingRef} className="heading-6" tabIndex={-1}>
          {title}
        </h2>
        {meta && <span className="caption-2 text-muted-foreground tabular-nums">{meta}</span>}
      </div>
      {description && <p className="caption-2 max-w-2xl text-muted-foreground">{description}</p>}
    </div>
  )
}

/**
 * 접힌 추가 폼을 여는 버튼. 목록 끝에 이어 쓰는 자리라서 테두리 없는 잉크 글자로 두고,
 * 왼쪽 여백만큼 당겨 더하기 아이콘이 목록의 글자 줄과 맞게 한다. 폼이 열린 동안에는 폼이 이 자리를 대신한다.
 */
export function AddButton({ className, children, ...props }: ComponentProps<typeof Button>) {
  return (
    <Button variant="ghost" size="sm" className={cn('-ml-3 justify-self-start text-foreground', className)} {...props}>
      <Plus />
      {children}
    </Button>
  )
}

/** 목록이 비었을 때: 무엇이 비었는지 한 줄, 무엇을 적으면 되는지 한 줄. 바로 아래 추가 버튼이 이어진다. */
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="grid max-w-2xl gap-1">
      <p className="title-4">{title}</p>
      {children && <p className="body-6 text-muted-foreground">{children}</p>}
    </div>
  )
}

/** 회차 안처럼 작은 목록이 비었을 때의 한 줄 안내 */
export function EmptyLine({ children }: { children: ReactNode }) {
  return <p className="body-6 text-muted-foreground">{children}</p>
}
