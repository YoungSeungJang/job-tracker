import { z } from 'zod'
import type { ApplicationStatus, RequirementKind, ResultFilter, SortKey, StageResult } from '@/types'
import { checkUrlInput, isValidDateString } from '@/utils'

export const STATUS_VALUES = ['planned', 'applied', 'closed'] as const satisfies readonly ApplicationStatus[]
export const RESULT_VALUES = ['pending', 'passed', 'failed'] as const satisfies readonly StageResult[]
export const KIND_VALUES = ['qualification', 'preferred', 'competency', 'duty'] as const satisfies readonly RequirementKind[]
const RESULT_FILTER_VALUES = ['all', ...RESULT_VALUES, 'none'] as const satisfies readonly ResultFilter[]
const SORT_VALUES = ['deadline', 'updated', 'company', 'manual'] as const satisfies readonly SortKey[]

/* ───────── 입력 폼 ───────── */

const dateInput = z.string().transform((value) => (isValidDateString(value) ? value : ''))

export const postingFormSchema = z.object({
  company: z.string().trim().min(1, { error: '회사명을 입력해 주세요.' }).max(100),
  role: z.string().trim().min(1, { error: '직무를 입력해 주세요.' }).max(100),
  url: z.string().transform((value, ctx) => {
    const check = checkUrlInput(value)
    if (check.ok) return check.value
    ctx.issues.push({ code: 'custom', message: check.message, input: value })
    return z.NEVER
  }),
  deadline: z
    .string()
    .refine((value) => value === '' || isValidDateString(value), {
      error: '날짜를 끝까지 입력하거나 지운 뒤 다시 저장해 주세요.',
    }),
  status: z.enum(STATUS_VALUES),
})

export type PostingFormInput = z.input<typeof postingFormSchema>
export type PostingFormValues = z.output<typeof postingFormSchema>

/** 전형, 면접 회차처럼 이름과 날짜만 받는 폼 */
export const nameDateSchema = (emptyMessage: string) =>
  z.object({
    name: z.string().trim().min(1, { error: emptyMessage }).max(100),
    date: dateInput,
  })

export type NameDateInput = z.input<ReturnType<typeof nameDateSchema>>
export type NameDateValues = z.output<ReturnType<typeof nameDateSchema>>

export const questionSchema = (emptyMessage: string) =>
  z.object({
    question: z.string().trim().min(1, { error: emptyMessage }).max(5000),
    note: z.string().trim().max(5000),
  })

export type QuestionInput = z.input<ReturnType<typeof questionSchema>>
export type QuestionValues = z.output<ReturnType<typeof questionSchema>>

export const requirementSchema = (emptyMessage: string) =>
  z.object({
    kind: z.enum(KIND_VALUES),
    text: z.string().trim().min(1, { error: emptyMessage }).max(5000),
    experience: z.string().trim().max(5000),
  })

export type RequirementInput = z.input<ReturnType<typeof requirementSchema>>
export type RequirementValues = z.output<ReturnType<typeof requirementSchema>>

/* ───────── 전체 현황 검색 조건 (URL 검색 파라미터) ───────── */

/* 공고 상세의 탭. 기본 탭(진행 현황)은 주소에 남기지 않아 기존 상세 주소(/postings/:id)가 그대로 열린다.
   알 수 없는 값은 기본 탭으로 되돌린다. */
export const DETAIL_TABS = ['progress', 'documents', 'interview'] as const
export type DetailTab = (typeof DETAIL_TABS)[number]
export const DEFAULT_DETAIL_SEARCH: { tab: DetailTab } = { tab: 'progress' }

export const detailSearchSchema = z.object({
  tab: z.enum(DETAIL_TABS).catch('progress').default('progress'),
})

export const dashboardSearchSchema = z.object({
  query: z.string().max(100).catch('').default(''),
  status: z.enum(['all', ...STATUS_VALUES]).catch('all').default('all'),
  result: z.enum(RESULT_FILTER_VALUES).catch('all').default('all'),
  sort: z.enum(SORT_VALUES).catch('deadline').default('deadline'),
})
