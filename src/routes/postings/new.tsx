import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { usePostingActions } from '@/data/postings'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { PostingForm } from '@/views/PostingForm'

export const Route = createFileRoute('/postings/new')({
  component: NewPostingPage,
})

function NewPostingPage() {
  useDocumentTitle('공고 등록')
  const navigate = useNavigate()
  const { create } = usePostingActions()

  return (
    <PostingForm
      mode="new"
      cancelLink={{ to: '/' }}
      onSubmit={(values) => {
        const posting = create(values)
        void navigate({ to: '/postings/$postingId', params: { postingId: posting.id } })
      }}
    />
  )
}
