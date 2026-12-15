import { useRef, useState, type FormEvent } from 'react'
import { TextField } from '../components/Field'
import { ArrowLeftIcon } from '../components/Icons'
import { STATUS_HINT, STATUS_LABEL, STATUS_ORDER } from '../labels'
import type { ApplicationStatus, Posting } from '../types'
import { checkUrlInput, isValidDateString } from '../utils'

export interface PostingFormValues {
  company: string
  role: string
  url: string
  deadline: string
  status: ApplicationStatus
}

interface PostingFormProps {
  mode: 'new' | 'edit'
  posting?: Posting
  cancelHref: string
  onSubmit: (values: PostingFormValues) => void
}

type Errors = Partial<Record<'company' | 'role' | 'url' | 'deadline', string>>

export function PostingForm({ mode, posting, cancelHref, onSubmit }: PostingFormProps) {
  const [company, setCompany] = useState(posting?.company ?? '')
  const [role, setRole] = useState(posting?.role ?? '')
  const [url, setUrl] = useState(posting?.url ?? '')
  const [deadline, setDeadline] = useState(posting?.deadline ?? '')
  const [status, setStatus] = useState<ApplicationStatus>(posting?.status ?? 'planned')
  const [errors, setErrors] = useState<Errors>({})

  const companyRef = useRef<HTMLInputElement>(null)
  const roleRef = useRef<HTMLInputElement>(null)
  const urlRef = useRef<HTMLInputElement>(null)
  const deadlineRef = useRef<HTMLInputElement>(null)

  const clearError = (key: keyof Errors) => {
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: Errors = {}
    if (!company.trim()) next.company = '회사명을 입력해 주세요.'
    if (!role.trim()) next.role = '직무를 입력해 주세요. 예: 백엔드 개발자'
    const urlCheck = checkUrlInput(url)
    if (!urlCheck.ok) next.url = urlCheck.message
    if (deadlineRef.current?.validity.badInput || (deadline && !isValidDateString(deadline))) {
      next.deadline = '날짜를 끝까지 입력하거나 지운 뒤 다시 저장해 주세요.'
    }
    setErrors(next)

    const order: [keyof Errors, HTMLInputElement | null][] = [
      ['company', companyRef.current],
      ['role', roleRef.current],
      ['url', urlRef.current],
      ['deadline', deadlineRef.current],
    ]
    const firstInvalid = order.find(([key]) => next[key])
    if (firstInvalid) {
      firstInvalid[1]?.focus()
      return
    }

    onSubmit({
      company: company.trim(),
      role: role.trim(),
      url: urlCheck.ok ? urlCheck.value : '',
      deadline,
      status,
    })
  }

  const errorCount = Object.values(errors).filter(Boolean).length
  const title = mode === 'new' ? '공고 등록' : '기본 정보 수정'

  return (
    <div className="page page-narrow">
      <a className="back-link body-5" href={cancelHref}>
        <ArrowLeftIcon width={18} height={18} />
        {mode === 'new' ? '전체 현황으로' : '공고 상세로'}
      </a>

      <header className="page-heading">
        <h1 id="page-title" className="heading-4" tabIndex={-1}>
          {title}
        </h1>
        <p className="body-6 text-muted">
          {mode === 'new'
            ? '회사명과 직무만 있으면 등록할 수 있습니다. 공고 요건과 면접 질문은 등록 후 상세 화면에서 정리합니다.'
            : `${posting?.company ?? ''} 공고의 기본 정보를 고칩니다.`}
        </p>
        {posting?.isSample && (
          <p className="caption-2 sample-inline">이 공고는 시연용 예시입니다. 수정해도 ‘예시’ 표시는 유지됩니다.</p>
        )}
      </header>

      <form className="card form-card" noValidate onSubmit={handleSubmit} aria-describedby={errorCount ? 'form-error-summary' : undefined}>
        {errorCount > 0 && (
          <p id="form-error-summary" className="form-error-summary body-5">
            입력 내용을 확인해 주세요. 고칠 항목이 {errorCount}개 있습니다.
          </p>
        )}

        <div className="form-grid">
          <TextField
            id="posting-company"
            label="회사명"
            required
            value={company}
            maxLength={100}
            autoComplete="organization"
            inputRef={companyRef}
            error={errors.company}
            onChange={(value) => {
              setCompany(value)
              clearError('company')
            }}
          />
          <TextField
            id="posting-role"
            label="직무"
            required
            value={role}
            maxLength={100}
            placeholder="예: 백엔드 개발자"
            inputRef={roleRef}
            error={errors.role}
            onChange={(value) => {
              setRole(value)
              clearError('role')
            }}
          />
          <TextField
            id="posting-url"
            label="공고 URL"
            optionalMark
            type="url"
            inputMode="url"
            value={url}
            maxLength={2000}
            placeholder="https://"
            hint="http:// 또는 https:// 주소만 저장합니다. 주소만 적으면 https://를 붙여 저장합니다."
            inputRef={urlRef}
            error={errors.url}
            onChange={(value) => {
              setUrl(value)
              clearError('url')
            }}
          />
          <TextField
            id="posting-deadline"
            label="마감일"
            optionalMark
            type="date"
            value={deadline}
            hint="상시 채용이면 비워 두세요."
            inputRef={deadlineRef}
            error={errors.deadline}
            onChange={(value) => {
              setDeadline(value)
              clearError('deadline')
            }}
          />
        </div>

        {mode === 'new' && (
          <fieldset className="fieldset" aria-describedby="status-hint">
            <legend className="field-label title-4">지원 상태</legend>
            <p className="field-hint caption-2" id="status-hint">
              전형 결과와는 따로 관리합니다. 등록 후 언제든 바꿀 수 있습니다.
            </p>
            <div className="segmented">
              {STATUS_ORDER.map((value) => (
                <label key={value} className="segment">
                  <input
                    type="radio"
                    name="new-status"
                    value={value}
                    checked={status === value}
                    onChange={() => setStatus(value)}
                  />
                  <span className="segment-face">
                    <span className="body-5">{STATUS_LABEL[value]}</span>
                    <span className="caption-5 text-muted">{STATUS_HINT[value]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div className="form-actions">
          <a className="btn btn-ghost button-md" href={cancelHref}>
            취소
          </a>
          <button type="submit" className="btn btn-primary button-md">
            {mode === 'new' ? '공고 등록하기' : '변경 내용 저장'}
          </button>
        </div>
      </form>
    </div>
  )
}
