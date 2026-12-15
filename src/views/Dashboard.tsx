import { useId, useMemo } from 'react'
import { ResultBadge, SampleBadge, StatusBadge } from '../components/Badges'
import { ConfirmDelete } from '../components/ConfirmDelete'
import { SelectField } from '../components/Field'
import { CloseIcon, FolderIcon, PlusIcon, SearchIcon } from '../components/Icons'
import { DEFAULT_FILTERS, RESULT_LABEL, RESULT_ORDER, STATUS_HINT, STATUS_LABEL, STATUS_ORDER } from '../labels'
import { paths } from '../router'
import type { ListFilters, Posting, ResultFilter, SortKey } from '../types'
import { formatDate, getDeadlineInfo, summarizeStages } from '../utils'

interface DashboardProps {
  postings: Posting[]
  filters: ListFilters
  onFiltersChange: (filters: ListFilters) => void
  onLoadSamples: () => void
  onClearSamples: () => void
}

const SORT_OPTIONS: readonly { value: SortKey; label: string }[] = [
  { value: 'deadline', label: '마감일 가까운 순' },
  { value: 'updated', label: '최근 수정한 순' },
  { value: 'company', label: '회사명 가나다순' },
]

const RESULT_OPTIONS: readonly { value: ResultFilter; label: string }[] = [
  { value: 'all', label: '모든 결과' },
  { value: 'pending', label: '대기' },
  { value: 'passed', label: '합격' },
  { value: 'failed', label: '탈락' },
  { value: 'none', label: '전형 없음' },
]

function deadlineSortValue(posting: Posting): [number, number] {
  const info = getDeadlineInfo(posting.deadline)
  if (info.days === null) return [2, 0]
  if (info.days >= 0) return [0, info.days]
  return [1, -info.days]
}

function sortPostings(list: Posting[], sort: SortKey): Posting[] {
  const sorted = list.slice()
  if (sort === 'updated') {
    sorted.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  } else if (sort === 'company') {
    sorted.sort((a, b) => a.company.localeCompare(b.company, 'ko') || a.role.localeCompare(b.role, 'ko'))
  } else {
    sorted.sort((a, b) => {
      const [ga, va] = deadlineSortValue(a)
      const [gb, vb] = deadlineSortValue(b)
      return ga - gb || va - vb || a.company.localeCompare(b.company, 'ko')
    })
  }
  return sorted
}

