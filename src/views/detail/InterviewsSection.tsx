import { useRef, useState, type FormEvent } from 'react'
import { ConfirmDelete } from '../../components/ConfirmDelete'
import { TextField } from '../../components/Field'
import { PlusIcon } from '../../components/Icons'
import { useInlineEdit } from '../../hooks'
import type { InterviewRound, Posting, UpdatePosting } from '../../types'
import { createId, formatDate, isValidDateString } from '../../utils'
import { QuestionList, type QuestionListCopy } from './QuestionList'

const ACTUAL_COPY: QuestionListCopy = {
  noun: '받은 질문',
  questionLabel: '받은 질문',
  questionPlaceholder: '면접에서 실제로 받은 질문을 그대로 적어 두세요.',
  noteLabel: '내 답변과 회고',
  notePlaceholder: '어떻게 답했는지, 다음에 보완할 점은 무엇인지',
  addLabel: '받은 질문 추가',
  emptyText: '이 회차에 기록한 질문이 없습니다.',
}

interface InterviewsSectionProps {
  posting: Posting
  onUpdate: UpdatePosting
}

export function InterviewsSection({ posting, onUpdate }: InterviewsSectionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const interviewStageNames = posting.stages.map((stage) => stage.name).filter((name) => name.includes('면접'))

  const updateRound = (roundId: string, updater: (round: InterviewRound) => InterviewRound, message: string) => {
    onUpdate(
      (p) => ({ ...p, interviews: p.interviews.map((round) => (round.id === roundId ? updater(round) : round)) }),
      message,
    )
  }

  return (
    <section className="card detail-section" aria-labelledby="section-interviews">
      <div className="section-head">
        <h2 id="section-interviews" ref={headingRef} className="heading-6" tabIndex={-1}>
          실제 면접 질문
        </h2>
        <p className="body-6 text-muted">
          면접을 본 뒤 회차별로 실제로 받은 질문을 남깁니다. 예상 질문과 따로 보관되어 출처가 섞이지 않습니다.
        </p>
      </div>

      {posting.interviews.length === 0 ? (
        <p className="empty-inline body-6 text-muted">
          아직 기록한 면접이 없습니다. 면접을 보고 돌아오면 회차를 추가하고 받은 질문을 적어 보세요.
        </p>
      ) : (
        <div className="round-list">
          {posting.interviews.map((round) => (
            <RoundCard
              key={round.id}
              round={round}
              onSaveInfo={(name, date) => updateRound(round.id, (r) => ({ ...r, name, date }), `${name} 기록 정보를 저장했습니다.`)}
              onDelete={() => {
                onUpdate(
                  (p) => ({ ...p, interviews: p.interviews.filter((item) => item.id !== round.id) }),
                  `${round.name} 기록을 삭제했습니다.`,
                )
                headingRef.current?.focus()
              }}
              onAddQuestion={(question, note) =>
                updateRound(
                  round.id,
                  (r) => ({ ...r, questions: [...r.questions, { id: createId(), question, note }] }),
                  `${round.name}에 받은 질문을 추가했습니다.`,
                )
              }
              onSaveQuestion={(id, question, note) =>
                updateRound(
                  round.id,
                  (r) => ({ ...r, questions: r.questions.map((q) => (q.id === id ? { ...q, question, note } : q)) }),
                  `${round.name}의 질문을 저장했습니다.`,
                )
              }
              onDeleteQuestion={(item) =>
                updateRound(
                  round.id,
                  (r) => ({ ...r, questions: r.questions.filter((q) => q.id !== item.id) }),
                  `${round.name}의 질문을 삭제했습니다.`,
                )
              }
            />
          ))}
        </div>
      )}

      <AddRoundForm
        postingId={posting.id}
        suggestions={interviewStageNames}
        onAdd={(name, date) =>
          onUpdate(
            (p) => ({ ...p, interviews: [...p.interviews, { id: createId(), name, date, questions: [] }] }),
            `${name} 기록을 추가했습니다. 받은 질문을 이어서 적어 보세요.`,
          )
        }
      />
    </section>
  )
}

interface RoundCardProps {
  round: InterviewRound
  onSaveInfo: (name: string, date: string) => void
  onDelete: () => void
  onAddQuestion: (question: string, note: string) => void
  onSaveQuestion: (id: string, question: string, note: string) => void
  onDeleteQuestion: (item: InterviewRound['questions'][number]) => void
}

