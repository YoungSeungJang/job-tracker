import { Controller } from 'react-hook-form'
import { FormField } from '@/components/form-field'
import { StatusRadioGroup } from '@/components/status-radio-group'
import { Input } from '@/components/ui/input'
import { errorSummaryId, type PostingFormController } from '@/hooks/use-posting-form'
import { cn } from '@/lib/utils'

/*
 * 공고 기본 정보 폼의 공용 입력 칸. 지원 현황의 등록 드로어, /postings/new 직접 접근, 기본 정보 수정이 같은 칸을 쓴다.
 * 검증과 제출 처리는 usePostingForm(hooks/use-posting-form.ts)에 있고,
 * 감싸는 화면(페이지 또는 드로어)은 <form>, 제목, 취소·저장 버튼만 정한다.
 */

interface PostingFormFieldsProps {
  controller: PostingFormController
  /** 입력 칸 id 앞부분. 예: posting → posting-company */
  idPrefix: string
  /** 넓은 페이지에서는 두 칸씩, 드로어에서는 한 줄에 한 칸 */
  columns: 1 | 2
  /** 지원 상태 선택: 페이지는 설명이 붙은 상자, 드로어는 3칸 컴팩트. 수정 화면처럼 보이지 않으면 false */
  status: 'cards' | 'compact' | false
}

export function PostingFormFields({ controller, idPrefix, columns, status }: PostingFormFieldsProps) {
  const { form, deadlineRef, errorCount } = controller
  const {
    register,
    control,
    formState: { errors },
  } = form
  const deadlineField = register('deadline')
  const deadlineEmpty = form.watch('deadline') === ''
  const legendId = `${idPrefix}-status-legend`
  const statusHintId = `${idPrefix}-status-hint`

  return (
    <>
      {errorCount > 0 && (
        <p id={errorSummaryId(idPrefix)} className="body-5 rounded-lg bg-danger-soft px-4 py-3 text-error">
          입력 내용을 확인해 주세요. 고칠 항목이 {errorCount}개 있습니다.
        </p>
      )}

      <div className={cn('grid gap-x-4 gap-y-6', columns === 2 && 'sm:grid-cols-2')}>
        {/* 필수·선택 표시는 한쪽만 둔다: 선택 칸에만 옅은 ‘선택’을 붙이고, 필수 칸은 required 속성으로 보조 기술에 알린다. */}
        <FormField id={`${idPrefix}-company`} label="회사명" error={errors.company?.message}>
          {(field) => (
            <Input {...field} maxLength={100} autoComplete="organization" placeholder="예: 가온핀테크" required {...register('company')} />
          )}
        </FormField>
        <FormField id={`${idPrefix}-role`} label="직무" error={errors.role?.message}>
          {(field) => <Input {...field} maxLength={100} placeholder="예: 백엔드 개발자" required {...register('role')} />}
        </FormField>
        {/* 주소 형식 안내는 미리 늘어놓지 않고, 잘못 입력했을 때 오류 문구로만 알려 준다(checkUrlInput). */}
        <FormField id={`${idPrefix}-url`} label="공고 URL" optional error={errors.url?.message}>
          {(field) => (
            <Input
              {...field}
              type="url"
              inputMode="url"
              maxLength={2000}
              placeholder="채용 공고 주소를 붙여넣으세요"
              {...register('url')}
            />
          )}
        </FormField>
        <FormField id={`${idPrefix}-deadline`} label="마감일" optional hint="상시 채용이면 비워 두세요." error={errors.deadline?.message}>
          {(field) => (
            <Input
              {...field}
              type="date"
              // 비어 있으면 연/월/일 자리 표시를 옅게 두어 입력한 값처럼 보이지 않게 한다. 입력하는 동안과 값이 있으면 진하게.
              className={deadlineEmpty ? 'text-muted-foreground focus:text-foreground' : 'text-foreground'}
              {...deadlineField}
              ref={(element) => {
                deadlineField.ref(element)
                deadlineRef.current = element
              }}
            />
          )}
        </FormField>
      </div>

      {status && (
        <fieldset className="grid min-w-0 gap-2" aria-describedby={status === 'cards' ? statusHintId : undefined}>
          <legend id={legendId} className={cn('title-4', status === 'cards' && 'mb-2')}>
            지원 상태
          </legend>
          {status === 'cards' && (
            <p className="caption-2 text-muted-foreground" id={statusHintId}>
              전형 결과와는 따로 관리합니다. 등록 후 언제든 바꿀 수 있습니다.
            </p>
          )}
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <StatusRadioGroup
                idPrefix={`${idPrefix}-status`}
                variant={status}
                value={field.value}
                onChange={field.onChange}
                labelledBy={legendId}
              />
            )}
          />
        </fieldset>
      )}
    </>
  )
}
