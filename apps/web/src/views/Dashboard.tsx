import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import { Link } from '@tanstack/react-router'
import { ArrowDown, ArrowRight, ArrowUp, ChevronDown, ChevronUp, Ellipsis, GripVertical, Search, X } from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { ConfirmDelete } from '@/components/confirm-delete'
import { SelectInput, type SelectOption } from '@/components/select-field'
import { DeadlineTag, SampleBadge, StageProgress } from '@/components/status-badges'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { DEFAULT_FILTERS, STATUS_LABEL, STATUS_ORDER } from '@/labels'
import { cn } from '@/lib/utils'
import { isClosedColumnCollapsed, type ClosedColumnFold } from '@/store/ui'
import type { PostingFormValues } from '@/data/schemas'
import type { ApplicationStatus, ListFilters, Posting, ResultFilter, SortKey } from '@/types'
import { formatDate, getDeadlineInfo, isBeforeApplication, matchesListFilters } from '@/utils'
import { NewPostingSheet } from './dashboard/NewPostingSheet'
import { UpcomingSummary } from './dashboard/UpcomingSummary'

interface DashboardProps {
  postings: Posting[]
  filters: ListFilters
  onFiltersChange: (filters: ListFilters) => void
  /** 지원 상태만 바꾼다. 전형과 결과는 그대로 둔다. */
  onMoveStatus: (posting: Posting, status: ApplicationStatus) => void
  onReorder: (postingIds: readonly string[], previousIds: readonly string[]) => void
  /** 방금 등록해 잠깐 강조할 공고 */
  highlightId?: string | null
  onHighlightEnd?: () => void
  /** 종료 열을 접은 기록. null이면 펼친 상태. 공고 데이터는 바꾸지 않는 화면 상태다. */
  closedFold: ClosedColumnFold | null
  onClosedFoldChange: (fold: ClosedColumnFold | null) => void
  onLoadSamples: () => void
  onClearSamples: () => void
  /** 등록 드로어에서 저장. 강조·토스트·조건 초기화 같은 후처리는 라우트가 맡는다. */
  onCreatePosting: (values: PostingFormValues) => void
}

