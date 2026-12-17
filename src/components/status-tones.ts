import type { Stage, StageResult } from '@/types'
import { isIdentifiedFinalStage, isInterviewStage } from '@/utils'

/**
 * 전형 결과별 배경과 글자 색. 색과 함께 항상 결과 이름을 텍스트로 보여 준다.
 * 탈락은 빨강이 아닌 회색이다. 빨강은 오류와 당일·지난 마감에만 쓴다.
 */
export const RESULT_TONE: Record<StageResult | 'none', string> = {
  pending: 'border border-pending bg-pending-soft text-pending-fg',
  passed: 'bg-passed-soft text-passed-fg',
  failed: 'border border-line bg-failed-soft text-failed-fg',
  none: 'bg-muted text-muted-foreground',
}

/** 합격 결과를 전형 이름에 따라 구분할 때의 톤 */
const PASSED_TONE = {
  document: 'bg-tone-doc-pass text-tone-doc-pass-fg',
  interview: 'bg-tone-interview text-tone-interview-fg',
  final: 'bg-tone-final text-tone-final-fg',
} as const

export type PassedKind = keyof typeof PASSED_TONE

/**
 * 사용자가 기록한 전형 이름과 순서만 근거로 합격의 종류를 고른다.
 * - 최종 합격: 이름에 ‘최종’이 들어 있고 전형 목록의 마지막 전형일 때만. 그 밖에는 추론하지 않는다.
 * - 면접: 이름에 ‘면접’이 들어 있을 때.
 * - 그 밖의 합격은 서류 합격과 같은 기본 합격 톤.
 */
export function passedKind(stage: Pick<Stage, 'id' | 'name'>, stages: readonly Pick<Stage, 'id'>[]): PassedKind {
  if (isIdentifiedFinalStage(stage, stages)) return 'final'
  if (isInterviewStage(stage)) return 'interview'
  return 'document'
}

/** 다음 면접을 앞둔 상태의 배지 톤 (팔레트의 ‘면접’) */
export const INTERVIEW_UPCOMING_TONE = PASSED_TONE.interview

export function resultTone(result: StageResult | 'none', kind?: PassedKind): string {
  if (result === 'passed' && kind) return PASSED_TONE[kind]
  return RESULT_TONE[result]
}