function RoundCard({ round, onSaveInfo, onDelete, onAddQuestion, onSaveQuestion, onDeleteQuestion }: RoundCardProps) {
  const edit = useInlineEdit<HTMLInputElement>()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [name, setName] = useState(round.name)
  const [date, setDate] = useState(round.date)
  const [error, setError] = useState('')
  const headingId = `round-${round.id}-title`

  const startEdit = () => {
    setName(round.name)
    setDate(round.date)
    setError('')
    edit.open()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setError('면접 회차 이름을 입력해 주세요.')
      edit.fieldRef.current?.focus()
      return
    }
    onSaveInfo(name.trim(), isValidDateString(date) ? date : '')
    edit.close()
  }

  return (
    <article className="round-card" aria-labelledby={headingId}>
      {edit.editing ? (
        <form
          className="round-edit"
          noValidate
          onSubmit={submit}
          aria-label={`${round.name} 정보 수정`}
          onKeyDown={(event) => {
            if (event.key === 'Escape') edit.close()
          }}
        >
          <h3 id={headingId} className="visually-hidden">
            {round.name}
          </h3>
          <TextField
            id={`${round.id}-name`}
            label="회차 이름"
            value={name}
            maxLength={100}
            inputRef={edit.fieldRef}
            error={error}
            onChange={(value) => {
              setName(value)
              setError('')
            }}
          />
          <TextField id={`${round.id}-date`} label="면접일" optionalMark type="date" value={date} onChange={setDate} />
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
        <div className="round-head">
          <div>
            <h3 id={headingId} ref={headingRef} className="title-2" tabIndex={-1}>
              {round.name}
            </h3>
            <p className="caption-2 text-muted">
              {round.date ? formatDate(round.date) : '면접일 미기록'} · 질문 {round.questions.length}개
            </p>
          </div>
          <div className="item-actions">
            <button
              ref={edit.triggerRef}
              type="button"
              className="btn btn-ghost button-sm"
              aria-label={`${round.name} 정보 수정`}
              onClick={startEdit}
            >
              수정
            </button>
            <ConfirmDelete target={`${round.name} 기록 전체`} onConfirm={onDelete} />
          </div>
        </div>
      )}

      <QuestionList
        idPrefix={`round-${round.id}`}
        items={round.questions}
        copy={ACTUAL_COPY}
        onAdd={onAddQuestion}
        onSave={onSaveQuestion}
        onDelete={(item) => {
          onDeleteQuestion(item)
          headingRef.current?.focus()
        }}
      />
    </article>
  )
}

function AddRoundForm({
  postingId,
  suggestions,
  onAdd,
}: {
  postingId: string
  suggestions: string[]
  onAdd: (name: string, date: string) => void
}) {
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [error, setError] = useState('')
  const nameRef = useRef<HTMLInputElement>(null)
  const listId = `round-suggestions-${postingId}`
  const options = Array.from(new Set([...suggestions, '1차 면접', '2차 면접', '최종 면접', '임원 면접']))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setError('면접 회차 이름을 입력해 주세요. 예: 1차 면접')
      nameRef.current?.focus()
      return
    }
    onAdd(name.trim(), isValidDateString(date) ? date : '')
    setName('')
    setDate('')
    setError('')
  }

  return (
    <form className="add-form add-form-row" noValidate onSubmit={submit} aria-label="면접 회차 추가">
      <div className="field">
        <label className="field-label title-4" htmlFor={`new-round-${postingId}`}>
          면접 회차 이름
        </label>
        <input
          ref={nameRef}
          id={`new-round-${postingId}`}
          className="input body-3"
          list={listId}
          value={name}
          maxLength={100}
          autoComplete="off"
          placeholder="예: 1차 면접"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `new-round-${postingId}-error` : undefined}
          onChange={(event) => {
            setName(event.target.value)
            setError('')
          }}
        />
        <datalist id={listId}>
          {options.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
        {error && (
          <p className="field-error caption-2" id={`new-round-${postingId}-error`}>
            {error}
          </p>
        )}
      </div>
      <TextField id={`new-round-date-${postingId}`} label="면접일" optionalMark type="date" value={date} onChange={setDate} />
      <button type="submit" className="btn btn-secondary button-md add-form-submit">
        <PlusIcon width={18} height={18} />
        회차 추가
      </button>
    </form>
  )
}
