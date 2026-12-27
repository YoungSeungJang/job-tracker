import { Pencil, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useInlineEdit } from '@/hooks/use-inline-edit'
import { KIND_LABEL } from '@/labels'
import type { Posting, Requirement, UpdatePosting } from '@/types'
import { createId } from '@/utils'
import { RequirementForm } from './forms'
import { RowMenu } from './RowMenu'
import { AddButton, EmptyState, SectionHead } from './SectionHead'

/** 넓은 화면의 두 칸: 공고 요건 | 연결한 내 경험 | 메뉴 */
const ROW_GRID = 'md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:gap-x-8'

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
    <section className="grid gap-4" aria-labelledby="section-requirements">
      <SectionHead
        id="section-requirements"
        headingRef={headingRef}
        title="공고 요건과 내 경험"
        meta={requirements.length > 0 && `경험 연결 ${linked}/${requirements.length}`}
        description={requirements.length > 0 && '공고에서 요구하는 내용 옆에 이력서에서 보여 줄 내 경험을 이어 둡니다.'}
      />

      <div className="grid gap-2">
        {requirements.length === 0 ? (
          <EmptyState title="아직 정리한 요건이 없습니다">
            공고의 자격 요건이나 우대 사항을 한 줄씩 옮겨 적어 보세요. 요건마다 내 경험을 연결하면 이력서에 쓸 내용이 정리됩니다.
          </EmptyState>
        ) : (
          <div className="grid">
            {/* 넓은 화면에서만 보이는 칸 이름. 각 행에는 화면 읽기용 이름이 따로 있다. */}
            <div className={`caption-4 hidden pb-2 text-muted-foreground md:grid ${ROW_GRID}`} aria-hidden="true">
              <span>공고 요건</span>
              <span>연결한 내 경험</span>
              <span className="w-10" />
            </div>
            <ul className="grid divide-y divide-border border-y border-border">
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
          </div>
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
      </div>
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
    <li className={`grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 gap-y-3 py-4 ${ROW_GRID}`}>
      <div className="grid min-w-0 content-start gap-1">
        <p className="caption-4 text-muted-foreground">{KIND_LABEL[item.kind]}</p>
        <p className="body-2 wrap-break-word whitespace-pre-wrap">
          <span className="sr-only">{name}: </span>
          {item.text}
        </p>
      </div>

      {/* 좁은 화면에서는 요건 아래 줄로 내려가고, 메뉴는 요건 줄 오른쪽에 남는다. */}
      <div className="col-start-1 row-start-2 grid min-w-0 content-start gap-1 md:col-start-2 md:row-start-1">
        <p className="caption-4 text-muted-foreground md:sr-only">연결한 경험</p>
        {hasExperience ? (
          <p className="body-6 wrap-break-word whitespace-pre-wrap text-ink-secondary">{item.experience}</p>
        ) : (
          <div className="flex flex-wrap items-center gap-x-1">
            <p className="caption-2 text-muted-foreground">아직 연결한 경험이 없습니다.</p>
            <Button
              ref={returnToLink ? edit.triggerRef : undefined}
              variant="ghost"
              size="sm"
              className="-my-2 px-2 text-foreground"
              aria-label={`${name}에 경험 연결`}
              onClick={() => {
                setOpenedFrom('link')
                edit.open()
              }}
            >
              <Plus />
              경험 연결
            </Button>
          </div>
        )}
      </div>

      <RowMenu
        label={`${name} 메뉴`}
        className="col-start-2 row-start-1 -mt-2 md:col-start-3"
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
