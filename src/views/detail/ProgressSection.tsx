import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ResultBadge } from '../../components/Badges'
import { ConfirmDelete } from '../../components/ConfirmDelete'
import { TextField } from '../../components/Field'
import { ArrowDownIcon, ArrowUpIcon, PlusIcon } from '../../components/Icons'
import { useInlineEdit } from '../../hooks'
import { RESULT_LABEL, RESULT_ORDER, STATUS_HINT, STATUS_LABEL, STATUS_ORDER } from '../../labels'
import type { ApplicationStatus, Posting, Stage, StageResult, UpdatePosting } from '../../types'
import { createId, formatDate, isValidDateString, moveItem, summarizeStages } from '../../utils'

const STATUS_WITH_PARTICLE: Record<ApplicationStatus, string> = {
  planned: '지원 예정으로',
  applied: '지원 중으로',
  closed: '종료로',
}

const RESULT_WITH_PARTICLE: Record<StageResult, string> = {
  pending: '대기로',
  passed: '합격으로',
  failed: '탈락으로',
}

const STAGE_SUGGESTIONS = ['서류 전형', '코딩 테스트', '과제 전형', '인적성 검사', '1차 면접', '2차 면접', '최종 면접', '처우 협의']

interface ProgressSectionProps {
  posting: Posting
  onUpdate: UpdatePosting
}

