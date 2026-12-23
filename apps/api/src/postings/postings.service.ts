import { Injectable } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { DataSource, In, type EntityManager } from 'typeorm'
import { apiError, notFound } from '../common/errors.js'
import { ExpectedQuestion, InterviewQuestion, InterviewRound, Posting, Requirement, Stage } from '../database/entities/index.js'
import type { CreatePostingInput, PostingContent, PostingDto, UpdatePostingInput } from './posting.schema.js'

const UNIQUE_VIOLATION = '23505'

const toDate = (value: string): string | null => (value === '' ? null : value)
const fromDate = (value: string | null): string => value ?? ''

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === UNIQUE_VIOLATION
}

/**
 * 공고와 하위 기록의 저장소. 모든 조회·변경은 세션의 사용자 id로 범위를 좁히고,
 * 다른 사용자의 공고는 없는 공고와 같은 404로 응답해 존재 여부를 드러내지 않는다.
 */
@Injectable()
export class PostingsService {
  constructor(private readonly dataSource: DataSource) {}

  list(userId: string): Promise<PostingDto[]> {
    return this.load(this.dataSource.manager, userId)
  }

  async get(userId: string, id: string): Promise<PostingDto> {
    const [posting] = await this.load(this.dataSource.manager, userId, id)
    if (!posting) throw notFound()
    return posting
  }

  async create(userId: string, input: CreatePostingInput): Promise<PostingDto> {
    const id = input.id ?? randomUUID()
    try {
      return await this.dataSource.transaction(async (manager) => {
        const edge = input.placement === 'end' ? 'MAX(sort_order) + 1' : 'MIN(sort_order) - 1'
        const [{ next }] = (await manager.query(`SELECT COALESCE(${edge}, 0)::int AS next FROM postings WHERE user_id = $1`, [
          userId,
        ])) as { next: number }[]
        await manager.insert(Posting, {
          id,
          userId,
          company: input.company,
          role: input.role,
          url: input.url,
          deadline: toDate(input.deadline),
          status: input.status,
          isSample: input.isSample,
          sortOrder: next,
          version: 1,
        })
        await this.insertChildren(manager, id, input)
        return (await this.load(manager, userId, id))[0]
      })
    } catch (error) {
      if (isUniqueViolation(error)) throw apiError(409, 'id_conflict', '이미 쓰이는 식별자입니다. 새로 고친 뒤 다시 시도해 주세요.')
      throw error
    }
  }

