import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { sessionQueryOptions } from '@/data/session'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { PublicHome } from '@/views/PublicHome'

export const Route = createFileRoute('/')({
  component: HomePage,
})

function HomePage() {
  useDocumentTitle()
  const session = useQuery(sessionQueryOptions).data
  return <PublicHome signedIn={Boolean(session)} />
}
