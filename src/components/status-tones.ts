import type { StageResult } from '@/types'

/** 전형 결과별 배경과 글자 색. 색과 함께 항상 결과 이름을 텍스트로 보여 준다. */
export const RESULT_TONE: Record<StageResult | 'none', string> = {
  pending: 'bg-pending-soft text-pending-fg',
  passed: 'bg-passed-soft text-passed-fg',
  failed: 'bg-failed-soft text-failed-fg',
  none: 'bg-muted text-muted-foreground',
}
