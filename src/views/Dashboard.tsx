import { Link } from '@tanstack/react-router'
import { FolderOpen, Plus, Search, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { ConfirmDelete } from '@/components/confirm-delete'
import { SelectInput, type SelectOption } from '@/components/select-field'
import { DeadlineTag, ResultBadge, SampleBadge, StatusBadge } from '@/components/status-badges'
import { RESULT_TONE } from '@/components/status-tones'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DEFAULT_FILTERS, RESULT_LABEL, RESULT_ORDER, STATUS_HINT, STATUS_LABEL, STATUS_ORDER } from '@/labels'
import { cn } from '@/lib/utils'
import type { ApplicationStatus, ListFilters, Posting, ResultFilter, SortKey } from '@/types'
import { formatDate, getDeadlineInfo, summarizeStages } from '@/utils'

interface DashboardProps {
  postings: Posting[]
  filters: ListFilters
  onFiltersChange: (filters: ListFilters) => void
  onLoadSamples: () => void
  onClearSamples: () => void
}

const SORT_OPTIONS: readonly SelectOption<SortKey>[] = [
  { value: 'deadline', label: '마감일 가까운 순' },
  { value: 'updated', label: '최근 수정한 순' },
  { value: 'company', label: '회사명 가나다순' },
]

const RESULT_OPTIONS: readonly SelectOption<ResultFilter>[] = [
  { value: 'all', label: '모든 결과' },
  { value: 'pending', label: '대기' },
  { value: 'passed', label: '합격' },
  { value: 'failed', label: '탈락' },
  { value: 'none', label: '전형 없음' },
]

const STATUS_DOT: Record<ApplicationStatus, string> = {
  planned: 'bg-planned',
  applied: 'bg-applied',
  closed: 'bg-closed',
}

/** 넓은 화면에서 목록 머리글과 각 행이 같은 열을 쓴다 */
const LIST_COLUMNS =
  'min-[960px]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1.5fr)_minmax(0,1.4fr)] min-[960px]:gap-x-4'