  /**
   * 공고 문서 하나를 저장한다. 읽은 버전과 서버 버전이 같을 때만 저장하고 버전을 1 올린다.
   * 버전 비교와 증가는 UPDATE 한 문장에서 하므로 두 요청이 같은 버전으로 동시에 들어와도 하나만 성공한다.
   */
  async update(userId: string, id: string, input: UpdatePostingInput): Promise<PostingDto> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const updated = (await manager.query(
          `UPDATE postings
              SET company = $4, role = $5, url = $6, deadline = $7, status = $8,
                  version = version + 1, updated_at = now()
            WHERE id = $1 AND user_id = $2 AND version = $3
        RETURNING id`,
          [id, userId, input.version, input.company, input.role, input.url, toDate(input.deadline), input.status],
        )) as [unknown[], number] | unknown[]
        const rows = Array.isArray(updated[0]) ? (updated[0] as unknown[]) : (updated as unknown[])
        if (rows.length === 0) {
          const [current] = await this.load(manager, userId, id)
          if (!current) throw notFound()
          throw apiError(409, 'version_conflict', '다른 곳에서 먼저 저장한 내용이 있어 저장하지 않았습니다.', { posting: current })
        }
        await this.deleteChildren(manager, id)
        await this.insertChildren(manager, id, input)
        return (await this.load(manager, userId, id))[0]
      })
    } catch (error) {
      if (isUniqueViolation(error)) throw apiError(409, 'id_conflict', '이미 쓰이는 식별자입니다. 새로 고친 뒤 다시 시도해 주세요.')
      throw error
    }
  }

  /** 공고와 연결 기록(전형·요건·질문·면접 회차와 질문)을 한 문장으로 함께 지운다. */
  async remove(userId: string, id: string): Promise<void> {
    const result = await this.dataSource.manager.delete(Posting, { id, userId })
    if (!result.affected) throw notFound()
  }

  /** 지원 현황의 직접 정렬 순서. 공고 내용이 아니므로 버전은 올리지 않는다. 내 공고가 아닌 id는 무시한다. */
  async reorder(userId: string, ids: readonly string[]): Promise<void> {
    if (ids.length === 0) return
    await this.dataSource.manager.query(
      `UPDATE postings AS p
          SET sort_order = o.ord::int
         FROM unnest($1::varchar[]) WITH ORDINALITY AS o(id, ord)
        WHERE p.id = o.id AND p.user_id = $2`,
      [ids, userId],
    )
  }

  private async deleteChildren(manager: EntityManager, postingId: string) {
    // 면접 질문은 회차의 ON DELETE CASCADE로 함께 지워진다.
    for (const entity of [Stage, Requirement, ExpectedQuestion, InterviewRound]) {
      await manager.delete(entity, { postingId })
    }
  }

  private async insertChildren(manager: EntityManager, postingId: string, input: PostingContent) {
    const insert = async <T extends object>(entity: new () => T, rows: T[]) => {
      if (rows.length > 0) await manager.insert(entity, rows as never)
    }
    await insert(
      Stage,
      input.stages.map((stage, position) =>
        Object.assign(new Stage(), { id: stage.id, postingId, position, name: stage.name, date: toDate(stage.date), result: stage.result }),
      ),
    )
    await insert(
      Requirement,
      input.requirements.map((item, position) =>
        Object.assign(new Requirement(), { id: item.id, postingId, position, kind: item.kind, text: item.text, experience: item.experience }),
      ),
    )
    await insert(
      ExpectedQuestion,
      input.expectedQuestions.map((item, position) =>
        Object.assign(new ExpectedQuestion(), { id: item.id, postingId, position, question: item.question, note: item.note }),
      ),
    )
    await insert(
      InterviewRound,
      input.interviews.map((round, position) =>
        Object.assign(new InterviewRound(), { id: round.id, postingId, position, name: round.name, date: toDate(round.date) }),
      ),
    )
    await insert(
      InterviewQuestion,
      input.interviews.flatMap((round) =>
        round.questions.map((item, position) =>
          Object.assign(new InterviewQuestion(), { id: item.id, roundId: round.id, position, question: item.question, note: item.note }),
        ),
      ),
    )
  }

  /**
   * 공고와 하위 기록을 읽어 화면 형식으로 묶는다. 하위 목록마다 따로 조회해서
   * 여러 목록을 한 번에 조인할 때 생기는 행 곱셈을 피한다.
   */
  private async load(manager: EntityManager, userId: string, id?: string): Promise<PostingDto[]> {
    const postings = await manager.find(Posting, {
      where: id ? { userId, id } : { userId },
      order: { sortOrder: 'ASC', createdAt: 'DESC' },
    })
    if (postings.length === 0) return []
    const postingIds = postings.map((posting) => posting.id)
    const byPosting = { postingId: In(postingIds) }
    // 트랜잭션 안에서는 연결 하나를 쓰므로 차례로 조회한다.
    const stages = await manager.find(Stage, { where: byPosting, order: { position: 'ASC' } })
    const requirements = await manager.find(Requirement, { where: byPosting, order: { position: 'ASC' } })
    const expected = await manager.find(ExpectedQuestion, { where: byPosting, order: { position: 'ASC' } })
    const rounds = await manager.find(InterviewRound, { where: byPosting, order: { position: 'ASC' } })
    const questions = rounds.length
      ? await manager.find(InterviewQuestion, { where: { roundId: In(rounds.map((round) => round.id)) }, order: { position: 'ASC' } })
      : []

    const group = <T, K>(items: T[], key: (item: T) => K) => {
      const map = new Map<K, T[]>()
      for (const item of items) map.set(key(item), [...(map.get(key(item)) ?? []), item])
      return map
    }
    const stagesOf = group(stages, (item) => item.postingId)
    const requirementsOf = group(requirements, (item) => item.postingId)
    const expectedOf = group(expected, (item) => item.postingId)
    const roundsOf = group(rounds, (item) => item.postingId)
    const questionsOf = group(questions, (item) => item.roundId)

    return postings.map((posting) => ({
      id: posting.id,
      company: posting.company,
      role: posting.role,
      url: posting.url,
      deadline: fromDate(posting.deadline),
      status: posting.status,
      isSample: posting.isSample,
      version: posting.version,
      createdAt: posting.createdAt.toISOString(),
      updatedAt: posting.updatedAt.toISOString(),
      stages: (stagesOf.get(posting.id) ?? []).map((stage) => ({
        id: stage.id,
        name: stage.name,
        date: fromDate(stage.date),
        result: stage.result,
      })),
      requirements: (requirementsOf.get(posting.id) ?? []).map((item) => ({
        id: item.id,
        kind: item.kind,
        text: item.text,
        experience: item.experience,
      })),
      expectedQuestions: (expectedOf.get(posting.id) ?? []).map((item) => ({ id: item.id, question: item.question, note: item.note })),
      interviews: (roundsOf.get(posting.id) ?? []).map((round) => ({
        id: round.id,
        name: round.name,
        date: fromDate(round.date),
        questions: (questionsOf.get(round.id) ?? []).map((item) => ({ id: item.id, question: item.question, note: item.note })),
      })),
    }))
  }
}
