import { CalendarDays } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { RESULT_LABEL, STATUS_LABEL } from '@/labels'
import { cn } from '@/lib/utils'
import type { ApplicationStatus, Posting, StageResult } from '@/types'
import { describeProgress, formatDate, shortStageName, type DeadlineInfo } from '@/utils'
import { INTERVIEW_UPCOMING_TONE, passedKind as getPassedKind, resultTone, type PassedKind } from './status-tones'

const BADGE_BASE = 'caption-3 h-auto gap-1 rounded-full px-2 py-0.5'
/**
 * 지원 현황 카드에서 현재 전형 결과를 한 단계 크게(Title 4, 14/20 Medium) 보여 줄 때.
 * 배지 기본 클래스의 text-xs가 이름 붙은 글자 스타일보다 뒤에 생성되므로 text-sm으로 직접 덮는다.
 */
const BADGE_LARGE = 'h-auto gap-1 rounded-full px-2 py-0.5 text-sm font-medium'

type BadgeSize = 'default' | 'large'

const BADGE_SIZE: Record<BadgeSize, string> = { default: BADGE_BASE, large: BADGE_LARGE }

const STATUS_TONE: Record<ApplicationStatus, string> = {
  planned: 'bg-planned-soft text-planned-fg',
  applied: 'bg-applied-soft text-applied-fg',
  closed: 'border border-line bg-closed-soft text-closed-fg',
}

function Dot() {
  return <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
}

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <Badge className={cn(BADGE_BASE, STATUS_TONE[status])}>
      <Dot />
      {STATUS_LABEL[status]}
    </Badge>
  )
}

/**
 * 전형 결과 배지. 글자는 항상 기록된 결과(대기·합격·탈락) 그대로 보여 준다.
 * passedKind는 합격일 때의 색만 바꾸며, 최종 합격 톤은 passedKind()가 근거를 찾은 경우에만 쓴다.
 */
export function ResultBadge({
  result,
  passedKind,
  size = 'default',
}: {
  result: StageResult | 'none'
  passedKind?: PassedKind
  size?: BadgeSize
}) {
  if (result === 'none') {
    return <Badge className={cn(BADGE_SIZE[size], resultTone('none'))}>전형 없음</Badge>
  }
  return (
    <Badge className={cn(BADGE_SIZE[size], resultTone(result, passedKind))}>
      <Dot />
      {RESULT_LABEL[result]}
    </Badge>
  )
}

export function SampleBadge() {
  return (
    <Badge
      className={cn(BADGE_BASE, 'border border-dashed border-sample-border bg-sample-soft text-sample-fg')}
      title="시연용 예시 데이터입니다. 실제 기록이 아닙니다."
    >
      예시
    </Badge>
  )
}

/** 1~3일 전은 주황, 당일과 지난 마감만 빨강. 그보다 여유 있으면 무채색이다. */
const DEADLINE_TONE: Record<DeadlineInfo['tone'], string> = {
  none: '',
  past: 'bg-due-urgent text-due-urgent-fg',
  today: 'bg-due-urgent text-due-urgent-fg',
  soon: 'bg-due-soon text-due-soon-fg',
  later: 'bg-muted text-muted-foreground',
}

export function DeadlineTag({ info }: { info: DeadlineInfo }) {
  return (
    <span className={cn('caption-4 inline-flex rounded-full px-2 whitespace-nowrap', DEADLINE_TONE[info.tone])}>
      {info.label}
    </span>
  )
}

/**
 * StageProgress의 글자 크기와 대비.
 * - detail: 공고 상세 머리말의 기존 표시. 상태 배지 옆에 놓이므로 작게 둔다.
 * - card: 지원 현황 카드. 회사명(16px) → 직무명 → 현재 전형과 결과(14px) 순서로 읽히도록
 *   전형 이름과 결과 라벨을 한 단계 키우고, 면접 날짜는 잉크색 굵은 글자와 달력 아이콘으로
 *   지원 예정 카드의 회색 ‘마감’ 줄과 구별한다. 라임 면은 기존 면접 배지 톤 그대로다.
 */
const PROGRESS_STYLE = {
  detail: {
    badge: 'default',
    stage: 'caption-2 text-ink-secondary',
    meta: 'caption-2 text-muted-foreground',
    date: 'caption-2 text-muted-foreground',
    dateIcon: false,
  },
  card: {
    badge: 'large',
    stage: 'body-5 text-foreground',
    meta: 'body-5 text-ink-secondary',
    date: 'body-4 inline-flex items-center gap-1 whitespace-nowrap text-foreground tabular-nums',
    dateIcon: true,
  },
} as const satisfies Record<string, { badge: BadgeSize; stage: string; meta: string; date: string; dateIcon: boolean }>

/**
 * 현재 전형 진행 요약. 지원 현황 카드와 공고 상세 머리말이 같은 규칙(describeProgress)을 쓴다.
 * variant는 글자 크기와 대비만 바꾸며, 무엇을 보여 줄지는 바꾸지 않는다.
 * 배지 글자에 결과나 상태를 항상 적어 색에만 기대지 않는다.
 */
export function StageProgress({
  posting,
  variant = 'detail',
  className,
}: {
  posting: Pick<Posting, 'status' | 'stages'>
  variant?: keyof typeof PROGRESS_STYLE
  className?: string
}) {
  const view = describeProgress(posting)
  const style = PROGRESS_STYLE[variant]
  const badge = BADGE_SIZE[style.badge]
  const wrap = cn('flex flex-wrap items-center gap-x-2 gap-y-1', className)
  const separator = <span className="caption-2 text-muted-foreground" aria-hidden="true">·</span>

  switch (view.kind) {
    case 'none':
      return (
        <div className={wrap}>
          <ResultBadge result="none" size={style.badge} />
        </div>
      )
    case 'failed':
      return (
        <div className={wrap}>
          <Badge className={cn(badge, resultTone('failed'))}>
            <Dot />
            {shortStageName(view.stage)} 탈락
          </Badge>
        </div>
      )
    case 'interview-upcoming':
      return (
        <div className={wrap}>
          <Badge className={cn(badge, INTERVIEW_UPCOMING_TONE)}>
            <Dot />
            {view.date ? `${view.stage.name} 예정` : view.stage.name}
          </Badge>
          {view.date ? (
            <span className={style.date}>
              {style.dateIcon && <CalendarDays className="size-4 shrink-0 text-ink-secondary" aria-hidden="true" />}
              {formatDate(view.date)}
            </span>
          ) : (
            <>
              {separator}
              <span className={style.meta}>일정 미정</span>
            </>
          )}
        </div>
      )
    case 'pending':
      return (
        <div className={wrap}>
          <span className={style.stage}>{view.stage.name}</span>
          <ResultBadge result="pending" size={style.badge} />
        </div>
      )
    case 'awaiting-next':
      return (
        <div className={wrap}>
          <Badge className={cn(badge, resultTone('passed', getPassedKind(view.stage, posting.stages)))}>
            <Dot />
            {shortStageName(view.stage)} 합격
          </Badge>
          {separator}
          <span className={style.meta}>다음 전형 미등록</span>
        </div>
      )
    case 'passed':
      return (
        <div className={wrap}>
          <span className={style.stage}>{view.stage.name}</span>
          <ResultBadge result="passed" passedKind={getPassedKind(view.stage, posting.stages)} size={style.badge} />
        </div>
      )
  }
}
