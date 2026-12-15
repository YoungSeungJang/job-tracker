import type { ReactNode, Ref } from 'react'

interface SectionHeadProps {
  id: string
  title: string
  headingRef?: Ref<HTMLHeadingElement>
  /** 제목 옆에 붙는 보조 정보 */
  aside?: ReactNode
  children: ReactNode
}

/** 상세 화면 구역의 제목과 설명. 항목을 지운 뒤 포커스를 받을 수 있도록 제목에 tabIndex를 둔다. */
export function SectionHead({ id, title, headingRef, aside, children }: SectionHeadProps) {
  return (
    <div className="grid gap-1">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 id={id} ref={headingRef} className="heading-6" tabIndex={-1}>
          {title}
        </h2>
        {aside}
      </div>
      <p className="body-6 text-muted-foreground">{children}</p>
    </div>
  )
}
