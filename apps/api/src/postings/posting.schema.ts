import { z } from 'zod'
import { APPLICATION_STATUSES, REQUIREMENT_KINDS, STAGE_RESULTS } from '../database/entities/posting.entities.js'

/*
 * 공고 문서의 입력 계약. 화면의 Posting 형식과 같다(apps/web/src/types.ts).
 * - 빈 날짜는 빈 문자열, 날짜는 YYYY-MM-DD
 * - 하위 기록의 id는 화면이 만든 식별자. 소유권은 부모 공고로만 판단하므로 id 자체는 신뢰 근거가 아니다.
 * - 사용자 id, 생성·수정 시각, 버전은 서버가 정한다.
 */

const id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/, '식별자 형식이 올바르지 않습니다.')
const requiredText = (max: number) => z.string().trim().min(1).max(max)
const optionalText = (max: number) => z.string().max(max).default('')
const dateText = z.union([z.literal(''), z.iso.date()]).default('')

const httpUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => {
    if (value === '') return true
    try {
      const url = new URL(value)
      return url.protocol === 'http:' || url.protocol === 'https:'
    } catch {
      return false
    }
  }, 'http:// 또는 https:// 주소만 저장할 수 있습니다.')
  .default('')

/** 같은 목록 안에서 id가 겹치지 않아야 한다 */
function uniqueIds<T extends { id: string }>(item: z.ZodType<T>, max: number) {
  return z
    .array(item)
    .max(max)
    .default([])
    .refine((items) => new Set(items.map((entry) => entry.id)).size === items.length, '같은 식별자가 두 번 들어 있습니다.')
}

const stage = z.object({ id, name: requiredText(100), date: dateText, result: z.enum(STAGE_RESULTS) })
const requirement = z.object({ id, kind: z.enum(REQUIREMENT_KINDS), text: requiredText(5000), experience: optionalText(5000) })
const question = z.object({ id, question: requiredText(5000), note: optionalText(5000) })
const round = z.object({ id, name: requiredText(100), date: dateText, questions: uniqueIds(question, 200) })

const postingContent = z.object({
  company: requiredText(100),
  role: requiredText(100),
  url: httpUrl,
  deadline: dateText,
  status: z.enum(APPLICATION_STATUSES),
  stages: uniqueIds(stage, 50),
  requirements: uniqueIds(requirement, 200),
  expectedQuestions: uniqueIds(question, 200),
  interviews: uniqueIds(round, 50).refine((rounds) => {
    const ids = rounds.flatMap((item) => item.questions.map((entry) => entry.id))
    return new Set(ids).size === ids.length
  }, '면접 질문의 식별자가 겹칩니다.'),
})

export const createPostingSchema = postingContent.extend({
  /** 화면이 만든 공고 id. 없으면 서버가 만든다. */
  id: id.optional(),
  /** 시연용 예시 여부. 표시용이며 소유권과 무관하다. */
  isSample: z.boolean().default(false),
  /** 목록의 맨 앞(기본) 또는 맨 뒤에 넣는다. 예시 공고는 맨 뒤에 둔다. */
  placement: z.enum(['start', 'end']).default('start'),
})

export const updatePostingSchema = postingContent.extend({
  /** 화면이 읽은 기록의 버전. 서버 버전과 다르면 저장하지 않는다. */
  version: z.number().int().positive(),
})

export const reorderSchema = z.object({ ids: z.array(id).max(2000) })

export type PostingContent = z.output<typeof postingContent>
export type CreatePostingInput = z.output<typeof createPostingSchema>
export type UpdatePostingInput = z.output<typeof updatePostingSchema>
export type ReorderInput = z.output<typeof reorderSchema>

/** 응답 형식. 화면의 Posting에 version이 더해진다. */
export interface PostingDto extends PostingContent {
  id: string
  isSample: boolean
  version: number
  createdAt: string
  updatedAt: string
}
