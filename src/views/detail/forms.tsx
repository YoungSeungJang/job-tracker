import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo, type KeyboardEvent } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { FormField } from '@/components/form-field'
import { SelectInput } from '@/components/select-field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  nameDateSchema,
  questionSchema,
  requirementSchema,
  type NameDateInput,
  type NameDateValues,
  type QuestionInput,
  type QuestionValues,
  type RequirementInput,
  type RequirementValues,
} from '@/data/schemas'
import { KIND_LABEL, KIND_ORDER } from '@/labels'
import { cn } from '@/lib/utils'

/*
 * 상세 화면의 추가 폼과 인라인 수정 폼. 둘 다 ‘+ 추가’나 메뉴의 ‘수정’을 눌렀을 때만 열린다.
 * - 열리면 첫 칸에 포커스를 주고, Esc나 취소로 닫으면 폼을 연 버튼으로 포커스가 돌아간다(useInlineEdit).
 * - 추가 폼: 저장하면 비우고 첫 칸으로 포커스를 돌려 연속으로 입력할 수 있다. 닫을 때는 취소를 누른다.
 * - 수정 폼: 저장하면 닫힌다.
 */

type FormMode = { kind: 'add'; submitLabel: string; onCancel: () => void } | { kind: 'edit'; onCancel: () => void }

/** 열린 폼이 쓰는 한 겹의 옅은 면. 목록 행과 구분되도록 추가·수정 폼이 같은 모양을 쓴다. */
const FORM_SURFACE = 'grid gap-4 rounded-xl bg-muted p-4'

function closeOnEscape(mode: FormMode) {
  return (event: KeyboardEvent) => {
    // 선택 상자 목록이 열려 있을 때의 Esc는 목록만 닫는다.
    if (event.key === 'Escape' && !event.defaultPrevented) mode.onCancel()
  }
}

function FormActions({ mode }: { mode: FormMode }) {
  return (
    <div className="col-span-full flex flex-wrap items-center gap-2">
      <Button type="submit" size="sm">
        {mode.kind === 'add' ? mode.submitLabel : '저장'}
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={mode.onCancel}>
        취소
      </Button>
    </div>
  )
}

/* ───────── 이름과 날짜: 전형, 면접 회차 ───────── */

interface NameDateFormProps {
  idPrefix: string
  ariaLabel: string
  nameLabel: string
  namePlaceholder?: string
  dateLabel: string
  emptyMessage: string
  suggestions?: readonly string[]
  defaultValues?: NameDateInput
  mode: FormMode
  onSubmit: (values: NameDateValues) => void
}

