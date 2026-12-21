import { CalendarDays } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { RESULT_LABEL, STATUS_LABEL } from '@/labels'
import { cn } from '@/lib/utils'
import type { ApplicationStatus, Posting, StageResult } from '@/types'
import { describeProgress, formatDate, shortStageName, type DeadlineInfo } from '@/utils'
import { INTERVIEW_UPCOMING_TONE, passedKind as getPassedKind, resultTone, type PassedKind } from './status-tones'

/** 배지 글자 크기. default는 Caption 3, lg는 지원 현황 카드의 Title 4 (ui/badge의 size 변형) */
type BadgeSize = 'default' | 'lg'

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
    <Badge className={STATUS_TONE[status]}>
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
  dot = true,
}: {
  result: StageResult | 'none'
  passedKind?: PassedKind
  size?: BadgeSize
  /** 글자 앞의 작은 점. 결과 글자는 항상 보이므로 카드처럼 배지가 많은 곳에서는 뺄 수 있다. */
  dot?: boolean
}) {
  if (result === 'none') {
    return <Badge size={size} className={resultTone('none')}>전형 없음</Badge>
  }
  return (
    <Badge size={size} className={resultTone(result, passedKind)}>
      {dot && <Dot />}
      {RESULT_LABEL[result]}
    </Badge>
  )
}

export function SampleBadge() {
  return (
    <Badge
      className="border-dashed border-sample-border bg-sample-soft text-sample-fg"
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

/** ‘마감 12월 20일’ 바로 뒤에 붙일 때 ‘마감’을 반복하지 않는 짧은 문구 */
function compactDeadlineLabel(info: DeadlineInfo): string {
  if (info.tone === 'past') return '지남'
  if (info.tone === 'today') return '오늘'
  if (info.days !== null) return `${info.days}일 전`
  return info.label
}

export function DeadlineTag({ info, compact = false }: { info: DeadlineInfo; compact?: boolean }) {
  return (
    <span className={cn('caption-4 inline-flex rounded-full px-2 whitespace-nowrap', DEADLINE_TONE[info.tone])}>
      {compact ? compactDeadlineLabel(info) : info.label}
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
    dot: true,
  },
  card: {
    badge: 'lg',
    stage: 'body-5 text-foreground',
    meta: 'body-5 text-ink-secondary',
    date: 'body-4 inline-flex items-center gap-1 whitespace-nowrap text-foreground tabular-nums',
    dateIcon: true,
    // 카드마다 반복되는 장식을 줄인다. 결과는 배지 글자와 톤으로 그대로 읽힌다.
    dot: false,
  },
} as const satisfies Record<string, { badge: BadgeSize; stage: string; meta: string; date: string; dateIcon: boolean; dot: boolean }>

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
  const badge = style.badge
  const wrap = cn('flex flex-wrap items-center gap-x-2 gap-y-1', className)
  const separator = <span className="caption-2 text-muted-foreground" aria-hidden="true">·</span>

  switch (view.kind) {
    case 'none':
      return (
        <div className={wrap}>
          <ResultBadge result="none" size={style.badge} dot={style.dot} />
        </div>
      )
    case 'failed':
      return (
        <div className={wrap}>
          <Badge size={badge} className={resultTone('failed')}>
            {style.dot && <Dot />}
            {shortStageName(view.stage)} 탈락
          </Badge>
        </div>
      )
    case 'interview-upcoming':
      return (
        <div className={wrap}>
          <Badge size={badge} className={INTERVIEW_UPCOMING_TONE}>
            {style.dot && <Dot />}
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
          <ResultBadge result="pending" size={style.badge} dot={style.dot} />
        </div>
      )
    case 'awaiting-next':
      return (
        <div className={wrap}>
          <Badge size={badge} className={resultTone('passed', getPassedKind(view.stage, posting.stages))}>
            {style.dot && <Dot />}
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
          <ResultBadge result="passed" passedKind={getPassedKind(view.stage, posting.stages)} size={style.badge} dot={style.dot} />
        </div>
      )
  }
}
