import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useAtomValue, useSetAtom } from 'jotai'
import { usePostingActions } from '@/data/postings'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { DEFAULT_FILTERS } from '@/labels'
import { lastDashboardSearchAtom, recentlyAddedPostingAtom } from '@/store/ui'
import type { Posting } from '@/types'
import { matchesListFilters } from '@/utils'
import { PostingForm } from '@/views/PostingForm'

export const Route = createFileRoute('/postings/new')({
  component: NewPostingPage,
})

function NewPostingPage() {
  useDocumentTitle('공고 등록')
  const navigate = useNavigate()
  const { create } = usePostingActions()
  const lastSearch = useAtomValue(lastDashboardSearchAtom)
  const setRecentlyAdded = useSetAtom(recentlyAddedPostingAtom)

  /* 직전 지원 현황의 조건이 새 공고를 가리면 정렬만 남기고 조건을 기본(전체)으로 되돌린다. */
  const hidesNewPosting = (posting: Posting) => !matchesListFilters(posting, lastSearch)

  return (
    <PostingForm
      mode="new"
      cancelLink={{ to: '/' }}
      onSubmit={(values) => {
        const posting = create(values, {
          onViewDetail: ({ id }) => void navigate({ to: '/postings/$postingId', params: { postingId: id } }),
          note: (created) => (hidesNewPosting(created) ? '새 공고가 보이도록 검색 조건을 초기화했습니다.' : undefined),
        })
        setRecentlyAdded(posting.id)
        const search = hidesNewPosting(posting) ? { ...DEFAULT_FILTERS, sort: lastSearch.sort } : lastSearch
        void navigate({ to: '/', search })
      }}
    />
  )
}
