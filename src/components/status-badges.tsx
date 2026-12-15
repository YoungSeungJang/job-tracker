import { Badge } from '@/components/ui/badge'
import { RESULT_LABEL, STATUS_LABEL } from '@/labels'
import { cn } from '@/lib/utils'
import type { ApplicationStatus, StageResult } from '@/types'
import type { DeadlineInfo } from '@/utils'
import { RESULT_TONE } from './status-tones'

const BADGE_BASE = 'caption-3 h-auto gap-1 rounded-full px-2 py-0.5'

const STATUS_TONE: Record<ApplicationStatus, string> = {
  planned: 'bg-planned-soft text-planned-fg',
  applied: 'bg-applied-soft text-applied-fg',
  closed: 'bg-closed-soft text-closed-fg',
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

export function ResultBadge({ result }: { result: StageResult | 'none' }) {
  if (result === 'none') {
    return <Badge className={cn(BADGE_BASE, RESULT_TONE.none)}>전형 없음</Badge>
  }
  return (
    <Badge className={cn(BADGE_BASE, RESULT_TONE[result])}>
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

const DEADLINE_TONE: Record<DeadlineInfo['tone'], string> = {
  none: '',
  past: 'bg-muted text-muted-foreground',
  today: 'bg-failed-soft text-failed-fg',
  soon: 'bg-pending-soft text-pending-fg',
  later: 'bg-brand-soft text-primary',
}

export function DeadlineTag({ info }: { info: DeadlineInfo }) {
  return (
    <span className={cn('caption-4 inline-flex rounded-full px-2 whitespace-nowrap', DEADLINE_TONE[info.tone])}>
      {info.label}
    </span>
  )
}