export function Dashboard({ postings, filters, onFiltersChange, onLoadSamples, onClearSamples }: DashboardProps) {
  const searchId = useId()
  const sampleCount = postings.filter((posting) => posting.isSample).length

  const summaries = useMemo(
    () => new Map(postings.map((posting) => [posting.id, summarizeStages(posting.stages)])),
    [postings],
  )

  const statusCounts = useMemo(() => {
    const counts = { planned: 0, applied: 0, closed: 0 }
    for (const posting of postings) counts[posting.status] += 1
    return counts
  }, [postings])

  const resultCounts = useMemo(() => {
    const counts = { pending: 0, passed: 0, failed: 0, none: 0 }
    for (const summary of summaries.values()) counts[summary.result] += 1
    return counts
  }, [summaries])

  const visible = useMemo(() => {
    const query = filters.query.trim().toLocaleLowerCase('ko')
    const filtered = postings.filter((posting) => {
      if (filters.status !== 'all' && posting.status !== filters.status) return false
      if (filters.result !== 'all' && summaries.get(posting.id)?.result !== filters.result) return false
      if (query && !`${posting.company} ${posting.role}`.toLocaleLowerCase('ko').includes(query)) return false
      return true
    })
    return sortPostings(filtered, filters.sort)
  }, [postings, summaries, filters])

  const update = (patch: Partial<ListFilters>) => onFiltersChange({ ...filters, ...patch })
  const filtersActive = filters.query.trim() !== '' || filters.status !== 'all' || filters.result !== 'all'

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-heading">
          <h1 id="page-title" className="heading-4" tabIndex={-1}>
            전체 현황
          </h1>
          <p className="body-6 text-muted">지원 예정, 지원 중, 종료된 공고와 전형 결과를 한곳에서 확인합니다.</p>
        </div>
        <a className="btn btn-primary button-md" href={paths.newPosting}>
          <PlusIcon />
          공고 등록
        </a>
      </header>

      {sampleCount > 0 && (
        <aside className="notice notice-sample" aria-label="예시 데이터 안내">
          <div>
            <p className="title-4">예시 공고 {sampleCount}건이 함께 표시되고 있습니다</p>
            <p className="caption-2 text-muted">
              ‘예시’ 표시가 붙은 공고는 둘러보기용 가상 데이터이며 실제 기록이 아닙니다. 직접 등록한 공고는 지워지지 않습니다.
            </p>
          </div>
          <ConfirmDelete target={`예시 공고 ${sampleCount}건`} label="예시 모두 지우기" onConfirm={onClearSamples} />
        </aside>
      )}

      {postings.length === 0 ? (
        <EmptyStart onLoadSamples={onLoadSamples} />
      ) : (
        <>
          <section className="summary" aria-labelledby="summary-title">
            <div className="section-heading-row">
              <h2 id="summary-title" className="heading-6">
                상태별 요약
              </h2>
              <p className="caption-2 text-muted">숫자를 누르면 목록이 해당 조건으로 걸러집니다.</p>
            </div>

            <div className="summary-group" role="group" aria-label="지원 상태로 거르기">
              <button
                type="button"
                className="summary-card"
                aria-pressed={filters.status === 'all'}
                onClick={() => update({ status: 'all' })}
              >
                <span className="summary-label title-4">전체</span>
                <span className="summary-count heading-4">
                  {postings.length}
                  <span className="caption-2">건</span>
                </span>
                <span className="caption-5 text-muted">등록한 모든 공고</span>
              </button>
              {STATUS_ORDER.map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`summary-card tone-${status}`}
                  aria-pressed={filters.status === status}
                  onClick={() => update({ status: filters.status === status ? 'all' : status })}
                >
                  <span className="summary-label title-4">
                    <span className={`summary-dot status-${status}`} aria-hidden="true" />
                    {STATUS_LABEL[status]}
                  </span>
                  <span className="summary-count heading-4">
                    {statusCounts[status]}
                    <span className="caption-2">건</span>
                  </span>
                  <span className="caption-5 text-muted">{STATUS_HINT[status]}</span>
                </button>
              ))}
            </div>

            <div className="result-strip" role="group" aria-labelledby="result-strip-label">
              <span id="result-strip-label" className="title-4">
                현재 전형 결과
              </span>
              {RESULT_ORDER.map((result) => (
                <button
                  key={result}
                  type="button"
                  className={`result-chip result-${result}`}
                  aria-pressed={filters.result === result}
                  onClick={() => update({ result: filters.result === result ? 'all' : result })}
                >
                  <span className="badge-dot" aria-hidden="true" />
                  <span className="body-5">{RESULT_LABEL[result]}</span>
                  <span className="body-4">{resultCounts[result]}건</span>
                </button>
              ))}
              {resultCounts.none > 0 && (
                <button
                  type="button"
                  className="result-chip result-none"
                  aria-pressed={filters.result === 'none'}
                  onClick={() => update({ result: filters.result === 'none' ? 'all' : 'none' })}
                >
                  <span className="body-5">전형 없음</span>
                  <span className="body-4">{resultCounts.none}건</span>
                </button>
              )}
            </div>
          </section>

          <section className="list-section" aria-labelledby="list-title">
            <div className="section-heading-row">
              <h2 id="list-title" className="heading-6">
                공고 목록
              </h2>
              <p className="caption-2 text-muted" aria-hidden="true">
                {visible.length}건 표시 중
              </p>
            </div>

            <div className="toolbar" role="search" aria-label="공고 검색과 정렬">
              <div className="field search-field">
                <label className="visually-hidden" htmlFor={searchId}>
                  회사명이나 직무로 검색
                </label>
                <SearchIcon className="search-icon" />
                <input
                  id={searchId}
                  className="input search-input body-3"
                  type="search"
                  placeholder="회사명이나 직무로 검색"
                  value={filters.query}
                  autoComplete="off"
                  onChange={(event) => update({ query: event.target.value })}
                />
              </div>
              <SelectField
                id="filter-result"
                label="전형 결과로 거르기"
                hideLabel
                value={filters.result}
                options={RESULT_OPTIONS}
                onChange={(result) => update({ result })}
              />
              <SelectField
                id="filter-sort"
                label="정렬"
                hideLabel
                value={filters.sort}
                options={SORT_OPTIONS}
                onChange={(sort) => update({ sort })}
              />
            </div>

            {filtersActive && (
              <div className="active-filters">
                <p className="caption-2 text-muted">
                  {[
                    filters.status !== 'all' ? `지원 상태: ${STATUS_LABEL[filters.status]}` : '',
                    filters.result !== 'all'
                      ? `전형 결과: ${filters.result === 'none' ? '전형 없음' : RESULT_LABEL[filters.result]}`
                      : '',
                    filters.query.trim() ? `검색어: ${filters.query.trim()}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <button
                  type="button"
                  className="btn btn-ghost button-sm"
                  onClick={() => onFiltersChange({ ...DEFAULT_FILTERS, sort: filters.sort })}
                >
                  <CloseIcon width={16} height={16} />
                  조건 초기화
                </button>
              </div>
            )}

            <p className="visually-hidden" role="status">
              {filtersActive ? `조건에 맞는 공고 ${visible.length}건` : `공고 ${visible.length}건`}
            </p>

            {visible.length === 0 ? (
              <div className="empty-panel">
                <SearchIcon width={24} height={24} className="empty-icon" />
                <p className="title-3">조건에 맞는 공고가 없습니다</p>
                <p className="body-6 text-muted">검색어를 줄이거나 상태 조건을 풀어 보세요.</p>
                <button
                  type="button"
                  className="btn btn-secondary button-md"
                  onClick={() => onFiltersChange({ ...DEFAULT_FILTERS, sort: filters.sort })}
                >
                  조건 초기화
                </button>
              </div>
            ) : (
              <>
                <div className="list-header caption-3" aria-hidden="true">
                  <span>회사와 직무</span>
                  <span>지원 상태</span>
                  <span>현재 전형 결과</span>
                  <span>마감일</span>
                  <span>준비 기록</span>
                </div>
                <ul className="posting-list">
                  {visible.map((posting) => (
                    <PostingRow key={posting.id} posting={posting} />
                  ))}
                </ul>
              </>
            )}
          </section>
        </>
      )}
    </div>
  )
}

function PostingRow({ posting }: { posting: Posting }) {
  const summary = summarizeStages(posting.stages)
  const deadline = getDeadlineInfo(posting.deadline)
  const interviewQuestionCount = posting.interviews.reduce((sum, round) => sum + round.questions.length, 0)

  return (
    <li className="posting-row">
      <div className="row-main">
        <div className="row-title">
          <a className="row-link title-3" href={paths.detail(posting.id)}>
            {posting.company}
            <span className="visually-hidden">
              {' '}
              {posting.role} 상세 보기{posting.isSample ? ' (예시 데이터)' : ''}
            </span>
          </a>
          {posting.isSample && <SampleBadge />}
        </div>
        <p className="body-6 text-muted row-role">{posting.role}</p>
      </div>
      <dl className="row-meta">
        <div className="row-cell">
          <dt className="caption-4 text-muted">지원 상태</dt>
          <dd>
            <StatusBadge status={posting.status} />
          </dd>
        </div>
        <div className="row-cell">
          <dt className="caption-4 text-muted">현재 전형 결과</dt>
          <dd className="row-stage">
            {summary.stage && <span className="body-6">{summary.stage.name}</span>}
            <ResultBadge result={summary.result} />
          </dd>
        </div>
        <div className="row-cell">
          <dt className="caption-4 text-muted">마감일</dt>
          <dd className="row-deadline">
            {posting.deadline ? (
              <>
                <span className="body-6">{formatDate(posting.deadline)}</span>
                <span className={`deadline-tag tone-${deadline.tone} caption-4`}>{deadline.label}</span>
              </>
            ) : (
              <span className="body-6 text-muted">마감일 없음</span>
            )}
          </dd>
        </div>
        <div className="row-cell">
          <dt className="caption-4 text-muted">준비 기록</dt>
          <dd className="caption-2 text-muted">
            요건 {posting.requirements.length} · 예상 질문 {posting.expectedQuestions.length} · 면접{' '}
            {posting.interviews.length}회
            {interviewQuestionCount > 0 ? `(질문 ${interviewQuestionCount})` : ''}
          </dd>
        </div>
      </dl>
    </li>
  )
}

function EmptyStart({ onLoadSamples }: { onLoadSamples: () => void }) {
  return (
    <section className="empty-start" aria-labelledby="empty-title">
      <FolderIcon width={28} height={28} className="empty-icon" />
      <h2 id="empty-title" className="heading-5">
        아직 등록한 공고가 없습니다
      </h2>
      <p className="body-6 text-muted empty-lead">
        관심 있는 공고를 하나 등록하면 지원 상태와 전형 결과, 이력서 준비와 면접 질문을 공고별로 정리할 수 있습니다.
      </p>
      <ol className="steps">
        <li>
          <span className="step-number caption-3" aria-hidden="true">
            1
          </span>
          <div>
            <p className="title-4">공고 등록</p>
            <p className="caption-2 text-muted">회사명과 직무만 있으면 시작할 수 있습니다.</p>
          </div>
        </li>
        <li>
          <span className="step-number caption-3" aria-hidden="true">
            2
          </span>
          <div>
            <p className="title-4">지원 상태와 전형 결과 기록</p>
            <p className="caption-2 text-muted">서류, 과제, 면접 등 전형마다 대기, 합격, 탈락을 남깁니다.</p>
          </div>
        </li>
        <li>
          <span className="step-number caption-3" aria-hidden="true">
            3
          </span>
          <div>
            <p className="title-4">요건과 경험, 면접 질문 정리</p>
            <p className="caption-2 text-muted">공고 요건에 내 경험을 연결하고 예상 질문과 실제 질문을 모읍니다.</p>
          </div>
        </li>
      </ol>
      <div className="empty-actions">
        <a className="btn btn-primary button-md" href={paths.newPosting}>
          <PlusIcon />
          첫 공고 등록
        </a>
        <button type="button" className="btn btn-secondary button-md" onClick={onLoadSamples}>
          예시 공고로 둘러보기
        </button>
      </div>
      <p className="caption-2 text-muted">
        예시 공고에는 ‘예시’ 표시가 붙고, 직접 등록한 기록과 섞이지 않도록 한 번에 지울 수 있습니다.
      </p>
    </section>
  )
}
