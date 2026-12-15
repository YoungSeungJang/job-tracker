import { useRef, useState, type FormEvent } from 'react'
import { ConfirmDelete } from '../../components/ConfirmDelete'
import { SelectField, TextArea } from '../../components/Field'
import { PlusIcon } from '../../components/Icons'
import { useInlineEdit } from '../../hooks'
import { KIND_LABEL, KIND_ORDER } from '../../labels'
import type { Posting, Requirement, RequirementKind, UpdatePosting } from '../../types'
import { createId } from '../../utils'

const KIND_OPTIONS = KIND_ORDER.map((kind) => ({ value: kind, label: KIND_LABEL[kind] }))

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
    <section className="card detail-section" aria-labelledby="section-requirements">
      <div className="section-head">
        <div className="section-title-row">
          <h2 id="section-requirements" ref={headingRef} className="heading-6" tabIndex={-1}>
            공고 요건과 내 경험
          </h2>
          {posting.requirements.length > 0 && (
            <span className="caption-3 count-pill">
              경험 연결 {linked}/{posting.requirements.length}
            </span>
          )}
        </div>
        <p className="body-6 text-muted">
          기업이 공고에서 원하는 자격과 역량을 적고, 이력서에서 강조할 내 경험을 요건마다 연결합니다.
        </p>
      </div>

      {posting.requirements.length === 0 ? (
        <p className="empty-inline body-6 text-muted">
          아직 정리한 요건이 없습니다. 공고의 자격 요건이나 우대 사항을 한 줄씩 옮겨 적어 보세요.
        </p>
      ) : (
        <ul className="requirement-list">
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

      <AddRequirementForm
        postingId={posting.id}
        onAdd={(patch) =>
          onUpdate(
            (p) => ({ ...p, requirements: [...p.requirements, { id: createId(), ...patch }] }),
            `${KIND_LABEL[patch.kind]} 항목을 추가했습니다.`,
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
  const edit = useInlineEdit<HTMLTextAreaElement>()
  const [kind, setKind] = useState<RequirementKind>(item.kind)
  const [text, setText] = useState(item.text)
  const [experience, setExperience] = useState(item.experience)
  const [error, setError] = useState('')
  const name = `요건 ${index + 1}`

  const startEdit = () => {
    setKind(item.kind)
    setText(item.text)
    setExperience(item.experience)
    setError('')
    edit.open()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim()) {
      setError('요건 내용을 입력해 주세요.')
      edit.fieldRef.current?.focus()
      return
    }
    onSave({ kind, text: text.trim(), experience: experience.trim() })
    edit.close()
  }

  if (edit.editing) {
    return (
      <li className="requirement-item is-editing">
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
            id={`${item.id}-text`}
            label="요건 내용"
            rows={2}
            value={text}
            textareaRef={edit.fieldRef}
            error={error}
            onChange={(value) => {
              setText(value)
              setError('')
            }}
          />
          <SelectField id={`${item.id}-kind`} label="구분" value={kind} options={KIND_OPTIONS} onChange={setKind} />
          <TextArea
            id={`${item.id}-experience`}
            label="이력서에 연결할 내 경험"
            optionalMark
            rows={3}
            value={experience}
            placeholder="이 요건을 보여 줄 프로젝트, 성과, 수치를 적어 두세요."
            onChange={setExperience}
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
    <li className="requirement-item">
      <div className="requirement-top">
        <span className={`kind-tag kind-${item.kind} caption-3`}>{KIND_LABEL[item.kind]}</span>
        <div className="item-actions">
          <button
            ref={edit.triggerRef}
            type="button"
            className="btn btn-ghost button-sm"
            aria-label={`${name} 수정`}
            onClick={startEdit}
          >
            {item.experience ? '수정' : '경험 연결'}
          </button>
          <ConfirmDelete target={name} onConfirm={onDelete} />
        </div>
      </div>
      <p className="body-2 requirement-text">
        <span className="visually-hidden">{name}: </span>
        {item.text}
      </p>
      <div className={`experience-box ${item.experience ? '' : 'is-empty'}`}>
        <p className="caption-3 experience-label">이력서에 연결할 내 경험</p>
        {item.experience ? (
          <p className="body-6 note-text">{item.experience}</p>
        ) : (
          <p className="caption-2 text-muted">아직 연결한 경험이 없습니다. ‘경험 연결’을 눌러 적어 보세요.</p>
        )}
      </div>
    </li>
  )
}

function AddRequirementForm({
  postingId,
  onAdd,
}: {
  postingId: string
  onAdd: (patch: Omit<Requirement, 'id'>) => void
}) {
  const [kind, setKind] = useState<RequirementKind>('qualification')
  const [text, setText] = useState('')
  const [experience, setExperience] = useState('')
  const [error, setError] = useState('')
  const textRef = useRef<HTMLTextAreaElement>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim()) {
      setError('추가할 요건 내용을 입력해 주세요.')
      textRef.current?.focus()
      return
    }
    onAdd({ kind, text: text.trim(), experience: experience.trim() })
    setText('')
    setExperience('')
    setError('')
    textRef.current?.focus()
  }

  return (
    <form className="add-form stack-form" noValidate onSubmit={submit} aria-label="요건 추가">
      <SelectField id={`new-req-kind-${postingId}`} label="구분" value={kind} options={KIND_OPTIONS} onChange={setKind} />
      <TextArea
        id={`new-req-text-${postingId}`}
        label="요건 내용"
        rows={2}
        value={text}
        placeholder="예: 데이터를 바탕으로 문제를 개선한 경험"
        textareaRef={textRef}
        error={error}
        onChange={(value) => {
          setText(value)
          setError('')
        }}
      />
      <TextArea
        id={`new-req-exp-${postingId}`}
        label="이력서에 연결할 내 경험"
        optionalMark
        rows={2}
        value={experience}
        placeholder="예: 출석 앱 응답 시간을 로그로 분석해 1.8초에서 0.4초로 줄임"
        onChange={setExperience}
      />
      <div className="inline-actions">
        <button type="submit" className="btn btn-secondary button-sm">
          <PlusIcon width={16} height={16} />
          요건 추가
        </button>
      </div>
    </form>
  )
}