export function NameDateForm({
  idPrefix,
  ariaLabel,
  nameLabel,
  namePlaceholder,
  dateLabel,
  emptyMessage,
  suggestions,
  defaultValues = { name: '', date: '' },
  mode,
  onSubmit,
}: NameDateFormProps) {
  const schema = useMemo(() => nameDateSchema(emptyMessage), [emptyMessage])
  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<NameDateInput, unknown, NameDateValues>({ resolver: zodResolver(schema), defaultValues })

  useEffect(() => {
    setFocus('name')
  }, [setFocus])

  const listId = suggestions ? `${idPrefix}-suggestions` : undefined
  const isAdd = mode.kind === 'add'

  return (
    <form
      noValidate
      aria-label={ariaLabel}
      onKeyDown={closeOnEscape(mode)}
      onSubmit={handleSubmit((values) => {
        onSubmit(values)
        if (isAdd) {
          reset()
          setFocus('name')
        }
      })}
      className={cn(FORM_SURFACE, 'sm:grid-cols-[minmax(0,1fr)_200px] sm:items-start')}
    >
      <FormField id={`${idPrefix}-name`} label={nameLabel} error={errors.name?.message}>
        {(control) => (
          <Input
            {...control}
            list={listId}
            maxLength={100}
            autoComplete="off"
            placeholder={namePlaceholder}
            {...register('name')}
          />
        )}
      </FormField>
      {listId && (
        <datalist id={listId}>
          {suggestions?.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
      )}
      <FormField id={`${idPrefix}-date`} label={dateLabel} optional>
        {(control) => <Input {...control} type="date" {...register('date')} />}
      </FormField>
      <FormActions mode={mode} />
    </form>
  )
}

/* ───────── 질문과 메모: 예상 질문, 실제 받은 질문 ───────── */

export interface QuestionFormCopy {
  questionLabel: string
  questionPlaceholder: string
  noteLabel: string
  notePlaceholder: string
}

interface QuestionFormProps {
  idPrefix: string
  ariaLabel: string
  copy: QuestionFormCopy
  emptyMessage: string
  defaultValues?: QuestionInput
  mode: FormMode
  onSubmit: (values: QuestionValues) => void
}

export function QuestionForm({
  idPrefix,
  ariaLabel,
  copy,
  emptyMessage,
  defaultValues = { question: '', note: '' },
  mode,
  onSubmit,
}: QuestionFormProps) {
  const schema = useMemo(() => questionSchema(emptyMessage), [emptyMessage])
  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<QuestionInput, unknown, QuestionValues>({ resolver: zodResolver(schema), defaultValues })

  useEffect(() => {
    setFocus('question')
  }, [setFocus])

  const isAdd = mode.kind === 'add'

  return (
    <form
      noValidate
      aria-label={ariaLabel}
      onKeyDown={closeOnEscape(mode)}
      onSubmit={handleSubmit((values) => {
        onSubmit(values)
        if (isAdd) {
          reset()
          setFocus('question')
        }
      })}
      className={FORM_SURFACE}
    >
      <FormField id={`${idPrefix}-question`} label={copy.questionLabel} error={errors.question?.message}>
        {(control) => (
          <Textarea
            {...control}
            rows={2}
            maxLength={5000}
            placeholder={isAdd ? copy.questionPlaceholder : undefined}
            {...register('question')}
          />
        )}
      </FormField>
      <FormField id={`${idPrefix}-note`} label={copy.noteLabel} optional>
        {(control) => (
          <Textarea {...control} rows={isAdd ? 2 : 3} maxLength={5000} placeholder={copy.notePlaceholder} {...register('note')} />
        )}
      </FormField>
      <FormActions mode={mode} />
    </form>
  )
}

/* ───────── 공고 요건과 내 경험 ───────── */

const KIND_OPTIONS = KIND_ORDER.map((kind) => ({ value: kind, label: KIND_LABEL[kind] }))

interface RequirementFormProps {
  idPrefix: string
  ariaLabel: string
  emptyMessage: string
  defaultValues?: RequirementInput
  mode: FormMode
  onSubmit: (values: RequirementValues) => void
}

export function RequirementForm({
  idPrefix,
  ariaLabel,
  emptyMessage,
  defaultValues = { kind: 'qualification', text: '', experience: '' },
  mode,
  onSubmit,
}: RequirementFormProps) {
  const schema = useMemo(() => requirementSchema(emptyMessage), [emptyMessage])
  const {
    register,
    control,
    handleSubmit,
    reset,
    setFocus,
    getValues,
    formState: { errors },
  } = useForm<RequirementInput, unknown, RequirementValues>({ resolver: zodResolver(schema), defaultValues })

  useEffect(() => {
    setFocus('text')
  }, [setFocus])

  const isAdd = mode.kind === 'add'

  const kindField = (
    <FormField id={`${idPrefix}-kind`} label="구분">
      {(fieldControl) => (
        <Controller
          control={control}
          name="kind"
          render={({ field }) => (
            <SelectInput id={fieldControl.id} value={field.value} options={KIND_OPTIONS} onChange={field.onChange} />
          )}
        />
      )}
    </FormField>
  )

  return (
    <form
      noValidate
      aria-label={ariaLabel}
      onKeyDown={closeOnEscape(mode)}
      onSubmit={handleSubmit((values) => {
        onSubmit(values)
        if (isAdd) {
          // 같은 구분의 요건을 이어서 적는 경우가 많아 구분은 유지한다.
          reset({ kind: getValues('kind'), text: '', experience: '' })
          setFocus('text')
        }
      })}
      className={FORM_SURFACE}
    >
      {isAdd && kindField}
      <FormField id={`${idPrefix}-text`} label="요건 내용" error={errors.text?.message}>
        {(fieldControl) => (
          <Textarea
            {...fieldControl}
            rows={2}
            maxLength={5000}
            placeholder={isAdd ? '예: 데이터를 바탕으로 문제를 개선한 경험' : undefined}
            {...register('text')}
          />
        )}
      </FormField>
      {!isAdd && kindField}
      <FormField id={`${idPrefix}-experience`} label="이력서에 연결할 내 경험" optional>
        {(fieldControl) => (
          <Textarea
            {...fieldControl}
            rows={isAdd ? 2 : 3}
            maxLength={5000}
            placeholder={
              isAdd
                ? '예: 출석 앱 응답 시간을 로그로 분석해 1.8초에서 0.4초로 줄임'
                : '이 요건을 보여 줄 프로젝트, 성과, 수치를 적어 두세요.'
            }
            {...register('experience')}
          />
        )}
      </FormField>
      <FormActions mode={mode} />
    </form>
  )
}
