import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { useAtom, useSetAtom } from 'jotai'
import { useCallback, useEffect } from 'react'
import { dashboardSearchSchema } from '@/data/schemas'
import { usePostingActions, usePostings } from '@/data/postings'
import { useCreatePosting } from '@/hooks/use-create-posting'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { DEFAULT_FILTERS } from '@/labels'
import { closedColumnFoldAtom, lastDashboardSearchAtom, recentlyAddedPostingAtom } from '@/store/ui'
import { Dashboard } from '@/views/Dashboard'

export const Route = createFileRoute('/')({
  validateSearch: dashboardSearchSchema,
  // 기본값과 같은 조건은 주소에 남기지 않는다.
  search: { middlewares: [stripSearchParams(DEFAULT_FILTERS)] },
  component: DashboardPage,
})

function DashboardPage() {
  useDocumentTitle()
  const postings = usePostings()
  const filters = Route.useSearch()
  const navigate = Route.useNavigate()
  const { loadSamples, clearSamples, moveStatus, reorder } = usePostingActions()
  const setLastSearch = useSetAtom(lastDashboardSearchAtom)
  const [recentlyAdded, setRecentlyAdded] = useAtom(recentlyAddedPostingAtom)
  const endHighlight = useCallback(() => setRecentlyAdded(null), [setRecentlyAdded])
  const [closedFold, setClosedFold] = useAtom(closedColumnFoldAtom)
  const createPosting = useCreatePosting()

  // 공고를 등록하고 돌아올 때 이어 쓸 수 있도록 마지막 조건을 기억한다.
  useEffect(() => {
    setLastSearch(filters)
  }, [filters, setLastSearch])

  return (
    <Dashboard
      postings={postings}
      filters={filters}
      onFiltersChange={(next) => navigate({ search: next, replace: true, resetScroll: false })}
      onMoveStatus={moveStatus}
      onReorder={reorder}
      highlightId={recentlyAdded}
      onHighlightEnd={endHighlight}
      closedFold={closedFold}
      onClosedFoldChange={setClosedFold}
      onLoadSamples={loadSamples}
      onClearSamples={clearSamples}
      // 드로어에서 등록하면 지원 현황에 그대로 머문다. 지금 조건이 새 공고를 가릴 때만 조건을 바꾼다.
      onCreatePosting={(values) => createPosting(values, { filters, replace: true })}
    />
  )
}
