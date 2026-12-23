import type { PipeTransform } from '@nestjs/common'
import type { ZodType } from 'zod'
import { apiError } from './errors.js'

/** 요청 본문을 Zod 스키마로 검사하고, 통과한 값(정리된 값)만 넘긴다. */
export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value)
    if (result.success) return result.data
    throw apiError(400, 'invalid_input', '입력 내용을 확인해 주세요.', {
      issues: result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    })
  }
}
