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

export const Route = createFileRoute('/workspace')({
  validateSearch: dashboardSearchSchema,
  search: { middlewares: [stripSearchParams(DEFAULT_FILTERS)] },
  component: DashboardPage,
})

function DashboardPage() {
  useDocumentTitle('지원 현황')
  const postings = usePostings()
  const filters = Route.useSearch()
  const navigate = Route.useNavigate()
  const { loadSamples, clearSamples, moveStatus, reorder } = usePostingActions()
  const setLastSearch = useSetAtom(lastDashboardSearchAtom)
  const [recentlyAdded, setRecentlyAdded] = useAtom(recentlyAddedPostingAtom)
  const endHighlight = useCallback(() => setRecentlyAdded(null), [setRecentlyAdded])
  const [closedFold, setClosedFold] = useAtom(closedColumnFoldAtom)
  const createPosting = useCreatePosting()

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
      onCreatePosting={(values) => createPosting(values, { filters, replace: true })}
    />
  )
}