const SORT_OPTIONS: readonly SelectOption<SortKey>[] = [
  { value: 'manual', label: '직접 정렬' },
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

const MOVE_LABEL: Record<ApplicationStatus, string> = {
  planned: '지원 예정으로 옮기기',
  applied: '지원 중으로 옮기기',
  closed: '종료로 옮기기',
}

const COLUMN_EMPTY: Record<ApplicationStatus, string> = {
  planned: '지원할 공고를 등록하면 여기에 모입니다.',
  applied: '지원서를 낸 공고를 이 열로 옮기세요.',
  closed: '마무리된 공고가 여기에 모입니다.',
}

/** 공고가 하나도 없을 때 세 지원 상태가 무엇을 모으는지 한 줄씩 알려 준다. */
const STATUS_GUIDE: Record<ApplicationStatus, string> = {
  planned: '지원할 공고와 마감일을 모아 둡니다.',
  applied: '지원서를 낸 공고의 현재 전형과 면접 일정을 봅니다.',
  closed: '전형이 끝난 공고를 결과 기록과 함께 남깁니다.',
}

function deadlineSortValue(posting: Posting): [number, number] {
  const info = getDeadlineInfo(posting.deadline)
  if (info.days === null) return [2, 0]
  if (info.days >= 0) return [0, info.days]
  return [1, -info.days]
}

function sortPostings(list: Posting[], sort: SortKey): Posting[] {
  if (sort === 'manual') return list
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

/** 같은 열에서는 카드가 목표이고, 다른 열에서는 열 전체가 목표다. */
const boardCollision: CollisionDetection = (args) => {
  const within = pointerWithin(args)
  const column = within.find(({ id }) => isStatus(id))
  if (!column) return rectIntersection(args).filter(({ id }) => isStatus(id))
  if (column.id === args.active.data.current?.status) {
    const card = within.find(({ id }) => id !== args.active.id && !isStatus(id))
    if (card) return [card]
  }
  return [column]
}

function isStatus(value: UniqueIdentifier | undefined): value is ApplicationStatus {
  return STATUS_ORDER.includes(value as ApplicationStatus)
}

/** 종료 열 접기와 비교할 조건. 정렬은 보이는 공고를 바꾸지 않으므로 뺀다. */
function foldFilterKey(filters: ListFilters): string {
  return JSON.stringify([filters.query.trim(), filters.status, filters.result])
}

/**
 * 스크롤로 데려온 공고 행이 가리지 않도록 둔 여백.
 * 세로 목록과 3열 보드 모두 앱 바(아래 끝 70px)와 그 아래 고정되는 열 제목(56px) 아래로 온다.
 */
const SCROLL_MARGIN = 'scroll-mt-32'

export function Dashboard({
  postings,
  filters,
  onFiltersChange,
  onMoveStatus,
  onReorder,
  highlightId = null,
  onHighlightEnd,
  closedFold,
  onClosedFoldChange,
  onLoadSamples,
  onClearSamples,
  onCreatePosting,
}: DashboardProps) {
  const isEmpty = postings.length === 0
  const sampleCount = postings.filter((posting) => posting.isSample).length
  const [activeId, setActiveId] = useState<string | null>(null)
  /** 메뉴로 옮긴 뒤 새 열에서 다시 포커스를 줄 카드 */
  const pendingFocus = useRef<string | null>(null)

  const statusCounts = useMemo(() => {
    const counts = { planned: 0, applied: 0, closed: 0 }
    for (const posting of postings) counts[posting.status] += 1
    return counts
  }, [postings])

  /** 검색어와 결과 조건을 적용한 목록. 지원 상태 조건은 열 단위로 따로 적용한다. */
  const matched = useMemo(() => {
    const conditions = { ...filters, status: 'all' as const }
    return sortPostings(postings.filter((posting) => matchesListFilters(posting, conditions)), filters.sort)
  }, [postings, filters])

  const columns = useMemo(() => {
    const groups: Record<ApplicationStatus, Posting[]> = { planned: [], applied: [], closed: [] }
    for (const posting of matched) groups[posting.status].push(posting)
    return groups
  }, [matched])

  const visibleCount =
    filters.status === 'all' ? matched.length : matched.filter((posting) => posting.status === filters.status).length

  const update = (patch: Partial<ListFilters>) => onFiltersChange({ ...filters, ...patch })
  const resetFilters = () => onFiltersChange({ ...DEFAULT_FILTERS, sort: filters.sort })
  // 공고가 하나도 없으면 주소에 남은 조건이 가릴 것이 없으므로 보드는 조건 없이 그린다.
  // 조건은 주소에 그대로 두어, 공고가 생긴 뒤에는 원래대로 적용된다.
  const boardFilters = isEmpty ? DEFAULT_FILTERS : filters
  const queryActive = boardFilters.query.trim() !== '' || boardFilters.result !== 'all'
  const filtersActive = queryActive || boardFilters.status !== 'all'
  const hiddenByStatus = (status: ApplicationStatus) => boardFilters.status !== 'all' && boardFilters.status !== status
  /** 열 제목과 바로 가기에 같이 보여 줄 건수 */
  const columnCount = (status: ApplicationStatus) => hiddenByStatus(status) ? statusCounts[status] : columns[status].length
  /** 검색·상태·결과 조건에 맞는 공고가 하나도 없다. 위쪽 안내 하나로 알리고 열마다 같은 안내를 되풀이하지 않는다. */
  const noResults = filtersActive && visibleCount === 0

  /* 종료 열 접기. 새로 종료된 공고나 다른 조건으로 찾은 결과는 접힌 열에 가리지 않는다(isClosedColumnCollapsed). */
  const closedIds = useMemo(() => postings.filter(({ status }) => status === 'closed').map(({ id }) => id), [postings])
  const filterKey = foldFilterKey(boardFilters)
  const closedCollapsed = isClosedColumnCollapsed(closedFold, {
    closedIds,
    filterKey,
    filtersActive,
    matchedClosed: columns.closed.length,
  })
  const toggleClosed = () => onClosedFoldChange(closedCollapsed ? null : { closedIds, filterKey })

  /**
   * 좁은 화면의 상태 바로 가기. 세로 목록이 길 때 다른 상태 구역의 제목으로 옮겨 포커스를 준다.
   * 지원 상태 조건으로 한 구역만 보거나 조건에 맞는 공고가 없으면 옮겨 갈 곳이 없으므로 두지 않는다.
   */
  const canJump = boardFilters.status === 'all' && !noResults
  const jumpTo = (status: ApplicationStatus) => {
    const heading = document.getElementById(`column-${status}`)
    if (!heading) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    heading.closest('section')?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
    heading.focus({ preventScroll: true })
  }

  /* 메뉴로 옮긴 카드는 다른 열에서 새로 그려지므로, 그려진 뒤 그 카드의 메뉴 버튼으로 포커스를 옮긴다. */
  useEffect(() => {
    const id = pendingFocus.current
    if (!id) return
    pendingFocus.current = null
    window.setTimeout(() => {
      const target = document.getElementById(`card-menu-${id}`) ?? document.getElementById('page-title')
      target?.focus()
    }, 0)
  }, [postings])

  /* 방금 등록한 공고를 보이는 곳으로 가져오고, 잠시 뒤 강조를 끈다. */
  useEffect(() => {
    if (!highlightId) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const scrollTimer = window.setTimeout(() => {
      document
        .getElementById(`posting-card-${highlightId}`)
        ?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
    }, 50)
    const endTimer = window.setTimeout(() => onHighlightEnd?.(), 2400)
    return () => {
      window.clearTimeout(scrollTimer)
      window.clearTimeout(endTimer)
    }
  }, [highlightId, onHighlightEnd])

  const moveFromMenu = (posting: Posting, status: ApplicationStatus) => {
    pendingFocus.current = posting.id
    onMoveStatus(posting, status)
  }

  const reorderWithinColumn = (posting: Posting, targetIndex: number) => {
    const column = columns[posting.status]
    const currentIndex = column.findIndex(({ id }) => id === posting.id)
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= column.length || targetIndex === currentIndex) return

    const moved = arrayMove(column, currentIndex, targetIndex)
    const visibleIds = new Set(column.map(({ id }) => id))
    let index = 0
    // 필터로 숨긴 공고의 자리는 유지하고, 직접 정렬로 전환될 때 다른 열의 표시 순서도 보존한다.
    const currentOrder = sortPostings(postings, filters.sort)
    const orderedIds = currentOrder.map(({ id }) => visibleIds.has(id) ? moved[index++].id : id)
    onReorder(orderedIds, currentOrder.map(({ id }) => id))
    if (filters.sort !== 'manual') update({ sort: 'manual' })
  }

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))
  const activePosting = activeId ? postings.find((posting) => posting.id === activeId) : undefined

  const handleDragStart = ({ active }: DragStartEvent) => setActiveId(String(active.id))
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null)
    const posting = postings.find((item) => item.id === active.id)
    if (!posting || !over) return
    if (isStatus(over.id)) {
      if (over.id !== posting.status) onMoveStatus(posting, over.id)
      return
    }
    reorderWithinColumn(posting, columns[posting.status].findIndex(({ id }) => id === over.id))
  }

  const nameOf = (id: UniqueIdentifier) => postings.find((posting) => posting.id === id)?.company ?? '공고'
  const announcements: Announcements = {
    onDragStart: ({ active }) => `${nameOf(active.id)} 공고를 들었습니다.`,
    onDragOver: ({ active, over }) =>
      isStatus(over?.id) ? `${nameOf(active.id)} 공고가 ${STATUS_LABEL[over.id]} 열 위에 있습니다.` : over ? `${nameOf(over.id)} 공고 위에 있습니다.` : '놓을 수 있는 열 밖에 있습니다.',
    onDragEnd: ({ active, over }) =>
      isStatus(over?.id) ? `${nameOf(active.id)} 공고를 ${STATUS_LABEL[over.id]} 열에 놓았습니다.` : over ? '공고 순서를 바꿨습니다.' : '옮기지 않았습니다.',
    onDragCancel: ({ active }) => `${nameOf(active.id)} 공고 옮기기를 취소했습니다.`,
  }

  return (
    <div className="page">
      {/*
        머리말: 화면 이름과 주요 버튼 하나. 소개 문구는 두지 않는다.
        임박 일정은 검색·결과 조건과 상관없이 전체 공고 기준이라 보드의 도구 줄이 아닌 머리말에 둔다. 일정이 없으면 그리지 않는다.
      */}
      <header className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h1 id="page-title" className="heading-4" tabIndex={-1}>지원 현황</h1>
          <NewPostingSheet onSubmit={onCreatePosting} />
        </div>
        <UpcomingSummary postings={postings} />
      </header>

      <p className="sr-only" role="status">
        {filtersActive ? `조건에 맞는 공고 ${visibleCount}건` : `공고 ${visibleCount}건`}
      </p>

      {isEmpty ? (
        <StartGuide onLoadSamples={onLoadSamples} />
      ) : (
        <section className="grid gap-4" aria-labelledby="list-title">
          <h2 id="list-title" className="sr-only">공고 목록</h2>

          {/* 도구 줄: 상자로 감싸지 않고 보드 바로 위에 한 줄로 둔다. 좁은 화면에서는 검색이 한 줄을 차지한다. */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <SearchInput value={filters.query} onCommit={(query) => update({ query })} className="w-full sm:w-72" />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1" role="group" aria-label="보조 조건과 정렬">
              <LightSelect label="전형 결과" value={filters.result} options={RESULT_OPTIONS} onChange={(result) => update({ result })} />
              <LightSelect label="정렬" value={filters.sort} options={SORT_OPTIONS} onChange={(sort) => update({ sort })} />
              {filters.status !== 'all' && (
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label={`지원 상태 조건 ‘${STATUS_LABEL[filters.status]}’ 해제`}
                  onClick={() => update({ status: 'all' })}
                >
                  {STATUS_LABEL[filters.status]}만 보는 중
                  <X />
                </Button>
              )}
              {/* 결과가 하나도 없으면 보드 위 안내가 초기화 버튼을 하나만 갖는다. */}
              {filtersActive && !noResults && (
                <Button variant="ghost" size="sm" onClick={resetFilters}>조건 초기화</Button>
              )}
            </div>
            {sampleCount > 0 && (
              <div className="flex flex-wrap items-center gap-x-1 gap-y-1 sm:ml-auto">
                <p className="caption-2 text-muted-foreground">예시 공고 {sampleCount}건 포함</p>
                <ConfirmDelete target={`예시 공고 ${sampleCount}건`} label="예시 지우기" onConfirm={onClearSamples} />
              </div>
            )}
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={boardCollision}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={() => setActiveId(null)}
            accessibility={{
              announcements,
              screenReaderInstructions: {
                draggable: '키보드에서는 카드 메뉴로 같은 열에서 순서를 바꾸거나 다른 열로 옮길 수 있습니다.',
              },
            }}
          >
            {/*
              보드: 공고 상세처럼 흰 면 한 장에 담고, 세 열과 공고 행은 가는 구분선으로만 나눈다.
              넓은 화면은 3열, 좁은 화면은 같은 순서의 세로 목록이다.
              열 제목이 화면 위에 붙어 있어야 하므로 overflow-hidden 대신 overflow-clip으로 모서리만 자른다.
            */}
            <div className="overflow-clip rounded-2xl border border-border bg-card">
              {/* 조건에 맞는 공고가 없어도 세 열은 그대로 두고, 이 안내 하나에서 조건을 풀 수 있게 한다. */}
              {noResults && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-4 py-3">
                  <p className="body-6 min-w-0 flex-1 text-muted-foreground">조건에 맞는 공고가 없습니다.</p>
                  <Button variant="secondary" size="sm" onClick={resetFilters}>조건 초기화</Button>
                </div>
              )}
              <div className="grid divide-y divide-border lg:grid-cols-3 lg:divide-x lg:divide-y-0">
                {STATUS_ORDER.map((status) => (
                  <StatusColumn
                    key={status}
                    status={status}
                    postings={columns[status]}
                    count={columnCount(status)}
                    total={statusCounts[status]}
                    filtered={queryActive}
                    hiddenByStatus={hiddenByStatus(status)}
                    noResults={noResults}
                    fold={status === 'closed' && statusCounts.closed > 0 ? { collapsed: closedCollapsed, onToggle: toggleClosed } : undefined}
                    dragSource={activePosting?.status ?? null}
                    activeId={activeId}
                    highlightId={highlightId}
                    onJump={canJump ? jumpTo : undefined}
                    onMove={moveFromMenu}
                    onReorder={(posting, index) => {
                      pendingFocus.current = posting.id
                      reorderWithinColumn(posting, index)
                    }}
                  />
                ))}
              </div>
            </div>
            {/* 열을 옮기면 카드가 새로 그려지므로 놓는 순간 미리보기를 내린다. */}
            <DragOverlay dropAnimation={null}>
              {activePosting ? (
                <div className="cursor-grabbing rounded-xl border border-ink bg-card px-4 py-3 shadow-lg">
                  <CardSummary posting={activePosting} />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </section>
      )}
    </div>
  )
}

/** 보조 조건은 테두리 없는 작은 선택 상자로 둔다. 보이는 이름과 접근 가능한 이름을 같게 한다. */
function LightSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: readonly SelectOption<T>[]
  onChange: (value: T) => void
}) {
  return (
    <div className="flex items-center gap-1">
      <span className="caption-4 text-muted-foreground" aria-hidden="true">{label}</span>
      <SelectInput
        aria-label={label}
        value={value}
        options={options}
        onChange={onChange}
        className="w-auto border-transparent bg-transparent px-2 shadow-none hover:bg-muted"
      />
    </div>
  )
}

