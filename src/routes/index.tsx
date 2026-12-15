import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { dashboardSearchSchema } from '@/data/schemas'
import { usePostingActions, usePostings } from '@/data/postings'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { DEFAULT_FILTERS } from '@/labels'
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
  const { loadSamples, clearSamples } = usePostingActions()

  return (
    <Dashboard
      postings={postings}
      filters={filters}
      onFiltersChange={(next) => navigate({ search: next, replace: true, resetScroll: false })}
      onLoadSamples={loadSamples}
      onClearSamples={clearSamples}
    />
  )
}
