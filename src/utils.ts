import type { Posting, Stage, StageResult } from './types'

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

/* ───────── 날짜 ───────── */

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

export function parseLocalDate(value: string): Date | null {
  const match = DATE_PATTERN.exec(value)
  if (!match) return null
  const [, y, m, d] = match
  const date = new Date(Number(y), Number(m) - 1, Number(d))
  if (
    date.getFullYear() !== Number(y) ||
    date.getMonth() !== Number(m) - 1 ||
    date.getDate() !== Number(d)
  ) {
    return null
  }
  return date
}

export function isValidDateString(value: string): boolean {
  return parseLocalDate(value) !== null
}

export function toDateString(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(base: Date, days: number): Date {
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate())
  next.setDate(next.getDate() + days)
  return next
}

function startOfToday(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

export function formatDate(value: string): string {
  const date = parseLocalDate(value)
  if (!date) return ''
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return new Intl.DateTimeFormat('ko-KR', {
    year: sameYear ? undefined : 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  }).format(date)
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
  const days = Math.round((date.getTime() - startOfToday().getTime()) / 86_400_000)
  if (days < 0) return { tone: 'past', label: '마감 지남', days }
  if (days === 0) return { tone: 'today', label: '오늘 마감', days }
  if (days <= 7) return { tone: 'soon', label: `마감 ${days}일 전`, days }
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

export function postingTitle(posting: Pick<Posting, 'company' | 'role'>): string {
  return `${posting.company} ${posting.role}`
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length || from === to) return items
  const next = items.slice()
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}
