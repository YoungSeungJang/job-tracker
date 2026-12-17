import { atom } from 'jotai'
import { DEFAULT_FILTERS } from '@/labels'
import type { ListFilters } from '@/types'

/** 마지막 저장이 실패했을 때의 안내 문구. 저장에 성공하면 비운다. */
export const saveErrorAtom = atom<string | null>(null)

/** 불러오기 문제 안내를 사용자가 닫았는지 */
export const loadErrorDismissedAtom = atom(false)

/** 지원 현황의 마지막 검색 조건(URL 검색 파라미터). 공고 등록 후 돌아갈 때 이어 쓴다. */
export const lastDashboardSearchAtom = atom<ListFilters>(DEFAULT_FILTERS)

/** 방금 등록해서 지원 현황에서 잠깐 강조할 공고 id */
export const recentlyAddedPostingAtom = atom<string | null>(null)
