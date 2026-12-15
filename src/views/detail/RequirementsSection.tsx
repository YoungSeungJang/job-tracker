import { useRef } from 'react'
import { ConfirmDelete } from '@/components/confirm-delete'
import { Button } from '@/components/ui/button'
import { useInlineEdit } from '@/hooks/use-inline-edit'
import { KIND_LABEL } from '@/labels'
import { cn, SURFACE } from '@/lib/utils'
import type { Posting, Requirement, RequirementKind, UpdatePosting } from '@/types'
import { createId } from '@/utils'
import { RequirementForm } from './forms'
import { SectionHead } from './SectionHead'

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
  const linked = posting.requirements.filter((item) => item.experience.trim()).length

  const save = (id: string, patch: Omit<Requirement, 'id'>, message: string) => {
    onUpdate(
      (p) => ({ ...p, requirements: p.requirements.map((item) => (item.id === id ? { ...item, ...patch } : item)) }),
      message,
    )
  }

  return (
    <section className={cn(SURFACE, 'grid gap-6')} aria-labelledby="section-requirements">
      <SectionHead
        id="section-requirements"
        headingRef={headingRef}
        title="공고 요건과 내 경험"
        aside={
          posting.requirements.length > 0 && (
            <span className="caption-3 rounded-full bg-brand-soft px-2 py-0.5 text-primary">
              경험 연결 {linked}/{posting.requirements.length}
            </span>
          )
        }
      >
        기업이 공고에서 원하는 자격과 역량을 적고, 이력서에서 강조할 내 경험을 요건마다 연결합니다.
      </SectionHead>

      {posting.requirements.length === 0 ? (
        <p className="body-6 rounded-xl border border-dashed border-input p-4 text-muted-foreground">
          아직 정리한 요건이 없습니다. 공고의 자격 요건이나 우대 사항을 한 줄씩 옮겨 적어 보세요.
        </p>
      ) : (
        <ul className="grid gap-3">
          {posting.requirements.map((item, index) => (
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

      <RequirementForm
        idPrefix={`new-req-${posting.id}`}
        ariaLabel="요건 추가"
        emptyMessage="추가할 요건 내용을 입력해 주세요."
        mode={{ kind: 'add', submitLabel: '요건 추가' }}
        onSubmit={(values) =>
          onUpdate(
            (p) => ({ ...p, requirements: [...p.requirements, { id: createId(), ...values }] }),
            `${KIND_LABEL[values.kind]} 항목을 추가했습니다.`,
          )
        }
      />
    </section>
  )
}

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

  if (edit.editing) {
    return (
      <li className="rounded-xl border border-primary p-4">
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
    <li className="grid gap-3 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={cn('caption-3 rounded-md border px-2 py-0.5', KIND_TONE[item.kind])}>{KIND_LABEL[item.kind]}</span>
        <div className="flex flex-wrap items-center gap-1">
          <Button ref={edit.triggerRef} variant="ghost" size="sm" aria-label={`${name} 수정`} onClick={edit.open}>
            {item.experience ? '수정' : '경험 연결'}
          </Button>
          <ConfirmDelete target={name} onConfirm={onDelete} />
        </div>
      </div>
      <p className="body-2">
        <span className="sr-only">{name}: </span>
        {item.text}
      </p>
      <div
        className={cn(
          'grid gap-1 rounded-lg border p-3',
          item.experience ? 'border-transparent bg-brand-soft' : 'border-dashed border-input',
        )}
      >
        <p className="caption-3 text-primary">이력서에 연결할 내 경험</p>
        {item.experience ? (
          <p className="body-6 whitespace-pre-wrap">{item.experience}</p>
        ) : (
          <p className="caption-2 text-muted-foreground">아직 연결한 경험이 없습니다. ‘경험 연결’을 눌러 적어 보세요.</p>
        )}
      </div>
    </li>
  )
}
