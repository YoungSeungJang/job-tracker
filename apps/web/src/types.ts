/** 지원 상태: 공고에 대해 사용자가 어디까지 왔는지 (전형 결과와 독립) */
export type ApplicationStatus = 'planned' | 'applied' | 'closed'

/** 전형별 결과 */
export type StageResult = 'pending' | 'passed' | 'failed'

/** 공고에서 읽어 낸 요건의 구분 */
export type RequirementKind = 'qualification' | 'preferred' | 'competency' | 'duty'

export interface Stage {
  id: string
  name: string
  /** YYYY-MM-DD, 비어 있을 수 있음 */
  date: string
  result: StageResult
}

export interface Requirement {
  id: string
  kind: RequirementKind
  text: string
  /** 이 요건에 연결할 내 경험(이력서 준비 메모) */
  experience: string
}

export interface QuestionNote {
  id: string
  question: string
  note: string
}

export interface InterviewRound {
  id: string
  name: string
  /** YYYY-MM-DD, 비어 있을 수 있음 */
  date: string
  questions: QuestionNote[]
}

export interface Posting {
  id: string
  company: string
  role: string
  /** http(s) 주소만 저장. 비어 있을 수 있음 */
  url: string
  /** YYYY-MM-DD, 비어 있을 수 있음 */
  deadline: string
  status: ApplicationStatus
  stages: Stage[]
  requirements: Requirement[]
  expectedQuestions: QuestionNote[]
  interviews: InterviewRound[]
  /** 시연용 예시 데이터 여부. 사용자가 직접 등록한 공고는 항상 false */
  isSample: boolean
  /** 서버의 동시 수정 보호 버전. 저장할 때 함께 보내며, 서버에 아직 없는 공고는 0 */
  version: number
  createdAt: string
  updatedAt: string
}

/** 공고 하나를 고치고 저장 결과 안내 문구를 함께 넘긴다 */
export type UpdatePosting = (updater: (posting: Posting) => Posting, message: string) => void

export type ResultFilter = 'all' | StageResult | 'none'
export type SortKey = 'deadline' | 'updated' | 'company' | 'manual'

/** 전체 현황의 검색 조건. URL 검색 파라미터로 관리한다. */
export interface ListFilters {
  query: string
  status: 'all' | ApplicationStatus
  result: ResultFilter
  sort: SortKey
}
