import { atom } from 'jotai'

/** 마지막 저장이 실패했을 때의 안내 문구. 저장에 성공하면 비운다. */
export const saveErrorAtom = atom<string | null>(null)

/** 불러오기 문제 안내를 사용자가 닫았는지 */
export const loadErrorDismissedAtom = atom(false)
