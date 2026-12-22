import { z } from 'zod'
import type {
  ApplicationStatus,
  InterviewRound,
  Posting,
  QuestionNote,
  Requirement,
  RequirementKind,
  ResultFilter,
  SortKey,
  Stage,
  StageResult,
} from '@/types'
import { checkUrlInput, createId, isValidDateString, nowIso, toSafeHttpUrl } from '@/utils'

export const STATUS_VALUES = ['planned', 'applied', 'closed'] as const satisfies readonly ApplicationStatus[]
export const RESULT_VALUES = ['pending', 'passed', 'failed'] as const satisfies readonly StageResult[]
export const KIND_VALUES = ['qualification', 'preferred', 'competency', 'duty'] as const satisfies readonly RequirementKind[]
const RESULT_FILTER_VALUES = ['all', ...RESULT_VALUES, 'none'] as const satisfies readonly ResultFilter[]
const SORT_VALUES = ['deadline', 'updated', 'company', 'manual'] as const satisfies readonly SortKey[]

/* ───────── 저장소에서 읽은 값: 신뢰하지 않고 고칠 수 있는 값은 고친다 ─────────
   잘못된 필드는 기본값으로 바꾸고, 필수 값이 없는 항목은 목록에서 뺀다. */

const text = (max = 5000) =>
  z
    .string()
    .catch('')
    .transform((value) => value.slice(0, max))

const requiredText = (max = 5000) =>
  z
    .string()
    .transform((value) => value.slice(0, max).trim())
    .pipe(z.string().min(1))

const storedId = z
  .string()
  .catch('')
  .transform((value) => value.slice(0, 64) || createId())

const storedDate = z
  .string()
  .catch('')
  .transform((value) => (isValidDateString(value.slice(0, 10)) ? value.slice(0, 10) : ''))

/** 배열 안의 항목을 하나씩 검사해 통과한 항목만 남긴다. 배열이 아니면 빈 배열. */
function lenientArray<T>(item: z.ZodType<T>) {
  return z
    .array(z.unknown())
    .catch([])
    .transform((items) =>
      items.flatMap((value) => {
        const result = item.safeParse(value)
        return result.success ? [result.data] : []
      }),
    )
}

const storedStage: z.ZodType<Stage> = z.object({
  id: storedId,
  name: requiredText(100),
  date: storedDate,
  result: z.enum(RESULT_VALUES).catch('pending'),
})

const storedRequirement: z.ZodType<Requirement> = z.object({
  id: storedId,
  kind: z.enum(KIND_VALUES).catch('qualification'),
  text: requiredText(),
  experience: text(),
})

const storedQuestion: z.ZodType<QuestionNote> = z.object({
  id: storedId,
  question: requiredText(),
  note: text(),
})

const storedRound: z.ZodType<InterviewRound> = z.object({
  id: storedId,
  name: requiredText(100),
  date: storedDate,
  questions: lenientArray(storedQuestion),
})

const storedPosting: z.ZodType<Posting> = z
  .object({
    id: storedId,
    company: requiredText(100),
    role: requiredText(100),
    url: text(2000).transform((value) => toSafeHttpUrl(value) ?? ''),
    deadline: storedDate,
    status: z.enum(STATUS_VALUES).catch('planned'),
    stages: lenientArray(storedStage),
    requirements: lenientArray(storedRequirement),
    expectedQuestions: lenientArray(storedQuestion),
    interviews: lenientArray(storedRound),
    isSample: z.boolean().catch(false),
    createdAt: text(40),
    updatedAt: text(40),
  })
  .transform((posting) => {
    const createdAt = posting.createdAt || nowIso()
    return { ...posting, createdAt, updatedAt: posting.updatedAt || createdAt }
  })

/** 저장 파일 전체. postings 배열이 없으면 손상된 것으로 본다. */
export const storedFileSchema = z.object({
  postings: z.array(z.unknown()).pipe(lenientArray(storedPosting)),
})

/* ───────── 입력 폼 ───────── */

const dateInput = z.string().transform((value) => (isValidDateString(value) ? value : ''))

export const postingFormSchema = z.object({
  company: z.string().trim().min(1, { error: '회사명을 입력해 주세요.' }).max(100),
  role: z.string().trim().min(1, { error: '직무를 입력해 주세요. 예: 백엔드 개발자' }).max(100),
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