const PRESSABLE =
  'cursor-pointer transition-[border-color,background-color,transform] duration-300 ease-smooth active:scale-[0.98] motion-reduce:active:scale-100'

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
  const resetFilters = () => onFiltersChange({ ...DEFAULT_FILTERS, sort: filters.sort })
  const filtersActive = filters.query.trim() !== '' || filters.status !== 'all' || filters.result !== 'all'

  return (
    <div className="page">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid max-w-[680px] gap-2">
          <h1 id="page-title" className="heading-4" tabIndex={-1}>
            전체 현황
          </h1>
          <p className="body-6 text-muted-foreground">지원 예정, 지원 중, 종료된 공고와 전형 결과를 한곳에서 확인합니다.</p>
        </div>
        <Button asChild>
          <Link to="/postings/new">
            <Plus />
            공고 등록
          </Link>
        </Button>
      </header>

      {sampleCount > 0 && (
        <aside
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-xl border border-dashed border-sample-border bg-sample-soft px-4 py-3 text-sample-fg"
          aria-label="예시 데이터 안내"
        >
          <div className="grid flex-[1_1_280px] gap-0.5">
            <p className="title-4">예시 공고 {sampleCount}건이 함께 표시되고 있습니다</p>
            <p className="caption-2">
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
          <section className="grid gap-4" aria-labelledby="summary-title">
            <SectionHeadingRow id="summary-title" title="상태별 요약">
              숫자를 누르면 목록이 해당 조건으로 걸러집니다.
            </SectionHeadingRow>

            <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-4 min-[900px]:gap-4" role="group" aria-label="지원 상태로 거르기">
              <SummaryCard
                label="전체"
                count={postings.length}
                hint="등록한 모든 공고"
                pressed={filters.status === 'all'}
                onClick={() => update({ status: 'all' })}
              />
              {STATUS_ORDER.map((status) => (
                <SummaryCard
                  key={status}
                  label={STATUS_LABEL[status]}
                  dotClass={STATUS_DOT[status]}
                  count={statusCounts[status]}
                  hint={STATUS_HINT[status]}
                  pressed={filters.status === status}
                  onClick={() => update({ status: filters.status === status ? 'all' : status })}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2" role="group" aria-labelledby="result-strip-label">
              <span id="result-strip-label" className="title-4 mr-2">
                현재 전형 결과
              </span>
              {RESULT_ORDER.map((result) => (
                <ResultChip
                  key={result}
                  toneClass={RESULT_TONE[result]}
                  pressed={filters.result === result}
                  onClick={() => update({ result: filters.result === result ? 'all' : result })}
                  dot
                  label={RESULT_LABEL[result]}
                  count={resultCounts[result]}
                />
              ))}
              {resultCounts.none > 0 && (
                <ResultChip
                  toneClass={RESULT_TONE.none}
                  pressed={filters.result === 'none'}
                  onClick={() => update({ result: filters.result === 'none' ? 'all' : 'none' })}
                  label="전형 없음"
                  count={resultCounts.none}
                />
              )}
            </div>
          </section>

          <section className="grid gap-4" aria-labelledby="list-title">
            <SectionHeadingRow id="list-title" title="공고 목록" hideHintFromScreenReader>
              {visible.length}건 표시 중
            </SectionHeadingRow>

            <div
              className="grid grid-cols-2 gap-2 min-[720px]:grid-cols-[minmax(0,1fr)_160px_180px]"
              role="search"
              aria-label="공고 검색과 정렬"
            >
              <SearchInput value={filters.query} onCommit={(query) => update({ query })} />
              <SelectInput
                aria-label="전형 결과로 거르기"
                value={filters.result}
                options={RESULT_OPTIONS}
                onChange={(result) => update({ result })}
              />
              <SelectInput
                aria-label="정렬"
                value={filters.sort}
                options={SORT_OPTIONS}
                onChange={(sort) => update({ sort })}
              />
            </div>

            {filtersActive && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted py-2 pr-2 pl-4">
                <p className="caption-2 text-muted-foreground">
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
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  <X />
                  조건 초기화
                </Button>
              </div>
            )}

            <p className="sr-only" role="status">
              {filtersActive ? `조건에 맞는 공고 ${visible.length}건` : `공고 ${visible.length}건`}
            </p>

            {visible.length === 0 ? (
              <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed border-input px-6 py-12 text-center">
                <Search className="size-6 text-primary" aria-hidden="true" />
                <p className="title-3">조건에 맞는 공고가 없습니다</p>
                <p className="body-6 text-muted-foreground">검색어를 줄이거나 상태 조건을 풀어 보세요.</p>
                <Button variant="secondary" onClick={resetFilters}>
                  조건 초기화
                </Button>
              </div>
            ) : (
              <>
                <div className={cn('caption-3 hidden px-4 text-muted-foreground min-[960px]:grid', LIST_COLUMNS)} aria-hidden="true">
                  <span>회사와 직무</span>
                  <span>지원 상태</span>
                  <span>현재 전형 결과</span>
                  <span>마감일</span>
                  <span>준비 기록</span>
                </div>
                <ul className="grid gap-2">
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

function SectionHeadingRow({
  id,
  title,
  hideHintFromScreenReader,
  children,
}: {
  id: string
  title: string
  hideHintFromScreenReader?: boolean
  children: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 id={id} className="heading-6">
        {title}
      </h2>
      <p className="caption-2 text-muted-foreground" aria-hidden={hideHintFromScreenReader || undefined}>
        {children}
      </p>
    </div>
  )
}

function SummaryCard({
  label,
  dotClass,
  count,
  hint,
  pressed,
  onClick,
}: {
  label: string
  dotClass?: string
  count: number
  hint: string
  pressed: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'grid content-start gap-1 rounded-2xl border border-border bg-card p-4 text-left hover:border-input hover:bg-surface-hover aria-pressed:border-primary aria-pressed:bg-brand-soft aria-pressed:shadow-[inset_0_0_0_1px_var(--color-primary)]',
        PRESSABLE,
      )}
    >
      <span className="title-4 inline-flex items-center gap-2">
        {dotClass && <span className={cn('size-2 rounded-full', dotClass)} aria-hidden="true" />}
        {label}
      </span>
      <span className="heading-4 inline-flex items-baseline gap-1 tabular-nums">
        {count}
        <span className="caption-2">건</span>
      </span>
      <span className="caption-5 text-muted-foreground">{hint}</span>
    </button>
  )
}

function ResultChip({
  toneClass,
  pressed,
  onClick,
  dot,
  label,
  count,
}: {
  toneClass: string
  pressed: boolean
  onClick: () => void
  dot?: boolean
  label: string
  count: number
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-10 items-center gap-2 rounded-full border border-transparent px-3 py-2 hover:border-current aria-pressed:border-current aria-pressed:shadow-[inset_0_0_0_1px_currentColor]',
        PRESSABLE,
        toneClass,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
      <span className="body-5">{label}</span>
      <span className="body-4">{count}건</span>
    </button>
  )
}

/**
 * 검색어는 입력하는 동안 화면 안에서 먼저 바꾸고, 잠시 멈추면 URL에 반영한다.
 * URL이 바뀔 때마다 입력 칸을 다시 그리지 않아 한글 조합 입력이 끊기지 않는다.
 */
function SearchInput({ value, onCommit }: { value: string; onCommit: (value: string) => void }) {
  const id = useId()
  const [draft, setDraft] = useState(value)
  const timer = useRef<number | undefined>(undefined)

  // 조건 초기화나 뒤로 가기처럼 바깥에서 검색어가 바뀐 경우에만 입력 칸을 맞춘다.
  useEffect(() => {
    if (timer.current === undefined) setDraft(value)
  }, [value])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <div className="relative col-span-full min-[720px]:col-auto">
      <label className="sr-only" htmlFor={id}>
        회사명이나 직무로 검색
      </label>
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        id={id}
        type="search"
        className="pl-10"
        placeholder="회사명이나 직무로 검색"
        autoComplete="off"
        value={draft}
        onChange={(event) => {
          const next = event.target.value
          setDraft(next)
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(() => {
            timer.current = undefined
            onCommit(next)
          }, 250)
        }}
      />
    </div>
  )
}

function PostingRow({ posting }: { posting: Posting }) {
  const summary = summarizeStages(posting.stages)
  const deadline = getDeadlineInfo(posting.deadline)
  const interviewQuestionCount = posting.interviews.reduce((sum, round) => sum + round.questions.length, 0)

  return (
    <li
      className={cn(
        'relative grid gap-3 rounded-xl border border-border bg-card p-4 transition-colors duration-300 ease-smooth hover:border-input hover:bg-surface-hover min-[960px]:items-center',
        LIST_COLUMNS,
      )}
    >
      <div className="grid min-w-0 gap-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/postings/$postingId"
            params={{ postingId: posting.id }}
            className="title-3 text-foreground no-underline underline-offset-3 after:absolute after:inset-0 after:rounded-xl hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
          >
            {posting.company}
            <span className="sr-only">
              {' '}
              {posting.role} 상세 보기{posting.isSample ? ' (예시 데이터)' : ''}
            </span>
          </Link>
          {posting.isSample && <SampleBadge />}
        </div>
        <p className="body-6 text-muted-foreground">{posting.role}</p>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 min-[960px]:col-[2/-1] min-[960px]:grid-cols-subgrid min-[960px]:items-center">
        <RowCell label="지원 상태">
          <StatusBadge status={posting.status} />
        </RowCell>
        <RowCell label="현재 전형 결과" className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {summary.stage && <span className="body-6">{summary.stage.name}</span>}
          <ResultBadge result={summary.result} />
        </RowCell>
        <RowCell label="마감일" className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {posting.deadline ? (
            <>
              <span className="body-6">{formatDate(posting.deadline)}</span>
              <DeadlineTag info={deadline} />
            </>
          ) : (
            <span className="body-6 text-muted-foreground">마감일 없음</span>
          )}
        </RowCell>
        <RowCell label="준비 기록" className="caption-2 text-muted-foreground">
          요건 {posting.requirements.length} · 예상 질문 {posting.expectedQuestions.length} · 면접 {posting.interviews.length}회
          {interviewQuestionCount > 0 ? `(질문 ${interviewQuestionCount})` : ''}
        </RowCell>
      </dl>
    </li>
  )
}

function RowCell({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-0.5">
      <dt className="caption-4 text-muted-foreground min-[960px]:sr-only">{label}</dt>
      <dd className={className}>{children}</dd>
    </div>
  )
}

const STEPS = [
  { title: '공고 등록', body: '회사명과 직무만 있으면 시작할 수 있습니다.' },
  { title: '지원 상태와 전형 결과 기록', body: '서류, 과제, 면접 등 전형마다 대기, 합격, 탈락을 남깁니다.' },
  { title: '요건과 경험, 면접 질문 정리', body: '공고 요건에 내 경험을 연결하고 예상 질문과 실제 질문을 모읍니다.' },
]

function EmptyStart({ onLoadSamples }: { onLoadSamples: () => void }) {
  return (
    <section
      className="grid justify-items-center gap-4 rounded-2xl border border-border bg-card px-6 py-12 text-center"
      aria-labelledby="empty-title"
    >
      <FolderOpen className="size-7 text-primary" aria-hidden="true" />
      <h2 id="empty-title" className="heading-5">
        아직 등록한 공고가 없습니다
      </h2>
      <p className="body-6 max-w-[520px] text-muted-foreground">
        관심 있는 공고를 하나 등록하면 지원 상태와 전형 결과, 이력서 준비와 면접 질문을 공고별로 정리할 수 있습니다.
      </p>
      <ol className="my-2 grid w-full max-w-[880px] gap-3 text-left min-[760px]:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex gap-3 rounded-xl bg-muted p-4">
            <span
              className="caption-3 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <div className="grid gap-0.5">
              <p className="title-4">{step.title}</p>
              <p className="caption-2 text-muted-foreground">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link to="/postings/new">
            <Plus />
            첫 공고 등록
          </Link>
        </Button>
        <Button variant="secondary" onClick={onLoadSamples}>
          예시 공고로 둘러보기
        </Button>
      </div>
      <p className="caption-2 text-muted-foreground">
        예시 공고에는 ‘예시’ 표시가 붙고, 직접 등록한 기록과 섞이지 않도록 한 번에 지울 수 있습니다.
      </p>
    </section>
  )
}
