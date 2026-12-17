import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { NotFound } from '@/components/not-found'
import { usePosting, usePostingActions } from '@/data/postings'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { postingTitle } from '@/utils'
import { PostingDetail } from '@/views/PostingDetail'

export const Route = createFileRoute('/postings/$postingId/')({
  component: PostingDetailPage,
})

function PostingDetailPage() {
  const { postingId } = Route.useParams()
  const posting = usePosting(postingId)
  const navigate = useNavigate()
  const { update, remove, recordStageResult } = usePostingActions()
  useDocumentTitle(posting ? postingTitle(posting) : undefined)

  if (!posting) return <NotFound />

  return (
    <PostingDetail
      key={posting.id}
      posting={posting}
      onUpdate={update(posting.id)}
      onRecordResult={(stageId, result) => recordStageResult(posting, stageId, result)}
      onDelete={() => {
        remove(posting)
        void navigate({ to: '/' })
      }}
    />
  )
}
