import type { Posting, Stage } from './types'
import { getDeadlineInfo, isInterviewStage } from './utils'

/* ───────── 임박 일정 ─────────
   지원 현황 위에 한 줄로 보여 줄 가까운 일정. 검색·결과 조건과 상관없이 전체 공고를 기준으로 센다.
   날짜는 YYYY-MM-DD를 현지 날짜로 읽고 오늘 0시와의 날짜 차이로 비교한다(getDeadlineInfo). */

export type UpcomingKind = 'deadline-today' | 'deadline-soon' | 'interview'

export const UPCOMING_ORDER: readonly UpcomingKind[] = ['deadline-today', 'deadline-soon', 'interview']

/** 3일 이내 마감: 내일부터 3일 뒤까지 */
export const DEADLINE_SOON_DAYS = 3
/** 7일 이내 면접: 오늘부터 7일 뒤까지 */
export const INTERVIEW_WINDOW_DAYS = 7

export interface UpcomingItem {
  kind: UpcomingKind
  posting: Posting
  /** 마감일 또는 면접 전형 날짜 (YYYY-MM-DD) */
  date: string
  /** 오늘부터 며칠 뒤인지. 0이면 오늘 */
  days: number
  /** 면접 일정일 때의 전형 */
  stage: Stage | null
}

export type UpcomingGroups = Record<UpcomingKind, UpcomingItem[]>

/** 비었거나 형식이 맞지 않는 날짜는 null */
function daysFromToday(date: string): number | null {
  return getDeadlineInfo(date).days
}

/**
 * 임박 일정을 종류별로 모은다.
 * - 오늘 마감: 지원 예정이고 마감일이 오늘.
 * - 3일 이내 마감: 지원 예정이고 마감일이 내일부터 3일 뒤까지.
 * - 7일 이내 면접: 지원 중 공고의 대기 면접 전형(이름에 ‘면접’) 중 날짜가 오늘부터 7일 뒤까지.
 *   날짜가 지났거나 합격·탈락이 기록된 전형, 종료한 공고는 넣지 않는다. 전형마다 한 번만 센다.
 */
export function collectUpcoming(postings: readonly Posting[]): UpcomingGroups {
  const groups: UpcomingGroups = { 'deadline-today': [], 'deadline-soon': [], interview: [] }

  for (const posting of postings) {
    if (posting.status === 'planned') {
      const days = daysFromToday(posting.deadline)
      if (days === null) continue
      if (days === 0) groups['deadline-today'].push({ kind: 'deadline-today', posting, date: posting.deadline, days, stage: null })
      else if (days >= 1 && days <= DEADLINE_SOON_DAYS) {
        groups['deadline-soon'].push({ kind: 'deadline-soon', posting, date: posting.deadline, days, stage: null })
      }
    } else if (posting.status === 'applied') {
      for (const stage of posting.stages) {
        if (!isInterviewStage(stage) || stage.result !== 'pending') continue
        const days = daysFromToday(stage.date)
        if (days === null || days < 0 || days > INTERVIEW_WINDOW_DAYS) continue
        groups.interview.push({ kind: 'interview', posting, date: stage.date, days, stage })
      }
    }
  }

  const byDate = (a: UpcomingItem, b: UpcomingItem) => a.days - b.days || a.posting.company.localeCompare(b.posting.company, 'ko')
  for (const kind of UPCOMING_ORDER) groups[kind].sort(byDate)
  return groups
}

/** 0 → 오늘, 1 → 내일, 그 밖에는 ‘n일 후’ */
export function relativeDayLabel(days: number): string {
  if (days === 0) return '오늘'
  if (days === 1) return '내일'
  return `${days}일 후`
}