export function ProgressSection({ posting, onUpdate }: ProgressSectionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  /** 순서를 옮긴 뒤 다시 포커스를 줄 버튼 id */
  const pendingFocus = useRef<string | null>(null)
  const summary = summarizeStages(posting.stages)
  const statusName = `status-${posting.id}`

  useEffect(() => {
    const targetId = pendingFocus.current
    if (!targetId) return
    pendingFocus.current = null
    const element = document.getElementById(targetId)
    if (element instanceof HTMLButtonElement && !element.disabled) element.focus()
    else headingRef.current?.focus()
  }, [posting.stages])

  const setStatus = (status: ApplicationStatus) => {
    onUpdate((p) => ({ ...p, status }), `지원 상태를 ${STATUS_WITH_PARTICLE[status]} 바꿨습니다.`)
  }

  const updateStage = (id: string, patch: Partial<Stage>, message: string) => {
    onUpdate((p) => ({ ...p, stages: p.stages.map((stage) => (stage.id === id ? { ...stage, ...patch } : stage)) }), message)
  }

  const moveStage = (index: number, direction: -1 | 1) => {
    const stage = posting.stages[index]
    const target = index + direction
    onUpdate(
      (p) => ({ ...p, stages: moveItem(p.stages, index, target) }),
      `${stage.name} 전형을 ${target + 1}번째 순서로 옮겼습니다.`,
    )
    const firstOrLast = target === 0 || target === posting.stages.length - 1
    const keep = direction === -1 ? 'up' : 'down'
    const other = direction === -1 ? 'down' : 'up'
    pendingFocus.current = `stage-${stage.id}-${firstOrLast ? other : keep}`
  }

  const deleteStage = (stage: Stage) => {
    onUpdate((p) => ({ ...p, stages: p.stages.filter((item) => item.id !== stage.id) }), `${stage.name} 전형을 삭제했습니다.`)
    headingRef.current?.focus()
  }

  const showCloseSuggestion = posting.status !== 'closed' && (summary.result === 'failed' || (summary.result === 'passed' && posting.stages.length > 1))

  return (
    <section className="card detail-section" aria-labelledby="section-progress">
      <div className="section-head">
        <h2 id="section-progress" ref={headingRef} className="heading-6" tabIndex={-1}>
          진행 현황
        </h2>
        <p className="body-6 text-muted">지원 상태와 전형별 결과는 서로 따로 저장됩니다.</p>
      </div>

      <fieldset className="fieldset">
        <legend className="field-label title-4">지원 상태</legend>
        <div className="segmented">
          {STATUS_ORDER.map((status) => (
            <label key={status} className="segment">
              <input
                type="radio"
                name={statusName}
                value={status}
                checked={posting.status === status}
                onChange={() => setStatus(status)}
              />
              <span className="segment-face">
                <span className="body-5">{STATUS_LABEL[status]}</span>
                <span className="caption-5 text-muted">{STATUS_HINT[status]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {showCloseSuggestion && (
        <div className="inline-suggestion">
          <p className="caption-2">
            현재 전형 결과가 {summary.result === 'failed' ? '탈락' : '모두 합격'}입니다. 지원이 마무리됐다면 지원 상태를 종료로 바꿔 둘 수 있습니다.
          </p>
          <button type="button" className="btn btn-secondary button-sm" onClick={() => setStatus('closed')}>
            종료로 바꾸기
          </button>
        </div>
      )}

      <div className="subsection">
        <div className="subsection-head">
          <h3 className="title-3">전형과 결과</h3>
          <p className="caption-2 text-muted">전형을 추가하고 순서를 바꿀 수 있습니다. 결과는 고르는 즉시 저장됩니다.</p>
        </div>

        {posting.stages.length === 0 ? (
          <p className="empty-inline body-6 text-muted">아직 추가한 전형이 없습니다. 아래에서 서류 전형부터 추가해 보세요.</p>
        ) : (
          <ol className="stage-list">
            {posting.stages.map((stage, index) => (
              <StageItem
                key={stage.id}
                stage={stage}
                index={index}
                total={posting.stages.length}
                onResult={(result) =>
                  updateStage(stage.id, { result }, `${stage.name} 결과를 ${RESULT_WITH_PARTICLE[result]} 저장했습니다.`)
                }
                onSave={(name, date) => updateStage(stage.id, { name, date }, `${name} 전형 정보를 저장했습니다.`)}
                onMove={(direction) => moveStage(index, direction)}
                onDelete={() => deleteStage(stage)}
              />
            ))}
          </ol>
        )}

        <AddStageForm
          postingId={posting.id}
          onAdd={(name, date) =>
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
  onResult: (result: StageResult) => void
  onSave: (name: string, date: string) => void
  onMove: (direction: -1 | 1) => void
  onDelete: () => void
}

function StageItem({ stage, index, total, onResult, onSave, onMove, onDelete }: StageItemProps) {
  const edit = useInlineEdit<HTMLInputElement>()
  const [name, setName] = useState(stage.name)
  const [date, setDate] = useState(stage.date)
  const [error, setError] = useState('')
  const resultId = `stage-${stage.id}-result`

  const startEdit = () => {
    setName(stage.name)
    setDate(stage.date)
    setError('')
    edit.open()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setError('전형 이름을 입력해 주세요.')
      edit.fieldRef.current?.focus()
      return
    }
    onSave(name.trim(), isValidDateString(date) ? date : '')
    edit.close()
  }

  return (
    <li className={`stage-item result-border-${stage.result}`}>
      <span className="stage-index caption-3" aria-hidden="true">
        {index + 1}
      </span>

      {edit.editing ? (
        <form
          className="stage-edit"
          noValidate
          onSubmit={submit}
          onKeyDown={(event) => {
            if (event.key === 'Escape') edit.close()
          }}
          aria-label={`${stage.name} 전형 수정`}
        >
          <TextField
            id={`stage-${stage.id}-name`}
            label="전형 이름"
            value={name}
            maxLength={100}
            inputRef={edit.fieldRef}
            error={error}
            onChange={(value) => {
              setName(value)
              setError('')
            }}
          />
          <TextField id={`stage-${stage.id}-date`} label="일정" optionalMark type="date" value={date} onChange={setDate} />
          <div className="inline-actions">
            <button type="submit" className="btn btn-primary button-sm">
              저장
            </button>
            <button type="button" className="btn btn-ghost button-sm" onClick={edit.close}>
              취소
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="stage-info">
            <p className="title-3">
              <span className="visually-hidden">{index + 1}번째 전형 </span>
              {stage.name}
            </p>
            <p className="caption-2 text-muted">{stage.date ? formatDate(stage.date) : '일정 미정'}</p>
          </div>

          <div className="stage-result">
            <label className="visually-hidden" htmlFor={resultId}>
              {stage.name} 결과
            </label>
            <ResultBadge result={stage.result} />
            <select
              id={resultId}
              className="input select select-compact body-5"
              value={stage.result}
              onChange={(event) => onResult(event.target.value as StageResult)}
            >
              {RESULT_ORDER.map((result) => (
                <option key={result} value={result}>
                  {RESULT_LABEL[result]}
                </option>
              ))}
            </select>
          </div>

          <div className="stage-actions">
            <button
              id={`stage-${stage.id}-up`}
              type="button"
              className="btn btn-icon"
              aria-label={`${stage.name} 위로 옮기기`}
              disabled={index === 0}
              onClick={() => onMove(-1)}
            >
              <ArrowUpIcon width={18} height={18} />
            </button>
            <button
              id={`stage-${stage.id}-down`}
              type="button"
              className="btn btn-icon"
              aria-label={`${stage.name} 아래로 옮기기`}
              disabled={index === total - 1}
              onClick={() => onMove(1)}
            >
              <ArrowDownIcon width={18} height={18} />
            </button>
            <button
              ref={edit.triggerRef}
              type="button"
              className="btn btn-ghost button-sm"
              aria-label={`${stage.name} 수정`}
              onClick={startEdit}
            >
              수정
            </button>
            <ConfirmDelete target={`${stage.name} 전형`} onConfirm={onDelete} />
          </div>
        </>
      )}
    </li>
  )
}

function AddStageForm({ postingId, onAdd }: { postingId: string; onAdd: (name: string, date: string) => void }) {
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [error, setError] = useState('')
  const nameRef = useRef<HTMLInputElement>(null)
  const listId = `stage-suggestions-${postingId}`

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setError('추가할 전형 이름을 입력해 주세요. 예: 1차 면접')
      nameRef.current?.focus()
      return
    }
    onAdd(name.trim(), isValidDateString(date) ? date : '')
    setName('')
    setDate('')
    setError('')
    nameRef.current?.focus()
  }

  return (
    <form className="add-form add-form-row" noValidate onSubmit={submit} aria-label="전형 추가">
      <div className="field">
        <label className="field-label title-4" htmlFor={`new-stage-${postingId}`}>
          새 전형 이름
        </label>
        <input
          ref={nameRef}
          id={`new-stage-${postingId}`}
          className="input body-3"
          list={listId}
          value={name}
          maxLength={100}
          autoComplete="off"
          placeholder="예: 코딩 테스트"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `new-stage-${postingId}-error` : undefined}
          onChange={(event) => {
            setName(event.target.value)
            setError('')
          }}
        />
        <datalist id={listId}>
          {STAGE_SUGGESTIONS.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
        {error && (
          <p className="field-error caption-2" id={`new-stage-${postingId}-error`}>
            {error}
          </p>
        )}
      </div>
      <TextField id={`new-stage-date-${postingId}`} label="일정" optionalMark type="date" value={date} onChange={setDate} />
      <button type="submit" className="btn btn-secondary button-md add-form-submit">
        <PlusIcon width={18} height={18} />
        전형 추가
      </button>
    </form>
  )
}
