import { dayjs } from '@/lib/dayjs'
import type { ListFilters, Posting, Stage, StageResult } from './types'

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
}

export function nowIso(): string {
  return new Date().toISOString()
}

/* ───────── URL ───────── */

const SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:/i

/** http/https 주소일 때만 정규화된 주소를 돌려준다. 그 밖의 값은 null. */
export function toSafeHttpUrl(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  try {
    const url = new URL(trimmed)
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.href
  } catch {
    return null
  }
  return null
}

export type UrlCheck = { ok: true; value: string } | { ok: false; message: string }

/** 입력 폼에서 사용하는 공고 URL 검사. 비어 있으면 통과한다. */
export function checkUrlInput(value: string): UrlCheck {
  const trimmed = value.trim()
  if (!trimmed) return { ok: true, value: '' }
  if (/\s/.test(trimmed)) {
    return { ok: false, message: '주소에 공백이 들어 있습니다. 공백을 지운 뒤 다시 저장해 주세요.' }
  }
  if (SCHEME_PATTERN.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return { ok: false, message: 'http:// 또는 https://로 시작하는 주소만 저장할 수 있습니다.' }
  }
  const candidate = SCHEME_PATTERN.test(trimmed) ? trimmed : `https://${trimmed}`
  const safe = toSafeHttpUrl(candidate)
  if (!safe) {
    return { ok: false, message: '주소 형식이 올바르지 않습니다. 예: https://careers.example.com/jobs/123' }
  }
  const host = new URL(safe).hostname
  if (!host.includes('.') && host !== 'localhost') {
    return { ok: false, message: '도메인이 빠진 것 같습니다. 예: https://careers.example.com/jobs/123' }
  }
  return { ok: true, value: safe }
}

/* ───────── 날짜 (YYYY-MM-DD 문자열을 현지 날짜로 다룬다) ───────── */

const DATE_FORMAT = 'YYYY-MM-DD'

function parseLocalDate(value: string) {
  const date = dayjs(value, DATE_FORMAT, true)
  return date.isValid() ? date : null
}

export function isValidDateString(value: string): boolean {
  return parseLocalDate(value) !== null
}

/** 오늘을 기준으로 며칠 뒤(음수면 며칠 전)의 날짜 문자열 */
export function dateFromToday(days: number): string {
  return dayjs().startOf('day').add(days, 'day').format(DATE_FORMAT)
}

export function formatDate(value: string): string {
  const date = parseLocalDate(value)
  if (!date) return ''
  const sameYear = date.year() === dayjs().year()
  return date.format(sameYear ? 'M월 D일 (ddd)' : 'YYYY년 M월 D일 (ddd)')
}

export type DeadlineTone = 'none' | 'past' | 'today' | 'soon' | 'later'

export interface DeadlineInfo {
  tone: DeadlineTone
  label: string
  days: number | null
}

export function getDeadlineInfo(value: string): DeadlineInfo {
  const date = parseLocalDate(value)
  if (!date) return { tone: 'none', label: '마감일 없음', days: null }
  const days = date.diff(dayjs().startOf('day'), 'day')
  if (days < 0) return { tone: 'past', label: '마감 지남', days }
  if (days === 0) return { tone: 'today', label: '오늘 마감', days }
  if (days <= 3) return { tone: 'soon', label: `마감 ${days}일 전`, days }
  return { tone: 'later', label: `마감 ${days}일 전`, days }
}

/* ───────── 전형 요약 ───────── */

export interface StageSummary {
  stage: Stage | null
  result: StageResult | 'none'
}

/**
 * 목록에 보여 줄 현재 전형과 결과.
 * 탈락한 전형이 있으면 그 전형, 없으면 첫 번째 대기 전형, 모두 합격이면 마지막 전형.
 */
export function summarizeStages(stages: Stage[]): StageSummary {
  if (stages.length === 0) return { stage: null, result: 'none' }
  const failed = stages.find((stage) => stage.result === 'failed')
  if (failed) return { stage: failed, result: 'failed' }
  const pending = stages.find((stage) => stage.result === 'pending')
  if (pending) return { stage: pending, result: 'pending' }
  return { stage: stages[stages.length - 1], result: 'passed' }
}

/* ───────── 전형 이름 규칙 ─────────
   전형에는 종류 필드가 없으므로 사용자가 기록한 이름만 근거로 삼는다.
   이름에서 근거를 찾지 못하면 추론하지 않고 기본 표시를 쓴다. */

export function isInterviewStage(stage: Pick<Stage, 'name'>): boolean {
  return stage.name.includes('면접')
}

export function isDocumentStage(stage: Pick<Stage, 'name'>): boolean {
  return stage.name.includes('서류')
}

/** 최종 합격으로 볼 근거: 이름에 ‘최종’이 있고 기록된 전형 중 마지막이다. */
export function isIdentifiedFinalStage(stage: Pick<Stage, 'id' | 'name'>, stages: readonly Pick<Stage, 'id'>[]): boolean {
  return stages.length > 0 && stages[stages.length - 1].id === stage.id && stage.name.includes('최종')
}

/** ‘서류 전형’ → ‘서류’처럼 결과와 붙여 읽을 짧은 이름. 그 밖의 이름은 그대로 둔다. */
export function shortStageName(stage: Pick<Stage, 'name'>): string {
  return stage.name.replace(/\s*전형$/, '') || stage.name
}

/* ───────── 진행 요약 (카드와 상세 머리말이 같이 쓴다) ─────────
   결과 필터는 summarizeStages()의 result를 그대로 쓰고, 이 요약은 표시 문구만 정한다. */

