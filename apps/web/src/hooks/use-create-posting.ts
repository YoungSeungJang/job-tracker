import { useNavigate } from '@tanstack/react-router'
import { useAtomValue, useSetAtom } from 'jotai'
import { usePostingActions } from '@/data/postings'
import type { PostingFormValues } from '@/data/schemas'
import { DEFAULT_FILTERS } from '@/labels'
import { lastDashboardSearchAtom, recentlyAddedPostingAtom } from '@/store/ui'
import type { ListFilters, Posting } from '@/types'
import { matchesListFilters } from '@/utils'

interface CreateOptions {
  /** 새 공고를 비춰 볼 지원 현황 조건. 비우면 마지막으로 본 지원 현황 조건을 쓴다. */
  filters?: ListFilters
  /** 지원 현황에서 연 드로어처럼 이미 지원 현황에 있으면 기록을 바꿔 쓴다(검색 조건 변경과 같은 방식). */
  replace?: boolean
}

/**
 * 공고 등록 후처리. 등록 드로어와 /postings/new가 같은 동선을 쓴다.
 * - 토스트: ‘… 공고를 등록했습니다.’와 ‘공고 상세 보기’ 동작
 * - 지원 현황 조건이 새 공고를 가리면 정렬만 남기고 조건을 기본(전체)으로 되돌리고, 토스트에 그 사실을 덧붙인다.
 * - 방금 등록한 공고를 지원 현황에서 강조하고 보이는 곳으로 스크롤한다(recentlyAddedPostingAtom).
 */
export function useCreatePosting() {
  const navigate = useNavigate()
  const { create } = usePostingActions()
  const lastSearch = useAtomValue(lastDashboardSearchAtom)
  const setRecentlyAdded = useSetAtom(recentlyAddedPostingAtom)

  return (values: PostingFormValues, { filters = lastSearch, replace = false }: CreateOptions = {}): Posting => {
    const hidesNewPosting = (posting: Posting) => !matchesListFilters(posting, filters)

    const posting = create(values, {
      onViewDetail: ({ id }) => void navigate({ to: '/postings/$postingId', params: { postingId: id } }),
      note: (created) => (hidesNewPosting(created) ? '새 공고가 보이도록 검색 조건을 초기화했습니다.' : undefined),
    })
    setRecentlyAdded(posting.id)
    const search = hidesNewPosting(posting) ? { ...DEFAULT_FILTERS, sort: filters.sort } : filters
    void navigate({ to: '/workspace', search, replace, resetScroll: !replace })
    return posting
  }
}
