import { useRef, useState, type FormEvent } from 'react'
import { ConfirmDelete } from '../../components/ConfirmDelete'
import { TextArea } from '../../components/Field'
import { PlusIcon } from '../../components/Icons'
import { useInlineEdit } from '../../hooks'
import type { QuestionNote } from '../../types'

export interface QuestionListCopy {
  /** 예: "예상 질문", "받은 질문" */
  noun: string
  questionLabel: string
  questionPlaceholder: string
  noteLabel: string
  notePlaceholder: string
  addLabel: string
  emptyText: string
}

interface QuestionListProps {
  idPrefix: string
  items: QuestionNote[]
  copy: QuestionListCopy
  onAdd: (question: string, note: string) => void
  onSave: (id: string, question: string, note: string) => void
  onDelete: (item: QuestionNote) => void
}

export function QuestionList({ idPrefix, items, copy, onAdd, onSave, onDelete }: QuestionListProps) {
  return (
    <div className="question-block">
      {items.length === 0 ? (
        <p className="empty-inline body-6 text-muted">{copy.emptyText}</p>
      ) : (
        <ol className="question-list">
          {items.map((item, index) => (
            <QuestionItem
              key={item.id}
              item={item}
              index={index}
              copy={copy}
              onSave={(question, note) => onSave(item.id, question, note)}
              onDelete={() => onDelete(item)}
            />
          ))}
        </ol>
      )}
      <AddQuestionForm idPrefix={idPrefix} copy={copy} onAdd={onAdd} />
    </div>
  )
}

function shorten(text: string): string {
  return text.length > 24 ? `${text.slice(0, 24)}…` : text
}

function QuestionItem({
  item,
  index,
  copy,
  onSave,
  onDelete,
}: {
  item: QuestionNote
  index: number
  copy: QuestionListCopy
  onSave: (question: string, note: string) => void
  onDelete: () => void
}) {
  const edit = useInlineEdit<HTMLTextAreaElement>()
  const [question, setQuestion] = useState(item.question)
  const [note, setNote] = useState(item.note)
  const [error, setError] = useState('')
  const name = `${copy.noun} ${index + 1}`

  const startEdit = () => {
    setQuestion(item.question)
    setNote(item.note)
    setError('')
    edit.open()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!question.trim()) {
      setError(`${copy.questionLabel}을 입력해 주세요.`)
      edit.fieldRef.current?.focus()
      return
    }
    onSave(question.trim(), note.trim())
    edit.close()
  }

  if (edit.editing) {
    return (
      <li className="question-item is-editing">
        <form
          className="stack-form"
          noValidate
          onSubmit={submit}
          aria-label={`${name} 수정`}
          onKeyDown={(event) => {
            if (event.key === 'Escape') edit.close()
          }}
        >
          <TextArea
            id={`${item.id}-question`}
            label={copy.questionLabel}
            rows={2}
            value={question}
            textareaRef={edit.fieldRef}
            error={error}
            onChange={(value) => {
              setQuestion(value)
              setError('')
            }}
          />
          <TextArea
            id={`${item.id}-note`}
            label={copy.noteLabel}
            optionalMark
            rows={3}
            value={note}
            placeholder={copy.notePlaceholder}
            onChange={setNote}
          />
          <div className="inline-actions">
            <button type="submit" className="btn btn-primary button-sm">
              저장
            </button>
            <button type="button" className="btn btn-ghost button-sm" onClick={edit.close}>
              취소
            </button>
          </div>
        </form>
      </li>
    )
  }

  return (
    <li className="question-item">
      <div className="question-body">
        <p className="body-2 question-text">
          <span className="question-mark caption-3" aria-hidden="true">
            Q{index + 1}
          </span>
          <span className="visually-hidden">{name}: </span>
          {item.question}
        </p>
        {item.note ? (
          <p className="body-6 note-text">
            <span className="visually-hidden">{copy.noteLabel}: </span>
            {item.note}
          </p>
        ) : (
          <p className="caption-2 text-muted">{copy.noteLabel} 없음</p>
        )}
      </div>
      <div className="item-actions">
        <button
          ref={edit.triggerRef}
          type="button"
          className="btn btn-ghost button-sm"
          aria-label={`${name} 수정: ${shorten(item.question)}`}
          onClick={startEdit}
        >
          수정
        </button>
        <ConfirmDelete target={`${name}`} onConfirm={onDelete} />
      </div>
    </li>
  )
}

function AddQuestionForm({
  idPrefix,
  copy,
  onAdd,
}: {
  idPrefix: string
  copy: QuestionListCopy
  onAdd: (question: string, note: string) => void
}) {
  const [question, setQuestion] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const questionRef = useRef<HTMLTextAreaElement>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!question.trim()) {
      setError(`추가할 ${copy.questionLabel}을 입력해 주세요.`)
      questionRef.current?.focus()
      return
    }
    onAdd(question.trim(), note.trim())
    setQuestion('')
    setNote('')
    setError('')
    questionRef.current?.focus()
  }

  return (
    <form className="add-form stack-form" noValidate onSubmit={submit} aria-label={copy.addLabel}>
      <TextArea
        id={`${idPrefix}-new-question`}
        label={copy.questionLabel}
        rows={2}
        value={question}
        placeholder={copy.questionPlaceholder}
        textareaRef={questionRef}
        error={error}
        onChange={(value) => {
          setQuestion(value)
          setError('')
        }}
      />
      <TextArea
        id={`${idPrefix}-new-note`}
        label={copy.noteLabel}
        optionalMark
        rows={2}
        value={note}
        placeholder={copy.notePlaceholder}
        onChange={setNote}
      />
      <div className="inline-actions">
        <button type="submit" className="btn btn-secondary button-sm">
          <PlusIcon width={16} height={16} />
          {copy.addLabel}
        </button>
      </div>
    </form>
  )
}