export type ProgressView =
  /** 전형을 하나도 기록하지 않음 */
  | { kind: 'none' }
  /** 탈락한 전형이 있음. 예: ‘서류 탈락’ */
  | { kind: 'failed'; stage: Stage }
  /** 앞 전형에 합격하고 다음 면접을 앞둠. 날짜가 없으면 일정 미정 */
  | { kind: 'interview-upcoming'; stage: Stage; date: string }
  /** 다음 전형의 결과를 기다림. 과제, 코딩 테스트, 지난 면접 등 */
  | { kind: 'pending'; stage: Stage }
  /** 기록한 전형은 모두 합격했지만 후속 전형을 아직 등록하지 않음 */
  | { kind: 'awaiting-next'; stage: Stage }
  /** 기록한 전형을 모두 합격했고 지원이 마무리됐거나 최종 전형으로 확인됨 */
  | { kind: 'passed'; stage: Stage }

function isTodayOrLater(value: string): boolean {
  const date = parseLocalDate(value)
  return date !== null && !date.isBefore(dayjs().startOf('day'))
}

export function describeProgress(posting: Pick<Posting, 'status' | 'stages'>): ProgressView {
  const { stages } = posting
  const summary = summarizeStages(stages)
  const { stage } = summary
  if (!stage) return { kind: 'none' }
  if (summary.result === 'failed') return { kind: 'failed', stage }

  if (summary.result === 'pending') {
    // 지원 중 공고의 현재 대기 면접을 ‘예정’으로 드러내는 경우:
    // - 날짜를 직접 기록했고 오늘이거나 앞으로의 날짜면, 앞 전형 합격 기록이 없어도 예정과 날짜를 보여 준다(임박 일정과 같은 기준).
    // - 날짜가 비어 있으면 앞 전형에 실제 합격 기록이 있을 때만 ‘일정 미정’으로 보여 준다.
    // 종료한 공고, 날짜가 지난 면접, 그 밖의 경우는 결과 대기로 둔다.
    const index = stages.findIndex((item) => item.id === stage.id)
    const passedBefore = stages.slice(0, index).some((item) => item.result === 'passed')
    const scheduled = stage.date !== '' && isTodayOrLater(stage.date)
    if (posting.status === 'applied' && isInterviewStage(stage) && (scheduled || (stage.date === '' && passedBefore))) {
      return { kind: 'interview-upcoming', stage, date: stage.date }
    }
    return { kind: 'pending', stage }
  }

  // 모두 합격. 마무리됐거나 최종 전형으로 확인될 때만 그대로 합격으로 보여 준다.
  if (posting.status === 'closed' || isIdentifiedFinalStage(stage, stages)) return { kind: 'passed', stage }
  return { kind: 'awaiting-next', stage }
}

/**
 * 아직 지원하기 전의 공고인지: 지원 예정이고 기록된 합격·탈락이 하나도 없다.
 * 이때 기본 전형의 ‘대기’는 결과를 기다리는 상태가 아니므로 카드에서 전형 요약 대신 마감일만 보여 준다.
 * 합격·탈락 기록이 있는 채로 지원 예정으로 옮긴 공고는 기록을 그대로 보여 준다.
 */
export function isBeforeApplication(posting: Pick<Posting, 'status' | 'stages'>): boolean {
  return posting.status === 'planned' && posting.stages.every((stage) => stage.result === 'pending')
}

/* ───────── 서류 탈락 후 자동 종료 판단 ───────── */

/**
 * 지원 중 공고의 서류 전형을 방금 탈락으로 기록할 때, 지원 상태도 종료로 바꿔야 하는지.
 * 결과를 바꾸는 순간에만 호출한다. 조회, 메모 편집, 지원 상태 수동 변경에서는 쓰지 않는다.
 * 후속 진행이나 병행·예외 흐름의 근거가 하나라도 있으면 지원 상태를 그대로 둔다.
 */
export function closesOnDocumentFailure(posting: Pick<Posting, 'status' | 'stages' | 'interviews'>, stageId: string): boolean {
  if (posting.status !== 'applied') return false
  const index = posting.stages.findIndex((stage) => stage.id === stageId)
  const stage = posting.stages[index]
  if (!stage || !isDocumentStage(stage) || stage.result === 'failed') return false

  const others = posting.stages.filter((item) => item.id !== stageId)
  // 이미 다른 전형에서 탈락했는데도 지원 중으로 둔 경우는 예외 흐름으로 본다.
  if (others.some((item) => item.result === 'failed')) return false
  // 뒤의 전형이 결과를 받았거나 이미 날짜가 지나 진행된 것으로 보이면 유지한다.
  const later = posting.stages.slice(index + 1)
  if (later.some((item) => item.result !== 'pending' || (item.date !== '' && !isTodayOrLater(item.date)))) return false
  // 실제 면접 기록이 있으면 서류 이후에도 전형이 이어진 근거로 본다.
  if (posting.interviews.length > 0) return false
  return true
}

/**
 * 지원 현황의 검색 조건에 맞는지. 결과 조건은 summarizeStages()의 실제 결과 의미를 쓴다.
 * 지원 현황 화면과 공고 등록 후 돌아갈 조건을 정할 때 같은 판정을 쓴다.
 */
export function matchesListFilters(posting: Posting, filters: ListFilters): boolean {
  if (filters.status !== 'all' && posting.status !== filters.status) return false
  if (filters.result !== 'all' && summarizeStages(posting.stages).result !== filters.result) return false
  const query = filters.query.trim().toLocaleLowerCase('ko')
  if (query && !`${posting.company} ${posting.role}`.toLocaleLowerCase('ko').includes(query)) return false
  return true
}

export function postingTitle(posting: Pick<Posting, 'company' | 'role'>): string {
  return `${posting.company} ${posting.role}`
}
