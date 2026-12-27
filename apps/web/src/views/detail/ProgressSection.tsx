import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowDown, ArrowUp, GripVertical, Pencil } from 'lucide-react'
import { useRef } from 'react'
import { SelectInput } from '@/components/select-field'
import { passedKind, resultTone, type PassedKind } from '@/components/status-tones'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useInlineEdit } from '@/hooks/use-inline-edit'
import { RESULT_LABEL, RESULT_ORDER } from '@/labels'
import { cn } from '@/lib/utils'
import type { ApplicationStatus, Posting, Stage, StageResult, UpdatePosting } from '@/types'
import { createId, formatDate, summarizeStages } from '@/utils'
import { NameDateForm } from './forms'
import { RowMenu } from './RowMenu'
import { AddButton, EmptyState, SectionHead } from './SectionHead'

const RESULT_OPTIONS = RESULT_ORDER.map((result) => ({ value: result, label: RESULT_LABEL[result] }))

const STAGE_SUGGESTIONS = ['서류 전형', '코딩 테스트', '과제 전형', '인적성 검사', '1차 면접', '2차 면접', '최종 면접', '처우 협의']

const DRAG_INSTRUCTIONS =
  '전형 순서를 바꾸려면 스페이스나 엔터를 눌러 전형을 들고, 위아래 방향키로 옮긴 뒤 다시 스페이스나 엔터로 내려놓으세요. Esc를 누르면 취소합니다.'

interface ProgressSectionProps {
  posting: Posting
  onUpdate: UpdatePosting
  /** 전형 결과 저장. 탈락을 기록해도 지원 상태는 바꾸지 않는다. */
  onRecordResult: (stageId: string, result: StageResult) => void
  /** 지원 상태 변경. 선택 상자는 머리말에 있고, 여기서는 ‘종료로 바꾸기’ 제안에만 쓴다. */
  onStatusChange: (status: ApplicationStatus) => void
}