function StatusColumn({
  status,
  postings,
  count,
  total,
  filtered,
  hiddenByStatus,
  noResults,
  fold,
  dragSource,
  activeId,
  highlightId,
  onJump,
  onMove,
  onReorder,
}: {
  status: ApplicationStatus
  postings: Posting[]
  /** 제목에 보여 줄 건수 */
  count: number
  total: number
  filtered: boolean
  hiddenByStatus: boolean
  /** 보드 전체에 조건에 맞는 공고가 없음. 안내는 보드 위에 하나만 두고 열에서는 되풀이하지 않는다. */
  noResults: boolean
  /** 접고 펼칠 수 있는 열(종료)일 때만 준다 */
  fold?: { collapsed: boolean; onToggle: () => void }
  dragSource: ApplicationStatus | null
  activeId: string | null
  highlightId: string | null
  /** 좁은 화면에서 다른 상태 구역으로 옮겨 가기. 없으면 바로 가기를 그리지 않는다. */
  onJump?: (status: ApplicationStatus) => void
  onMove: (posting: Posting, status: ApplicationStatus) => void
  onReorder: (posting: Posting, index: number) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status })
  const headingId = `column-${status}`
  const listId = `column-list-${status}`
  const isTarget = dragSource !== null && dragSource !== status
  const isActiveTarget = isTarget && isOver
  // 조건 때문에 이 열에 보일 공고가 없으면 접을 것도 없으므로 접기 버튼과 접힘 안내를 두지 않는다.
  const canFold = fold !== undefined && !hiddenByStatus && !(count === 0 && (filtered || noResults))
  // 접어도 열 자체는 놓을 수 있는 영역으로 남는다. 카드 목록만 그리지 않는다.
  const collapsed = canFold && fold.collapsed
  const shown = hiddenByStatus ? [] : postings
  const sourceIndex = shown.findIndex(({ id }) => id === activeId)
  /* 끌어 놓을 자리의 점선 상자. 끄는 동안에만 보인다. */
  const placeholder = cn(
    'caption-2 m-3 rounded-lg border border-dashed border-input px-3 py-4 text-muted-foreground',
    isActiveTarget && 'border-ink text-foreground',
  )
  /* 장식 없는 한 줄 안내: 빈 열, 조건 때문에 비어 보이는 열, 접은 열 */
  const note = 'caption-2 px-4 py-4 text-muted-foreground'
  /*
   * 빈 열의 안내. 조건 때문에 비어 보이는 열은 그 까닭을 알리고, 보드 전체가 0건이면 보드 위 안내 하나로 충분하다.
   */
  const emptyNote = hiddenByStatus
    ? '지원 상태 조건으로 숨겼습니다.'
    : noResults
      ? null
      : filtered
        ? '조건에 맞는 공고가 없습니다.'
        : COLUMN_EMPTY[status]

  return (
    <section
      ref={setNodeRef}
      aria-labelledby={headingId}
      className={cn(
        // 놓을 자리 표시는 열 전체의 옅은 라임 면이다. 짧은 보드에서도 놓을 곳이 넉넉하도록 넓은 화면의 열 높이를 잡아 둔다.
        // 바로 가기로 옮겨 오면 구역의 윗변이 앱 바 바로 아래, 곧 제목 줄이 고정되는 자리(top-18, 72px)에 온다.
        // 문서 전체에 scroll-padding-top 96px이 있으므로 그만큼을 24px 덜어 낸다(96 − 24 = 72).
        'flex -scroll-mt-6 flex-col bg-card transition-colors duration-300 ease-smooth',
        !noResults && 'lg:min-h-64',
        // 옅은 라임 면 위에서는 테두리 없는 라임 계열 배지(서류 합격·면접)가 면에 묻히므로, 그 배지에만 올리브 테두리를 준다.
        isActiveTarget && 'bg-brand-soft [&_[data-slot=badge].border-transparent]:border-lime-text/40',
      )}
    >
      {/*
        열 제목 줄: 이름, 건수, (종료 열) 접기 버튼. 목록이 길어도 앱 바(아래 끝 70px) 바로 아래에 붙어 있다.
        열(section) 안에서만 붙으므로 열 끝에 닿으면 함께 올라간다. 배경은 열의 현재 면(놓을 자리 표시 포함)을 이어받는다.
        세 열의 제목 줄은 접기 버튼(40px)이 있든 없든 같은 높이(위아래 8px 포함 56px)라 첫 행의 위치가 열마다 같다.
        아래 구분선은 높이에 더하지 않도록 after로 그린다.
        좁은 화면에서는 바깥 바탕색 띠로 세 상태의 구역을 나누고, 넓은 화면에서는 제목을 공고 행의 회사명과 같은 세로줄에 맞춘다
        (행 왼쪽 여백 8px + 손잡이 + 간격 8px).
      */}
      <div className="sticky top-18 z-10 flex min-h-14 items-center justify-between gap-2 bg-background py-2 pr-2 pl-4 after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border lg:bg-inherit lg:pl-12 lg:pointer-fine:pl-10">
        <h2 id={headingId} tabIndex={-1} className="title-3 flex min-w-0 flex-wrap items-baseline gap-x-2">
          {STATUS_LABEL[status]}
          <span className="caption-2 text-muted-foreground tabular-nums">
            {count}
            <span className="sr-only">건</span>
            {filtered && !hiddenByStatus && postings.length !== total && (
              <>
                <span aria-hidden="true"> / </span>
                <span className="sr-only">, </span>
                전체 {total}건
              </>
            )}
          </span>
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          {onJump && <ColumnJump current={status} onJump={onJump} />}
          {isActiveTarget && (
            <span className="caption-3 hidden items-center gap-1 text-foreground lg:inline-flex" aria-hidden="true">
              <ArrowRight className="size-3.5" />
              여기에 놓기
            </span>
          )}
          {canFold && (
            <Button
              variant="ghost"
              size="sm"
              className="px-2"
              aria-expanded={!collapsed}
              aria-controls={listId}
              onClick={fold.onToggle}
            >
              {collapsed ? <ChevronDown /> : <ChevronUp />}
              <span className="sr-only">{STATUS_LABEL[status]} 공고 </span>
              {collapsed ? '펼치기' : '접기'}
            </Button>
          )}
        </div>
      </div>

      {collapsed && (
        isTarget ? (
          <p className={placeholder}>여기에 놓으면 {STATUS_LABEL[status]} 상태가 되고 목록을 펼칩니다.</p>
        ) : (
          <p className={note}>공고 {count}건을 접어 두었습니다.</p>
        )
      )}

      {/* 접은 동안에도 aria-controls가 가리킬 수 있도록 목록 자리는 남겨 둔다. */}
      <div id={listId} hidden={collapsed}>
        {collapsed ? null : shown.length === 0 ? (
          isTarget && !hiddenByStatus ? (
            <p className={placeholder}>여기에 놓으면 {STATUS_LABEL[status]} 상태가 됩니다.</p>
          ) : emptyNote ? (
            <p className={note}>{emptyNote}</p>
          ) : null
        ) : (
          <ul className="divide-y divide-border">
            {shown.map((posting, index) => (
              <PostingCard
                key={posting.id}
                posting={posting}
                highlighted={posting.id === highlightId}
                onMove={onMove}
                moveUp={index > 0 ? () => onReorder(posting, index - 1) : undefined}
                moveDown={index < shown.length - 1 ? () => onReorder(posting, index + 1) : undefined}
                insertAt={sourceIndex >= 0 && sourceIndex !== index ? (sourceIndex < index ? 'after' : 'before') : undefined}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

/**
 * 좁은 화면의 상태 바로 가기. 각 구역의 고정 제목 줄 오른쪽에 나머지 두 상태로 가는 작은 글자 버튼만 둔다.
 * 건수와 상태 이름은 제목이 이미 보여 주므로 따로 상자를 만들어 되풀이하지 않는다. 넓은 화면은 세 열이 한눈에 보이므로 감춘다.
 */
function ColumnJump({ current, onJump }: { current: ApplicationStatus; onJump: (status: ApplicationStatus) => void }) {
  const currentIndex = STATUS_ORDER.indexOf(current)
  return (
    <div role="group" aria-label="다른 지원 상태로 이동" className="flex items-center lg:hidden">
      {STATUS_ORDER.map((status, index) =>
        status === current ? null : (
          <Button
            key={status}
            variant="ghost"
            size="sm"
            className="caption-3 gap-0.5 px-2"
            onClick={() => onJump(status)}
          >
            {STATUS_LABEL[status]}
            <span className="sr-only"> 목록으로 이동</span>
            {index < currentIndex ? <ArrowUp className="size-3.5" aria-hidden="true" /> : <ArrowDown className="size-3.5" aria-hidden="true" />}
          </Button>
        ),
      )}
    </div>
  )
}

function PostingCard({
  posting,
  highlighted = false,
  onMove,
  moveUp,
  moveDown,
  insertAt,
}: {
  posting: Posting
  highlighted?: boolean
  onMove: (posting: Posting, status: ApplicationStatus) => void
  moveUp?: () => void
  moveDown?: () => void
  insertAt?: 'before' | 'after'
}) {
  const { setNodeRef: setDraggableRef, setActivatorNodeRef, listeners, isDragging } = useDraggable({
    id: posting.id,
    data: { status: posting.status },
  })
  const { setNodeRef: setDroppableRef, isOver } = useDroppable({ id: posting.id })
  const setNodeRef = useCallback((node: HTMLLIElement | null) => {
    setDraggableRef(node)
    setDroppableRef(node)
  }, [setDraggableRef, setDroppableRef])

  return (
    <li
      ref={setNodeRef}
      id={`posting-card-${posting.id}`}
      onPointerDown={(event) => {
        const target = event.target
        if (!(target instanceof Element) || !event.currentTarget.contains(target)) return
        if (target.closest('button') || !window.matchMedia('(min-width: 64rem)').matches) return
        if (event.pointerType === 'touch' && !target.closest('[data-drag-handle]')) return
        listeners?.onPointerDown?.(event)
      }}
      className={cn(
        SCROLL_MARGIN,
        // 공고 한 건은 상자 없는 행이다. 행 사이는 목록의 가는 구분선이 나누고, hover는 옅은 무채색 면으로만 표시한다.
        'group/card relative flex items-start gap-2 py-3 pr-2 pl-4 transition-[color,background-color,box-shadow] duration-300 ease-smooth hover:bg-surface-hover lg:cursor-grab lg:pl-2',
        isDragging && 'opacity-40',
        // 방금 등록한 공고: 잉크 2px 테두리로 잠깐 강조한다. 행이 보드의 둥근 모서리(16px)에 닿아도 잘리지 않도록
        // 행 가장자리에서 4px 안쪽에 12px 모서리로 그린다(16 − 4).
        highlighted && 'after:pointer-events-none after:absolute after:inset-1 after:rounded-xl after:ring-2 after:ring-ink',
        // 같은 열에서 순서를 바꿀 때 놓일 자리: 행의 위나 아래 경계에 잉크 2px 선
        isOver && insertAt === 'before' && 'lg:before:absolute lg:before:inset-x-0 lg:before:top-0 lg:before:h-0.5 lg:before:bg-ink',
        isOver && insertAt === 'after' && 'lg:before:absolute lg:before:inset-x-0 lg:before:bottom-0 lg:before:h-0.5 lg:before:bg-ink',
      )}
    >
      {/*
        넓은 화면의 포인터 드래그 손잡이. 키보드와 좁은 화면은 오른쪽 메뉴로 같은 이동을 한다.
        마우스처럼 정밀한 포인터에서는 24px로 줄이고 옅은 회색으로 늘 보이다가, 카드에 올리거나 포커스가 있으면 진해진다.
        터치 위주의 넓은 화면(태블릿)은 손잡이로만 끌 수 있으므로 32px과 기본 대비를 유지한다.
      */}
      <span
        ref={setActivatorNodeRef}
        data-drag-handle=""
        aria-hidden="true"
        title="끌어서 다른 지원 상태로 옮기기"
        className="relative z-10 hidden size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted-foreground transition-[color,background-color] duration-300 ease-smooth hover:bg-muted hover:text-foreground active:cursor-grabbing lg:inline-flex lg:pointer-fine:size-6 lg:pointer-fine:text-line-strong lg:group-hover/card:text-muted-foreground lg:group-focus-within/card:text-muted-foreground"
      >
        <GripVertical className="size-4" />
      </span>

      <CardSummary posting={posting} linked justAdded={highlighted} />

      <CardMenu posting={posting} onMove={onMove} moveUp={moveUp} moveDown={moveDown} />
    </li>
  )
}

/** 공고 행의 본문. 끌고 있는 미리보기에서는 링크 없이 같은 내용을 보여 준다. */
function CardSummary({
  posting,
  linked,
  justAdded,
}: {
  posting: Posting
  linked?: boolean
  justAdded?: boolean
}) {
  const deadline = getDeadlineInfo(posting.deadline)
  // 지원 예정 카드는 마감일을 늘 보여 준다. 아직 지원하기 전이면 기본 전형의 ‘대기’는 결과 대기가 아니므로 감춘다.
  const showDeadline = posting.status === 'planned'
  const showProgress = !isBeforeApplication(posting)
  const urgent = deadline.tone === 'soon' || deadline.tone === 'today' || deadline.tone === 'past'

  return (
    <div className="grid min-w-0 flex-1 gap-1">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {linked ? (
          /*
           * 행 전체가 링크 영역(after:inset-0)이다. 포커스 테두리는 잉크 2px.
           * 보드가 모서리를 잘라내므로(overflow-clip) 행 안쪽에 그린다: 가장자리에서 2px 띄우고 2px 두께(-outline-offset-4).
           */
          <Link
            to="/postings/$postingId"
            params={{ postingId: posting.id }}
            draggable={false}
            className="body-1 min-w-0 text-foreground no-underline wrap-break-word underline-offset-3 after:absolute after:inset-0 after:rounded-lg hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-ring lg:cursor-grab"
          >
            {posting.company}
            <span className="sr-only">
              {' '}
              {posting.role} 상세 보기{posting.isSample ? ' (예시 데이터)' : ''}
            </span>
          </Link>
        ) : (
          <span className="body-1 min-w-0 text-foreground wrap-break-word">{posting.company}</span>
        )}
        {posting.isSample && <SampleBadge />}
        {justAdded && <span className="caption-3 rounded-full bg-ink px-2 py-0.5 text-surface">방금 등록</span>}
      </div>
      <p className="body-6 text-muted-foreground wrap-break-word">{posting.role}</p>

      {/*
        읽는 순서: 회사명 → 직무명 → 현재 전형과 결과 → 지원 예정의 마감.
        지원 전 카드(지원 예정, 합격·탈락 기록 없음)는 전형 요약 없이 마감 줄만 둔다.
      */}
      {showProgress && <StageProgress posting={posting} variant="card" className="pt-1" />}

      {showDeadline && (
        <p className={cn('caption-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground', !showProgress && 'pt-1')}>
          {deadline.tone === 'none' ? (
            <span>마감일 없음</span>
          ) : (
            <>
              <span>마감 {formatDate(posting.deadline)}</span>
              {urgent && <DeadlineTag info={deadline} compact />}
            </>
          )}
        </p>
      )}
    </div>
  )
}

function CardMenu({ posting, onMove, moveUp, moveDown }: {
  posting: Posting
  onMove: (posting: Posting, status: ApplicationStatus) => void
  moveUp?: () => void
  moveDown?: () => void
}) {
  const others = STATUS_ORDER.filter((status) => status !== posting.status)

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          id={`card-menu-${posting.id}`}
          variant="ghost"
          size="icon"
          className="relative z-10 -my-1 -mr-1"
          aria-label={`${posting.company} 공고 메뉴`}
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>지금은 {STATUS_LABEL[posting.status]}</DropdownMenuLabel>
        {moveUp && <DropdownMenuItem onSelect={moveUp}><ArrowUp />위로 옮기기</DropdownMenuItem>}
        {moveDown && <DropdownMenuItem onSelect={moveDown}><ArrowDown />아래로 옮기기</DropdownMenuItem>}
        {(moveUp || moveDown) && <DropdownMenuSeparator />}
        {others.map((status) => (
          <DropdownMenuItem key={status} onSelect={() => onMove(posting, status)}>
            <ArrowRight />
            {MOVE_LABEL[status]}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/postings/$postingId" params={{ postingId: posting.id }} className="no-underline">
            상세 보기
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * 검색어는 입력하는 동안 화면 안에서 먼저 바꾸고, 잠시 멈추면 URL에 반영한다.
 * URL이 바뀔 때마다 입력 칸을 다시 그리지 않아 한글 조합 입력이 끊기지 않는다.
 */
function SearchInput({ value, onCommit, className }: { value: string; onCommit: (value: string) => void; className?: string }) {
  const id = useId()
  const [draft, setDraft] = useState(value)
  const timer = useRef<number | undefined>(undefined)

  // 조건 초기화나 뒤로 가기처럼 바깥에서 검색어가 바뀐 경우에만 입력 칸을 맞춘다.
  useEffect(() => {
    if (timer.current === undefined) setDraft(value)
  }, [value])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <div className={cn('relative', className)} role="search">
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

/**
 * 공고가 하나도 없을 때 빈 열 세 개 대신 보여 주는 시작 안내 한 장.
 * 세 지원 상태가 무엇을 모으는지 미리 알려 주고, 예시 공고로 둘러볼 수 있게 한다.
 * 등록 주요 버튼은 머리말의 하나만 두고, 여기에는 예시 보기 보조 버튼만 둔다. 예시는 누를 때만 추가한다.
 */
function StartGuide({ onLoadSamples }: { onLoadSamples: () => void }) {
  return (
    <section aria-labelledby="start-title" className="rounded-2xl border border-border bg-card">
      <div className="grid gap-2 px-4 py-6 sm:px-8 sm:py-8">
        <h2 id="start-title" className="heading-6">아직 등록한 공고가 없습니다</h2>
        <p className="body-6 max-w-2xl text-muted-foreground">
          회사명과 직무만 입력해도 등록할 수 있어요. 등록한 공고는 지원 상태에 따라 아래 세 곳에 나뉘어 정리됩니다.
        </p>
      </div>
      <ol className="grid divide-y divide-border border-y border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0" aria-label="지원 상태">
        {STATUS_ORDER.map((status, index) => (
          <li key={status} className="grid content-start gap-1 px-4 py-4 sm:px-8 sm:py-6">
            <p className="title-4 flex items-baseline gap-2">
              <span className="caption-4 text-muted-foreground tabular-nums" aria-hidden="true">{index + 1}</span>
              {STATUS_LABEL[status]}
            </p>
            <p className="caption-2 text-muted-foreground">{STATUS_GUIDE[status]}</p>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 sm:px-8">
        <Button variant="secondary" size="sm" onClick={onLoadSamples}>예시 공고 보기</Button>
        <p className="caption-2 text-muted-foreground">예시 공고에는 ‘예시’ 표시가 붙고 한 번에 지울 수 있습니다.</p>
      </div>
    </section>
  )
}
