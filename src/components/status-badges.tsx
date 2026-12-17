import { Badge } from '@/components/ui/badge'
import { RESULT_LABEL, STATUS_LABEL } from '@/labels'
import { cn } from '@/lib/utils'
import type { ApplicationStatus, Posting, StageResult } from '@/types'
import { describeProgress, formatDate, shortStageName, type DeadlineInfo } from '@/utils'
import { INTERVIEW_UPCOMING_TONE, passedKind as getPassedKind, resultTone, type PassedKind } from './status-tones'

const BADGE_BASE = 'caption-3 h-auto gap-1 rounded-full px-2 py-0.5'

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
export function ResultBadge({ result, passedKind }: { result: StageResult | 'none'; passedKind?: PassedKind }) {
  if (result === 'none') {
    return <Badge className={cn(BADGE_BASE, resultTone('none'))}>전형 없음</Badge>
  }
  return (
    <Badge className={cn(BADGE_BASE, resultTone(result, passedKind))}>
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
 * 현재 전형 진행 요약. 지원 현황 카드와 공고 상세 머리말이 같은 규칙(describeProgress)을 쓴다.
 * 배지 글자에 결과나 상태를 항상 적어 색에만 기대지 않는다.
 */
export function StageProgress({
  posting,
  className,
}: {
  posting: Pick<Posting, 'status' | 'stages'>
  className?: string
}) {
  const view = describeProgress(posting)
  const wrap = cn('flex flex-wrap items-center gap-x-2 gap-y-1', className)
  const meta = 'caption-2 text-muted-foreground'

  switch (view.kind) {
    case 'none':
      return (
        <div className={wrap}>
          <ResultBadge result="none" />
        </div>
      )
    case 'failed':
      return (
        <div className={wrap}>
          <Badge className={cn(BADGE_BASE, resultTone('failed'))}>
            <Dot />
            {shortStageName(view.stage)} 탈락
          </Badge>
        </div>
      )
    case 'interview-upcoming':
      return (
        <div className={wrap}>
          <Badge className={cn(BADGE_BASE, INTERVIEW_UPCOMING_TONE)}>
            <Dot />
            {view.date ? `${view.stage.name} 예정` : view.stage.name}
          </Badge>
          {view.date ? (
            <span className={meta}>{formatDate(view.date)}</span>
          ) : (
            <>
              <span className={meta} aria-hidden="true">·</span>
              <span className={meta}>일정 미정</span>
            </>
          )}
        </div>
      )
    case 'pending':
      return (
        <div className={wrap}>
          <span className="caption-2 text-ink-secondary">{view.stage.name}</span>
          <ResultBadge result="pending" />
        </div>
      )
    case 'awaiting-next':
      return (
        <div className={wrap}>
          <Badge className={cn(BADGE_BASE, resultTone('passed', getPassedKind(view.stage, posting.stages)))}>
            <Dot />
            {shortStageName(view.stage)} 합격
          </Badge>
          <span className={meta} aria-hidden="true">·</span>
          <span className={meta}>다음 전형 미등록</span>
        </div>
      )
    case 'passed':
      return (
        <div className={wrap}>
          <span className="caption-2 text-ink-secondary">{view.stage.name}</span>
          <ResultBadge result="passed" passedKind={getPassedKind(view.stage, posting.stages)} />
        </div>
      )
  }
}