export function ProgressSection({ posting, onUpdate, onRecordResult, onStatusChange }: ProgressSectionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const adding = useInlineEdit()
  const summary = summarizeStages(posting.stages)
  const { stages } = posting

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const updateStage = (id: string, patch: Partial<Stage>, message: string) => {
    onUpdate((p) => ({ ...p, stages: p.stages.map((stage) => (stage.id === id ? { ...stage, ...patch } : stage)) }), message)
  }

  const reorder = (from: number, to: number) => {
    const stage = stages[from]
    onUpdate((p) => ({ ...p, stages: arrayMove(p.stages, from, to) }), `${stage.name} 전형을 ${to + 1}번째 순서로 옮겼습니다.`)
  }

  /** 메뉴의 위·아래로 옮기기. 메뉴가 닫히면 같은 행의 메뉴 버튼으로 포커스가 돌아온다. */
  const moveStage = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= stages.length) return
    reorder(index, target)
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = stages.findIndex((stage) => stage.id === active.id)
    const to = stages.findIndex((stage) => stage.id === over.id)
    if (from >= 0 && to >= 0) reorder(from, to)
  }

  const deleteStage = (stage: Stage) => {
    onUpdate((p) => ({ ...p, stages: p.stages.filter((item) => item.id !== stage.id) }), `${stage.name} 전형을 삭제했습니다.`)
    headingRef.current?.focus()
  }

  const nameOf = (id: UniqueIdentifier) => stages.find((stage) => stage.id === id)?.name ?? '전형'
  const positionOf = (id: UniqueIdentifier) => stages.findIndex((stage) => stage.id === id) + 1

  const announcements: Announcements = {
    onDragStart: ({ active }) => `${nameOf(active.id)} 전형을 들었습니다. 현재 ${positionOf(active.id)}번째입니다.`,
    onDragOver: ({ active, over }) =>
      over ? `${nameOf(active.id)} 전형이 ${positionOf(over.id)}번째 자리에 있습니다.` : `${nameOf(active.id)} 전형이 목록 밖에 있습니다.`,
    onDragEnd: ({ active, over }) =>
      over ? `${nameOf(active.id)} 전형을 ${positionOf(over.id)}번째 자리에 내려놓았습니다.` : `${nameOf(active.id)} 전형을 내려놓았습니다.`,
    onDragCancel: ({ active }) => `${nameOf(active.id)} 전형 옮기기를 취소했습니다.`,
  }

  const showCloseSuggestion =
    posting.status !== 'closed' && (summary.result === 'failed' || (summary.result === 'passed' && stages.length > 1))

  return (
    <section className="grid gap-4" aria-labelledby="section-progress">
      <SectionHead
        id="section-progress"
        headingRef={headingRef}
        title="전형과 결과"
        meta={stages.length > 0 && `${stages.length}개`}
        description={
          stages.length === 0
            ? undefined
            : posting.status === 'closed'
              ? '전형 결과는 지원 상태와 따로 저장됩니다. 결과를 고쳐도 종료 상태는 그대로입니다.'
              : '결과를 기록해도 지원 상태는 바뀌지 않습니다. 지원이 끝나면 기본 정보의 지원 상태를 종료로 바꿔 주세요.'
        }
      />

      {/* 지원 상태와 전형 결과는 따로 저장한다. 결과가 마무리됐을 때만 상태 변경을 제안하고, 직접 누르기 전에는 바꾸지 않는다. */}
      {showCloseSuggestion && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-muted px-3 py-2">
          <p className="caption-2 text-ink-secondary">
            현재 전형 결과가 {summary.result === 'failed' ? '탈락' : '모두 합격'}입니다. 지원이 마무리됐다면 종료로 바꿔 둘 수 있습니다.
          </p>
          <Button variant="secondary" size="sm" onClick={() => onStatusChange('closed')}>
            종료로 바꾸기
          </Button>
        </div>
      )}

      <div className="grid gap-2">
        {stages.length === 0 ? (
          <EmptyState title="아직 추가한 전형이 없습니다">
            서류 전형부터 최종 면접까지 이 회사의 전형을 순서대로 추가하면, 단계마다 결과를 기록할 수 있습니다.
          </EmptyState>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
            accessibility={{ announcements, screenReaderInstructions: { draggable: DRAG_INSTRUCTIONS } }}
          >
            <SortableContext items={stages.map((stage) => stage.id)} strategy={verticalListSortingStrategy}>
              <ol className="grid divide-y divide-border border-y border-border">
                {stages.map((stage, index) => (
                  <StageItem
                    key={stage.id}
                    stage={stage}
                    index={index}
                    total={stages.length}
                    passedKind={passedKind(stage, stages)}
                    onResult={(result) => {
                      if (result !== stage.result) onRecordResult(stage.id, result)
                    }}
                    onSave={(name, date) => updateStage(stage.id, { name, date }, `${name} 전형 정보를 저장했습니다.`)}
                    onMove={(direction) => moveStage(index, direction)}
                    onDelete={() => deleteStage(stage)}
                  />
                ))}
              </ol>
            </SortableContext>
          </DndContext>
        )}

        {adding.editing ? (
          <NameDateForm
            idPrefix={`new-stage-${posting.id}`}
            ariaLabel="전형 추가"
            nameLabel="새 전형 이름"
            namePlaceholder="예: 코딩 테스트"
            dateLabel="일정"
            emptyMessage="추가할 전형 이름을 입력해 주세요. 예: 1차 면접"
            suggestions={STAGE_SUGGESTIONS}
            mode={{ kind: 'add', submitLabel: '전형 추가', onCancel: adding.close }}
            onSubmit={({ name, date }) =>
              onUpdate(
                (p) => ({ ...p, stages: [...p.stages, { id: createId(), name, date, result: 'pending' }] }),
                `${name} 전형을 추가했습니다.`,
              )
            }
          />
        ) : (
          <AddButton ref={adding.triggerRef} onClick={adding.open}>
            전형 추가
          </AddButton>
        )}
      </div>
    </section>
  )
}

