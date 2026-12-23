import { Pencil } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useInlineEdit } from '@/hooks/use-inline-edit'
import { KIND_LABEL } from '@/labels'
import { cn, SURFACE } from '@/lib/utils'
import type { Posting, Requirement, RequirementKind, UpdatePosting } from '@/types'
import { createId } from '@/utils'
import { RequirementForm } from './forms'
import { RowMenu } from './RowMenu'
import { AddButton, EmptyLine, SectionHead } from './SectionHead'

const KIND_TONE: Record<RequirementKind, string> = {
  qualification: 'border-kind-qualification text-planned-fg',
  preferred: 'border-kind-preferred text-pending-fg',
  competency: 'border-kind-competency text-applied-fg',
  duty: 'border-input text-muted-foreground',
}

interface RequirementsSectionProps {
  posting: Posting
  onUpdate: UpdatePosting
}

export function RequirementsSection({ posting, onUpdate }: RequirementsSectionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const adding = useInlineEdit()
  const { requirements } = posting
  const linked = requirements.filter((item) => item.experience.trim()).length

  const save = (id: string, patch: Omit<Requirement, 'id'>, message: string) => {
    onUpdate(
      (p) => ({ ...p, requirements: p.requirements.map((item) => (item.id === id ? { ...item, ...patch } : item)) }),
      message,
    )
  }

  return (
    <section className={cn(SURFACE, 'grid gap-3')} aria-labelledby="section-requirements">
      <SectionHead
        id="section-requirements"
        headingRef={headingRef}
        title="공고 요건과 내 경험"
        meta={
          requirements.length > 0 && (
            <span className="caption-3 rounded-full bg-brand-soft px-2 py-0.5 text-foreground">
              경험 연결 {linked}/{requirements.length}
            </span>
          )
        }
      />

      {requirements.length === 0 ? (
        <EmptyLine>아직 정리한 요건이 없습니다. 공고의 자격 요건이나 우대 사항을 한 줄씩 옮겨 적어 보세요.</EmptyLine>
      ) : (
        <ul className="grid divide-y divide-border">
          {requirements.map((item, index) => (
            <RequirementItem
              key={item.id}
              item={item}
              index={index}
              onSave={(patch) => save(item.id, patch, `요건 ${index + 1}을 저장했습니다.`)}
              onDelete={() => {
                onUpdate(
                  (p) => ({ ...p, requirements: p.requirements.filter((req) => req.id !== item.id) }),
                  `요건 ${index + 1}을 삭제했습니다.`,
                )
                headingRef.current?.focus()
              }}
            />
          ))}
        </ul>
      )}

      {adding.editing ? (
        <RequirementForm
          idPrefix={`new-req-${posting.id}`}
          ariaLabel="요건 추가"
          emptyMessage="추가할 요건 내용을 입력해 주세요."
          mode={{ kind: 'add', submitLabel: '요건 추가', onCancel: adding.close }}
          onSubmit={(values) =>
            onUpdate(
              (p) => ({ ...p, requirements: [...p.requirements, { id: createId(), ...values }] }),
              `${KIND_LABEL[values.kind]} 항목을 추가했습니다.`,
            )
          }
        />
      ) : (
        <AddButton ref={adding.triggerRef} onClick={adding.open}>
          요건 추가
        </AddButton>
      )}
    </section>
  )
}

/**
 * 요건 한 줄: 구분과 요건 내용, 그 옆(좁은 화면에서는 아래)에 연결한 경험.
 * 경험이 비어 있으면 바로 ‘경험 연결’을 누를 수 있고, 수정·삭제는 더보기 메뉴에 있다.
 */
function RequirementItem({
  item,
  index,
  onSave,
  onDelete,
}: {
  item: Requirement
  index: number
  onSave: (patch: Omit<Requirement, 'id'>) => void
  onDelete: () => void
}) {
  const edit = useInlineEdit()
  const name = `요건 ${index + 1}`
  const hasExperience = item.experience.trim() !== ''
  // 폼을 닫으면 연 버튼으로 포커스를 돌려준다. ‘경험 연결’ 버튼은 경험을 저장하면 사라지므로 그때는 메뉴 버튼으로 돌려준다.
  const [openedFrom, setOpenedFrom] = useState<'menu' | 'link'>('menu')
  const returnToLink = openedFrom === 'link' && !hasExperience

  if (edit.editing) {
    return (
      <li className="py-3">
        <RequirementForm
          idPrefix={item.id}
          ariaLabel={`${name} 수정`}
          emptyMessage="요건 내용을 입력해 주세요."
          defaultValues={{ kind: item.kind, text: item.text, experience: item.experience }}
          mode={{ kind: 'edit', onCancel: edit.close }}
          onSubmit={(values) => {
            onSave(values)
            edit.close()
          }}
        />
      </li>
    )
  }

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 py-3">
      <div className="grid min-w-0 gap-x-6 gap-y-2 md:grid-cols-2">
        <div className="grid content-start justify-items-start gap-1">
          <span className={cn('caption-3 rounded-md border px-2 py-0.5', KIND_TONE[item.kind])}>{KIND_LABEL[item.kind]}</span>
          <p className="body-2 wrap-break-word whitespace-pre-wrap">
            <span className="sr-only">{name}: </span>
            {item.text}
          </p>
        </div>

        {hasExperience ? (
          <div className="grid content-start gap-1 border-l-2 border-border pl-3">
            <p className="caption-4 text-muted-foreground">연결한 경험</p>
            <p className="body-6 wrap-break-word whitespace-pre-wrap">{item.experience}</p>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-2 border-l-2 border-dashed border-input pl-3">
            <p className="caption-2 text-muted-foreground">연결한 경험 없음</p>
            <Button
              ref={returnToLink ? edit.triggerRef : undefined}
              variant="ghost"
              size="sm"
              className="-ml-1 px-2 text-foreground"
              aria-label={`${name}에 경험 연결`}
              onClick={() => {
                setOpenedFrom('link')
                edit.open()
              }}
            >
              경험 연결
            </Button>
          </div>
        )}
      </div>

      <RowMenu
        label={`${name} 메뉴`}
        triggerRef={returnToLink ? undefined : edit.triggerRef}
        remove={{ target: name, onConfirm: onDelete }}
      >
        <DropdownMenuItem
          onSelect={() => {
            setOpenedFrom('menu')
            edit.open()
          }}
        >
          <Pencil />
          수정
        </DropdownMenuItem>
      </RowMenu>
    </li>
  )
}
