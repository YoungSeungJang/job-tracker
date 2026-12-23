import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryColumn, UpdateDateColumn } from 'typeorm'
import type { User } from './user.entity.js'

/*
 * 공고와 그 하위 기록. 하위 기록은 부모 공고(또는 면접 회차)를 통해서만 소유권을 확인하며,
 * 공고를 지우면 외래 키의 ON DELETE CASCADE로 한 문장 안에서 함께 지워진다.
 * id는 화면이 만든 식별자(UUID)를 받아 쓴다. 드래그·편집 중인 행의 key를 저장 뒤에도 유지하기 위해서다.
 * 날짜 열은 date 형식이며 빈 날짜는 null로 저장한다(API에서는 빈 문자열).
 */

export const APPLICATION_STATUSES = ['planned', 'applied', 'closed'] as const
export const STAGE_RESULTS = ['pending', 'passed', 'failed'] as const
export const REQUIREMENT_KINDS = ['qualification', 'preferred', 'competency', 'duty'] as const

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]
export type StageResult = (typeof STAGE_RESULTS)[number]
export type RequirementKind = (typeof REQUIREMENT_KINDS)[number]

@Entity('postings')
@Index('ix_postings_user_sort', ['userId', 'sortOrder'])
@Check('ck_postings_status', `status IN ('planned', 'applied', 'closed')`)
export class Posting {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string

  @ManyToOne('User', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User

  @Column({ type: 'varchar', length: 100 })
  company: string

  @Column({ type: 'varchar', length: 100 })
  role: string

  @Column({ type: 'varchar', length: 2000, default: '' })
  url: string

  @Column({ type: 'date', nullable: true })
  deadline: string | null

  @Column({ type: 'varchar', length: 16 })
  status: ApplicationStatus

  @Column({ name: 'is_sample', type: 'boolean', default: false })
  isSample: boolean

  /** 지원 현황의 직접 정렬 순서. 작을수록 앞이다. */
  @Column({ name: 'sort_order', type: 'integer' })
  sortOrder: number

  /** 동시 수정 보호용 버전. 저장에 성공할 때마다 1씩 오른다. */
  @Column({ type: 'integer', default: 1 })
  version: number

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date

  @OneToMany('Stage', (stage: Stage) => stage.posting)
  stages: Stage[]

  @OneToMany('Requirement', (requirement: Requirement) => requirement.posting)
  requirements: Requirement[]

  @OneToMany('ExpectedQuestion', (question: ExpectedQuestion) => question.posting)
  expectedQuestions: ExpectedQuestion[]

  @OneToMany('InterviewRound', (round: InterviewRound) => round.posting)
  interviews: InterviewRound[]
}

@Entity('stages')
@Index('ix_stages_posting_position', ['postingId', 'position'])
@Check('ck_stages_result', `result IN ('pending', 'passed', 'failed')`)
export class Stage {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string

  @Column({ name: 'posting_id', type: 'varchar', length: 64 })
  postingId: string

  @ManyToOne('Posting', (posting: Posting) => posting.stages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'posting_id' })
  posting: Posting

  @Column({ type: 'integer' })
  position: number

  @Column({ type: 'varchar', length: 100 })
  name: string

  @Column({ type: 'date', nullable: true })
  date: string | null

  @Column({ type: 'varchar', length: 16 })
  result: StageResult
}

@Entity('requirements')
@Index('ix_requirements_posting_position', ['postingId', 'position'])
@Check('ck_requirements_kind', `kind IN ('qualification', 'preferred', 'competency', 'duty')`)
export class Requirement {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string

  @Column({ name: 'posting_id', type: 'varchar', length: 64 })
  postingId: string

  @ManyToOne('Posting', (posting: Posting) => posting.requirements, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'posting_id' })
  posting: Posting

  @Column({ type: 'integer' })
  position: number

  @Column({ type: 'varchar', length: 16 })
  kind: RequirementKind

  @Column({ type: 'text' })
  text: string

  /** 이 요건에 연결한 내 경험(이력서 준비 메모) */
  @Column({ type: 'text', default: '' })
  experience: string
}

@Entity('expected_questions')
@Index('ix_expected_questions_posting_position', ['postingId', 'position'])
export class ExpectedQuestion {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string

  @Column({ name: 'posting_id', type: 'varchar', length: 64 })
  postingId: string

  @ManyToOne('Posting', (posting: Posting) => posting.expectedQuestions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'posting_id' })
  posting: Posting

  @Column({ type: 'integer' })
  position: number

  @Column({ type: 'text' })
  question: string

  @Column({ type: 'text', default: '' })
  note: string
}

@Entity('interview_rounds')
@Index('ix_interview_rounds_posting_position', ['postingId', 'position'])
export class InterviewRound {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string

  @Column({ name: 'posting_id', type: 'varchar', length: 64 })
  postingId: string

  @ManyToOne('Posting', (posting: Posting) => posting.interviews, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'posting_id' })
  posting: Posting

  @Column({ type: 'integer' })
  position: number

  @Column({ type: 'varchar', length: 100 })
  name: string

  @Column({ type: 'date', nullable: true })
  date: string | null

  @OneToMany('InterviewQuestion', (question: InterviewQuestion) => question.round)
  questions: InterviewQuestion[]
}

@Entity('interview_questions')
@Index('ix_interview_questions_round_position', ['roundId', 'position'])
export class InterviewQuestion {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string

  @Column({ name: 'round_id', type: 'varchar', length: 64 })
  roundId: string

  @ManyToOne('InterviewRound', (round: InterviewRound) => round.questions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'round_id' })
  round: InterviewRound

  @Column({ type: 'integer' })
  position: number

  @Column({ type: 'text' })
  question: string

  @Column({ type: 'text', default: '' })
  note: string
}
