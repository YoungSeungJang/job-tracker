import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, type FormEvent, type RefObject } from 'react'
import { useForm, type UseFormReturn } from 'react-hook-form'
import { postingFormSchema, type PostingFormInput, type PostingFormValues } from '@/data/schemas'
import type { Posting } from '@/types'

/*
 * 공고 기본 정보 폼의 공용 로직. 지원 현황의 등록 드로어, /postings/new 직접 접근, 기본 정보 수정이
 * 같은 검증(postingFormSchema)과 제출 처리를 쓴다. 입력 칸은 views/PostingFormFields.tsx에 있다.
 */

const DEADLINE_INCOMPLETE = '날짜를 끝까지 입력하거나 지운 뒤 다시 저장해 주세요.'

export type PostingFormApi = UseFormReturn<PostingFormInput, unknown, PostingFormValues>

export interface PostingFormController {
  form: PostingFormApi
  /** <form onSubmit>에 그대로 넘긴다 */
  submit: (event: FormEvent<HTMLFormElement>) => void
  deadlineRef: RefObject<HTMLInputElement | null>
  errorCount: number
}

export function usePostingForm({
  posting,
  onSubmit,
}: {
  posting?: Posting
  onSubmit: (values: PostingFormValues) => void
}): PostingFormController {
  const deadlineRef = useRef<HTMLInputElement | null>(null)
  const form = useForm<PostingFormInput, unknown, PostingFormValues>({
    resolver: zodResolver(postingFormSchema),
    defaultValues: {
      company: posting?.company ?? '',
      role: posting?.role ?? '',
      url: posting?.url ?? '',
      deadline: posting?.deadline ?? '',
      status: posting?.status ?? 'planned',
    },
  })
  const { handleSubmit, setError, setFocus } = form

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

  return { form, submit, deadlineRef, errorCount: Object.keys(form.formState.errors).length }
}

/** 폼의 aria-describedby에 연결할 오류 요약 id */
export function errorSummaryId(idPrefix: string): string {
  return `${idPrefix}-error-summary`
}
