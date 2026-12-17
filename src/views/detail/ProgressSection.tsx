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
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { ConfirmDelete } from '@/components/confirm-delete'
import { SelectInput } from '@/components/select-field'
import { ResultBadge } from '@/components/status-badges'
import { passedKind, resultTone, type PassedKind } from '@/components/status-tones'
import { StatusRadioGroup } from '@/components/status-radio-group'
import { Button } from '@/components/ui/button'
import { useInlineEdit } from '@/hooks/use-inline-edit'
import { RESULT_LABEL, RESULT_ORDER } from '@/labels'
import { cn, SURFACE } from '@/lib/utils'
import type { ApplicationStatus, Posting, Stage, StageResult, UpdatePosting } from '@/types'
import { createId, formatDate, summarizeStages } from '@/utils'
import { NameDateForm } from './forms'
import { SectionHead } from './SectionHead'

const STATUS_WITH_PARTICLE: Record<ApplicationStatus, string> = {
  planned: '지원 예정으로',
  applied: '지원 중으로',
  closed: '종료로',
}

const RESULT_OPTIONS = RESULT_ORDER.map((result) => ({ value: result, label: RESULT_LABEL[result] }))

const STAGE_SUGGESTIONS = ['서류 전형', '코딩 테스트', '과제 전형', '인적성 검사', '1차 면접', '2차 면접', '최종 면접', '처우 협의']

const DRAG_INSTRUCTIONS =
  '전형 순서를 바꾸려면 스페이스나 엔터를 눌러 전형을 들고, 위아래 방향키로 옮긴 뒤 다시 스페이스나 엔터로 내려놓으세요. Esc를 누르면 취소합니다.'

interface ProgressSectionProps {
  posting: Posting
  onUpdate: UpdatePosting
  /** 전형 결과 저장. 서류 탈락으로 지원이 끝나는 경우 지원 상태 종료까지 한 번에 저장한다. */
  onRecordResult: (stageId: string, result: StageResult) => void
}

export function ProgressSection({ posting, onUpdate, onRecordResult }: ProgressSectionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  /** 위·아래 버튼으로 옮긴 뒤 다시 포커스를 줄 버튼 id */
  const pendingFocus = useRef<string | null>(null)
  const summary = summarizeStages(posting.stages)
  const { stages } = posting

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  useEffect(() => {
    const targetId = pendingFocus.current
    if (!targetId) return
    pendingFocus.current = null
    const element = document.getElementById(targetId)
    if (element instanceof HTMLButtonElement && !element.disabled) element.focus()
    else headingRef.current?.focus()
  }, [stages])

  const setStatus = (status: ApplicationStatus) => {
    onUpdate((p) => ({ ...p, status }), `지원 상태를 ${STATUS_WITH_PARTICLE[status]} 바꿨습니다.`)
  }

  const updateStage = (id: string, patch: Partial<Stage>, message: string) => {
    onUpdate((p) => ({ ...p, stages: p.stages.map((stage) => (stage.id === id ? { ...stage, ...patch } : stage)) }), message)
  }

  const reorder = (from: number, to: number) => {
    const stage = stages[from]
    onUpdate((p) => ({ ...p, stages: arrayMove(p.stages, from, to) }), `${stage.name} 전형을 ${to + 1}번째 순서로 옮겼습니다.`)
  }

  const moveStage = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= stages.length) return
    reorder(index, target)
    const stage = stages[index]
    const firstOrLast = target === 0 || target === stages.length - 1
    const keep = direction === -1 ? 'up' : 'down'
    const other = direction === -1 ? 'down' : 'up'
    pendingFocus.current = `stage-${stage.id}-${firstOrLast ? other : keep}`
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
    <section className={cn(SURFACE, 'grid gap-6')} aria-labelledby="section-progress">
      <SectionHead id="section-progress" headingRef={headingRef} title="진행 현황">
        지원 상태와 전형별 결과는 따로 저장됩니다. 후속 전형이 진행되기 전에 서류 탈락을 기록하면 지원 상태가 종료로 바뀔 수 있습니다. 안내에서 실행 취소할 수 있습니다.
      </SectionHead>

      <fieldset className="grid min-w-0 gap-2">
        <legend id={`status-legend-${posting.id}`} className="title-4 mb-2">
          지원 상태
        </legend>
        <StatusRadioGroup
          idPrefix={`status-${posting.id}`}
          value={posting.status}
          onChange={setStatus}
          labelledBy={`status-legend-${posting.id}`}
        />
      </fieldset>

      {showCloseSuggestion && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-muted px-4 py-3">
          <p className="caption-2">
            현재 전형 결과가 {summary.result === 'failed' ? '탈락' : '모두 합격'}입니다. 지원이 마무리됐다면 지원 상태를 종료로 바꿔 둘 수 있습니다.
          </p>
          <Button variant="secondary" size="sm" onClick={() => setStatus('closed')}>
            종료로 바꾸기
          </Button>
        </div>
      )}

      <div className="grid gap-4">
        <div className="grid gap-0.5">
          <h3 className="title-3">전형과 결과</h3>
          <p className="caption-2 text-muted-foreground">
            전형을 추가하고 끌어서 순서를 바꿀 수 있습니다. 결과는 고르는 즉시 저장됩니다.
          </p>
        </div>

        {stages.length === 0 ? (
          <p className="body-6 rounded-xl border border-dashed border-input p-4 text-muted-foreground">
            아직 추가한 전형이 없습니다. 아래에서 서류 전형부터 추가해 보세요.
          </p>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
            accessibility={{ announcements, screenReaderInstructions: { draggable: DRAG_INSTRUCTIONS } }}
          >
            <SortableContext items={stages.map((stage) => stage.id)} strategy={verticalListSortingStrategy}>
              <ol className="grid gap-2">
                {stages.map((stage, index) => (
                  <StageItem
                    key={stage.id}
                    stage={stage}
                    index={index}
                    total={stages.length}
                    passedKind={passedKind(stage, stages)}
                    onResult={(result) => onRecordResult(stage.id, result)}
                    onSave={(name, date) => updateStage(stage.id, { name, date }, `${name} 전형 정보를 저장했습니다.`)}
                    onMove={(direction) => moveStage(index, direction)}
                    onDelete={() => deleteStage(stage)}
                  />
                ))}
              </ol>
            </SortableContext>
          </DndContext>
        )}

        <NameDateForm
          idPrefix={`new-stage-${posting.id}`}
          ariaLabel="전형 추가"
          nameLabel="새 전형 이름"
          namePlaceholder="예: 코딩 테스트"
          dateLabel="일정"
          emptyMessage="추가할 전형 이름을 입력해 주세요. 예: 1차 면접"
          suggestions={STAGE_SUGGESTIONS}
          mode={{ kind: 'add', submitLabel: '전형 추가' }}
          onSubmit={({ name, date }) =>
            onUpdate(
              (p) => ({ ...p, stages: [...p.stages, { id: createId(), name, date, result: 'pending' }] }),
              `${name} 전형을 추가했습니다.`,
            )
          }
        />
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