interface StageItemProps {
  stage: Stage
  index: number
  total: number
  passedKind: PassedKind
  onResult: (result: StageResult) => void
  onSave: (name: string, date: string) => void
  onMove: (direction: -1 | 1) => void
  onDelete: () => void
}

/**
 * 전형 한 줄: 끌기 손잡이 · 번호 · 이름과 일정 · 결과 선택 · 더보기 메뉴.
 * 결과는 선택 컨트롤 하나가 색과 글자로 함께 보여 주며, 수정·순서 이동·삭제는 메뉴에 모았다.
 * 좁은 화면에서는 결과 선택을 이름 아래 줄로 내린다.
 */
function StageItem({ stage, index, total, passedKind, onResult, onSave, onMove, onDelete }: StageItemProps) {
  const edit = useInlineEdit()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: stage.id,
    disabled: edit.editing,
  })
  const style = { transform: CSS.Translate.toString(transform), transition }

  if (edit.editing) {
    return (
      <li ref={setNodeRef} style={style} className="py-3">
        <NameDateForm
          idPrefix={`stage-${stage.id}`}
          ariaLabel={`${stage.name} 전형 수정`}
          nameLabel="전형 이름"
          dateLabel="일정"
          emptyMessage="전형 이름을 입력해 주세요."
          defaultValues={{ name: stage.name, date: stage.date }}
          mode={{ kind: 'edit', onCancel: edit.close }}
          onSubmit={({ name, date }) => {
            onSave(name, date)
            edit.close()
          }}
        />
      </li>
    )
  }

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        'grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 bg-card py-3 sm:grid-cols-[auto_auto_minmax(0,1fr)_auto_auto] sm:gap-x-3',
        isDragging && 'relative z-10 rounded-lg shadow-lg ring-1 ring-ink',
      )}
    >
      <Button
        ref={setActivatorNodeRef}
        variant="ghost"
        size="icon"
        className="w-6 cursor-grab touch-none active:cursor-grabbing pointer-coarse:w-8"
        aria-label={`${stage.name} 순서 바꾸기`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </Button>

      <span className="caption-3 w-4 text-right text-muted-foreground tabular-nums" aria-hidden="true">
        {index + 1}
      </span>

      <div className="min-w-0">
        <p className="title-3 wrap-break-word">
          <span className="sr-only">{index + 1}번째 전형 </span>
          {stage.name}
        </p>
        <p className="caption-2 text-muted-foreground tabular-nums">{stage.date ? formatDate(stage.date) : '일정 미정'}</p>
      </div>

      <SelectInput
        aria-label={`${stage.name} 결과`}
        className={cn(
          'col-start-3 row-start-2 w-auto min-w-24 justify-self-start sm:col-start-4 sm:row-start-1',
          resultTone(stage.result, passedKind),
        )}
        value={stage.result}
        options={RESULT_OPTIONS}
        onChange={onResult}
      />

      <RowMenu
        label={`${stage.name} 전형 메뉴`}
        triggerRef={edit.triggerRef}
        className="col-start-4 row-start-1 sm:col-start-5"
        remove={{ target: `${stage.name} 전형`, onConfirm: onDelete }}
      >
        <DropdownMenuItem onSelect={edit.open}>
          <Pencil />
          이름·일정 수정
        </DropdownMenuItem>
        {total > 1 && (
          <>
            <DropdownMenuItem disabled={index === 0} onSelect={() => onMove(-1)}>
              <ArrowUp />
              위로 옮기기
            </DropdownMenuItem>
            <DropdownMenuItem disabled={index === total - 1} onSelect={() => onMove(1)}>
              <ArrowDown />
              아래로 옮기기
            </DropdownMenuItem>
          </>
        )}
      </RowMenu>
    </li>
  )
}
