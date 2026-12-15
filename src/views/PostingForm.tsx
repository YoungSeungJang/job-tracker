import { zodResolver } from '@hookform/resolvers/zod'
import { Link, type LinkProps } from '@tanstack/react-router'
import { useRef, type FormEvent } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { BackLink } from '@/components/back-link'
import { FormField } from '@/components/form-field'
import { StatusRadioGroup } from '@/components/status-radio-group'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn, SURFACE } from '@/lib/utils'
import { postingFormSchema, type PostingFormInput, type PostingFormValues } from '@/data/schemas'
import type { Posting } from '@/types'

interface PostingFormProps {
  mode: 'new' | 'edit'
  posting?: Posting
  /** 취소와 뒤로 가기 링크의 목적지 */
  cancelLink: LinkProps
  onSubmit: (values: PostingFormValues) => void
}

const DEADLINE_INCOMPLETE = '날짜를 끝까지 입력하거나 지운 뒤 다시 저장해 주세요.'

export function PostingForm({ mode, posting, cancelLink, onSubmit }: PostingFormProps) {
  const deadlineRef = useRef<HTMLInputElement | null>(null)
  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<PostingFormInput, unknown, PostingFormValues>({
    resolver: zodResolver(postingFormSchema),
    defaultValues: {
      company: posting?.company ?? '',
      role: posting?.role ?? '',
      url: posting?.url ?? '',
      deadline: posting?.deadline ?? '',
      status: posting?.status ?? 'planned',
    },
  })

  const deadlineField = register('deadline')
  const errorCount = Object.keys(errors).length
  const title = mode === 'new' ? '공고 등록' : '기본 정보 수정'

  const submit = (event: FormEvent<HTMLFormElement>) => {
    // 날짜 칸을 일부만 채우면 브라우저가 빈 값으로 넘기므로 입력 칸의 상태를 따로 확인한다.
    const deadlineIncomplete = deadlineRef.current?.validity.badInput ?? false
    void handleSubmit((values) => {
      if (deadlineIncomplete) {
        setError('deadline', { message: DEADLINE_INCOMPLETE })
        setFocus('deadline')
        return
      }
      onSubmit(values)
    })(event)
  }

  return (
    <div className="page page-narrow">
      <BackLink {...cancelLink}>{mode === 'new' ? '전체 현황으로' : '공고 상세로'}</BackLink>

      <header className="grid max-w-[680px] gap-2">
        <h1 id="page-title" className="heading-4" tabIndex={-1}>
          {title}
        </h1>
        <p className="body-6 text-muted-foreground">
          {mode === 'new'
            ? '회사명과 직무만 있으면 등록할 수 있습니다. 공고 요건과 면접 질문은 등록 후 상세 화면에서 정리합니다.'
            : `${posting?.company ?? ''} 공고의 기본 정보를 고칩니다.`}
        </p>
        {posting?.isSample && (
          <p className="caption-2 text-sample-fg">이 공고는 시연용 예시입니다. 수정해도 ‘예시’ 표시는 유지됩니다.</p>
        )}
      </header>

      <form
        noValidate
        onSubmit={submit}
        aria-describedby={errorCount ? 'form-error-summary' : undefined}
        className={cn(SURFACE, 'grid gap-6')}
      >
          {errorCount > 0 && (
            <p id="form-error-summary" className="body-5 rounded-lg bg-danger-soft px-4 py-3 text-failed-fg">
              입력 내용을 확인해 주세요. 고칠 항목이 {errorCount}개 있습니다.
            </p>
          )}

          <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2">
            <FormField id="posting-company" label="회사명" required error={errors.company?.message}>
              {(control) => <Input {...control} maxLength={100} autoComplete="organization" required {...register('company')} />}
            </FormField>
            <FormField id="posting-role" label="직무" required error={errors.role?.message}>
              {(control) => (
                <Input {...control} maxLength={100} placeholder="예: 백엔드 개발자" required {...register('role')} />
              )}
            </FormField>
            <FormField
              id="posting-url"
              label="공고 URL"
              optional
              hint="http:// 또는 https:// 주소만 저장합니다. 주소만 적으면 https://를 붙여 저장합니다."
              error={errors.url?.message}
            >
              {(control) => (
                <Input {...control} type="url" inputMode="url" maxLength={2000} placeholder="https://" {...register('url')} />
              )}
            </FormField>
            <FormField id="posting-deadline" label="마감일" optional hint="상시 채용이면 비워 두세요." error={errors.deadline?.message}>
              {(control) => (
                <Input
                  {...control}
                  type="date"
                  {...deadlineField}
                  ref={(element) => {
                    deadlineField.ref(element)
                    deadlineRef.current = element
                  }}
                />
              )}
            </FormField>
          </div>

          {mode === 'new' && (
            <fieldset className="grid min-w-0 gap-2" aria-describedby="status-hint">
              <legend id="status-legend" className="title-4 mb-2">
                지원 상태
              </legend>
              <p className="caption-2 text-muted-foreground" id="status-hint">
                전형 결과와는 따로 관리합니다. 등록 후 언제든 바꿀 수 있습니다.
              </p>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <StatusRadioGroup
                    idPrefix="new-status"
                    value={field.value}
                    onChange={field.onChange}
                    labelledBy="status-legend"
                  />
                )}
              />
            </fieldset>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" asChild>
              <Link {...cancelLink}>취소</Link>
            </Button>
            <Button type="submit">{mode === 'new' ? '공고 등록하기' : '변경 내용 저장'}</Button>
          </div>
      </form>
    </div>
  )
}
