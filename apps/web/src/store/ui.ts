import { atom } from 'jotai'
import { DEFAULT_FILTERS } from '@/labels'
import type { ListFilters } from '@/types'

/** 마지막 저장이 실패했을 때의 안내 문구. 저장에 성공하면 비운다. */
export const saveErrorAtom = atom<string | null>(null)

/** 로그인 화면에 보여 줄 안내. 만료되어 돌아왔는지, 직접 로그아웃했는지 */
export type AuthNotice = 'expired' | 'signed-out' | null
export const authNoticeAtom = atom<AuthNotice>(null)

/** 지원 현황의 마지막 검색 조건(URL 검색 파라미터). 공고 등록 후 돌아갈 때 이어 쓴다. */
export const lastDashboardSearchAtom = atom<ListFilters>(DEFAULT_FILTERS)

/** 방금 등록해서 지원 현황에서 잠깐 강조할 공고 id */
export const recentlyAddedPostingAtom = atom<string | null>(null)

/**
 * 사용자가 종료 열을 접은 순간의 기록. null이면 펼친 상태다(처음 기본값).
 * 공고 데이터가 아닌 화면 상태이며, 상세 화면에 다녀와도 유지되도록 여기에 둔다.
 * - closedIds: 접을 때 종료였던 공고. 그 뒤 새로 종료된 공고가 생기면 열을 다시 펼쳐 보여 준다.
 * - filterKey: 접을 때의 검색·상태·결과 조건. 다른 조건으로 찾은 종료 공고는 접힌 열에 가리지 않는다.
 */
export interface ClosedColumnFold {
  closedIds: readonly string[]
  filterKey: string
}

export const closedColumnFoldAtom = atom<ClosedColumnFold | null>(null)

/**
 * 지금 종료 열을 접어 보여 줄지. 접은 기록과 현재 상태를 비교해 그릴 때마다 정한다.
 * - 종료 공고가 없으면 접을 것이 없으므로 펼친다.
 * - 접은 뒤 새로 종료된 공고(메뉴·드래그 이동, 상세의 서류 탈락 자동 종료 등)가 있으면 펼친다.
 * - 접을 때와 다른 조건으로 찾은 종료 공고가 있으면 펼친다. 그 조건에서 다시 접으면 그 선택을 따른다.
 */
export function isClosedColumnCollapsed(
  fold: ClosedColumnFold | null,
  current: { closedIds: readonly string[]; filterKey: string; filtersActive: boolean; matchedClosed: number },
): boolean {
  if (fold === null || current.closedIds.length === 0) return false
  if (!current.closedIds.every((id) => fold.closedIds.includes(id))) return false
  if (current.filtersActive && fold.filterKey !== current.filterKey && current.matchedClosed > 0) return false
  return true
}
