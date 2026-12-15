import { RESULT_LABEL, STATUS_LABEL } from '../labels'
import type { ApplicationStatus, StageResult } from '../types'

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`badge status-${status} caption-3`}>
      <span className="badge-dot" aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  )
}

export function ResultBadge({ result }: { result: StageResult | 'none' }) {
  if (result === 'none') {
    return <span className="badge result-none caption-3">전형 없음</span>
  }
  return (
    <span className={`badge result-${result} caption-3`}>
      <span className="badge-dot" aria-hidden="true" />
      {RESULT_LABEL[result]}
    </span>
  )
}

export function SampleBadge() {
  return (
    <span className="badge sample caption-3" title="시연용 예시 데이터입니다. 실제 기록이 아닙니다.">
      예시
    </span>
  )
}