function StageItem({ stage, index, total, passedKind, onResult, onSave, onMove, onDelete }: StageItemProps) {
  const edit = useInlineEdit()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: stage.id,
    disabled: edit.editing,
  })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'grid grid-cols-[24px_minmax(0,1fr)] items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 min-[760px]:grid-cols-[24px_minmax(0,1fr)_auto_auto]',
        isDragging && 'relative z-10 border-primary shadow-lg',
      )}
    >
      <span
        className={cn(
          'caption-3 mt-0.5 inline-flex size-6 items-center justify-center self-start rounded-full',
          resultTone(stage.result, passedKind),
        )}
        aria-hidden="true"
      >
        {index + 1}
      </span>

      {edit.editing ? (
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
      ) : (
        <>
          <div className="min-w-0">
            <p className="title-3">
              <span className="sr-only">{index + 1}번째 전형 </span>
              {stage.name}
            </p>
            <p className="caption-2 text-muted-foreground">{stage.date ? formatDate(stage.date) : '일정 미정'}</p>
          </div>

          <div className="col-start-2 flex flex-wrap items-center gap-2 min-[760px]:col-auto">
            <ResultBadge result={stage.result} passedKind={passedKind} />
            <SelectInput
              aria-label={`${stage.name} 결과`}
              className="w-auto min-w-24"
              value={stage.result}
              options={RESULT_OPTIONS}
              onChange={onResult}
            />
          </div>

          <div className="col-start-2 flex flex-wrap items-center gap-1 min-[760px]:col-auto">
            <Button
              ref={setActivatorNodeRef}
              variant="outline"
              size="icon"
              className="cursor-grab touch-none active:cursor-grabbing"
              aria-label={`${stage.name} 순서 바꾸기`}
              {...attributes}
              {...listeners}
            >
              <GripVertical />
            </Button>
            <Button
              id={`stage-${stage.id}-up`}
              variant="outline"
              size="icon"
              aria-label={`${stage.name} 위로 옮기기`}
              disabled={index === 0}
              onClick={() => onMove(-1)}
            >
              <ArrowUp />
            </Button>
            <Button
              id={`stage-${stage.id}-down`}
              variant="outline"
              size="icon"
              aria-label={`${stage.name} 아래로 옮기기`}
              disabled={index === total - 1}
              onClick={() => onMove(1)}
            >
              <ArrowDown />
            </Button>
            <Button ref={edit.triggerRef} variant="ghost" size="sm" aria-label={`${stage.name} 수정`} onClick={edit.open}>
              수정
            </Button>
            <ConfirmDelete target={`${stage.name} 전형`} onConfirm={onDelete} />
          </div>
        </>
      )}
    </li>
  )
}
