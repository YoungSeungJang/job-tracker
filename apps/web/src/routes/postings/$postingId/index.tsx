import { createFileRoute, stripSearchParams, useNavigate } from '@tanstack/react-router'
import { NotFound } from '@/components/not-found'
import { usePosting, usePostingActions } from '@/data/postings'
import { DEFAULT_DETAIL_SEARCH, detailSearchSchema } from '@/data/schemas'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { postingTitle } from '@/utils'
import { PostingDetail } from '@/views/PostingDetail'

export const Route = createFileRoute('/postings/$postingId/')({
  validateSearch: detailSearchSchema,
  // 기본 탭은 주소에 남기지 않는다.
  search: { middlewares: [stripSearchParams(DEFAULT_DETAIL_SEARCH)] },
  component: PostingDetailPage,
})

function PostingDetailPage() {
  const { postingId } = Route.useParams()
  const { tab } = Route.useSearch()
  const posting = usePosting(postingId)
  const navigate = useNavigate()
  const navigateHere = Route.useNavigate()
  const { update, remove, recordStageResult } = usePostingActions()
  useDocumentTitle(posting ? postingTitle(posting) : undefined)

  if (!posting) return <NotFound />

  return (
    <PostingDetail
      key={posting.id}
      posting={posting}
      tab={tab}
      // 지원 현황의 검색 조건처럼 탭도 현재 기록을 바꿔 쓴다. 뒤로 가기는 탭을 거치지 않고 이전 화면으로 돌아간다.
      onTabChange={(next) => void navigateHere({ search: { tab: next }, replace: true, resetScroll: false })}
      onUpdate={update(posting.id)}
      onRecordResult={(stageId, result) => recordStageResult(posting, stageId, result)}
      onDelete={() => {
        remove(posting)
        void navigate({ to: '/workspace' })
      }}
    />
  )
}
