import type { ApplicationStatus, ListFilters, RequirementKind, StageResult } from './types'

export const STATUS_ORDER: readonly ApplicationStatus[] = ['planned', 'applied', 'closed']

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  planned: '지원 예정',
  applied: '지원 중',
  closed: '종료',
}

export const STATUS_HINT: Record<ApplicationStatus, string> = {
  planned: '아직 지원서를 내지 않은 공고',
  applied: '지원서를 내고 전형이 진행 중인 공고',
  closed: '합격, 탈락, 포기 등으로 마무리된 공고',
}

export const RESULT_ORDER: readonly StageResult[] = ['pending', 'passed', 'failed']

export const RESULT_LABEL: Record<StageResult, string> = {
  pending: '대기',
  passed: '합격',
  failed: '탈락',
}

export const KIND_ORDER: readonly RequirementKind[] = ['qualification', 'preferred', 'competency', 'duty']

export const KIND_LABEL: Record<RequirementKind, string> = {
  qualification: '자격 요건',
  preferred: '우대 사항',
  competency: '원하는 역량',
  duty: '주요 업무',
}

export const DEFAULT_FIRST_STAGE = '서류 전형'

export const DEFAULT_FILTERS: ListFilters = { query: '', status: 'all', result: 'all', sort: 'deadline' }
