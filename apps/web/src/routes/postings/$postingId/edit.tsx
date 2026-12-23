import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { NotFound } from '@/components/not-found'
import { usePosting, usePostingActions } from '@/data/postings'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { PostingForm } from '@/views/PostingForm'

export const Route = createFileRoute('/postings/$postingId/edit')({
  component: EditPostingPage,
})

function EditPostingPage() {
  const { postingId } = Route.useParams()
  const posting = usePosting(postingId)
  const navigate = useNavigate()
  const { editBasics } = usePostingActions()
  useDocumentTitle(posting ? `${posting.company} 기본 정보 수정` : undefined)

  if (!posting) return <NotFound />

  const detailLink = { to: '/postings/$postingId', params: { postingId: posting.id } } as const

  return (
    <PostingForm
      key={posting.id}
      mode="edit"
      posting={posting}
      cancelLink={detailLink}
      onSubmit={(values) => {
        editBasics(posting.id, values)
        void navigate(detailLink)
      }}
    />
  )
}
