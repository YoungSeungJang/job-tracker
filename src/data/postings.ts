import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useSetAtom } from 'jotai'
import { useCallback, useEffect, useMemo } from 'react'
import { toast } from 'sonner'
import { DEFAULT_FIRST_STAGE } from '@/labels'
import { saveErrorAtom } from '@/store/ui'
import type { Posting, UpdatePosting } from '@/types'
import { createId, nowIso, postingTitle } from '@/utils'
import { createSamplePostings } from './sampleData'
import type { PostingFormValues } from './schemas'
import { loadPostings, parseStoredValue, savePostings, STORAGE_KEY, type LoadResult } from './storage'

/*
 * 지금은 브라우저 저장소가 데이터 원본이다.
 * NestJS API가 생기면 queryFn과 mutationFn만 API 호출로 바꾸고 화면 코드는 그대로 둔다.
 */

export const postingsQueryOptions = queryOptions({
  queryKey: ['postings'],
  queryFn: (): LoadResult => loadPostings(),
  staleTime: Number.POSITIVE_INFINITY,
  gcTime: Number.POSITIVE_INFINITY,
})

export function usePostingsQuery() {
  return useSuspenseQuery(postingsQueryOptions).data
}

export function usePostings(): Posting[] {
  return usePostingsQuery().postings
}

export function usePosting(id: string): Posting | undefined {
  const postings = usePostings()
  return useMemo(() => postings.find((posting) => posting.id === id), [postings, id])
}

const TOAST_ID = 'status'

/**
 * 캐시를 곧바로 바꾸고 저장소에 기록한다.
 * 캐시를 같은 이벤트 안에서 바꾸므로, 바로 이어지는 화면 전환에도 바뀐 데이터가 보인다.
 */
function useCommit() {
  const queryClient = useQueryClient()
  const setSaveError = useSetAtom(saveErrorAtom)

  const { mutate } = useMutation({
    mutationFn: async ({ postings }: { postings: Posting[]; message: string }) => {
      const result = savePostings(postings)
      if (!result.ok) throw new Error(result.message)
    },
    onSuccess: (_data, { message }) => {
      setSaveError(null)
      toast.success(message, { id: TOAST_ID })
    },
    onError: (error) => {
      toast.dismiss(TOAST_ID)
      setSaveError(error.message)
    },
  })

  return useCallback(
    (update: (postings: Posting[]) => Posting[], message: string) => {
      const current = queryClient.getQueryData(postingsQueryOptions.queryKey)
      const next = update(current?.postings ?? [])
      queryClient.setQueryData(postingsQueryOptions.queryKey, { postings: next, error: current?.error ?? null })
      mutate({ postings: next, message })
    },
    [queryClient, mutate],
  )
}

export function usePostingActions() {
  const commit = useCommit()

  return useMemo(() => {
    const update =
      (id: string): UpdatePosting =>
      (updater, message) =>
        commit(
          (postings) =>
            postings.map((posting) =>
              posting.id === id ? { ...updater(posting), id: posting.id, updatedAt: nowIso() } : posting,
            ),
          message,
        )

    return {
      create(values: PostingFormValues): Posting {
        const stamp = nowIso()
        const posting: Posting = {
          id: createId(),
          ...values,
          stages: [{ id: createId(), name: DEFAULT_FIRST_STAGE, date: '', result: 'pending' }],
          requirements: [],
          expectedQuestions: [],
          interviews: [],
          isSample: false,
          createdAt: stamp,
          updatedAt: stamp,
        }
        commit((postings) => [posting, ...postings], `${postingTitle(posting)} 공고를 등록했습니다.`)
        return posting
      },

      update,

      editBasics(id: string, values: PostingFormValues) {
        const { company, role, url, deadline } = values
        update(id)((posting) => ({ ...posting, company, role, url, deadline }), '기본 정보를 저장했습니다.')
      },

      remove(posting: Posting) {
        commit(
          (postings) => postings.filter((item) => item.id !== posting.id),
          `${postingTitle(posting)} 공고를 삭제했습니다.`,
        )
      },

      loadSamples() {
        const samples = createSamplePostings()
        commit(
          (postings) => [...postings.filter((posting) => !posting.isSample), ...samples],
          `예시 공고 ${samples.length}건을 불러왔습니다. 예시에는 ‘예시’ 표시가 붙습니다.`,
        )
      },

      clearSamples() {
        commit(
          (postings) => postings.filter((posting) => !posting.isSample),
          '예시 공고를 모두 지웠습니다. 직접 등록한 공고는 그대로 남아 있습니다.',
        )
      },

      /** 저장에 실패했던 현재 내용을 다시 저장한다 */
      retrySave() {
        commit((postings) => postings, '저장하지 못했던 변경 사항을 저장했습니다.')
      },
    }
  }, [commit])
}

/** 다른 탭에서 저장한 내용을 캐시에 반영한다 */
export function useStorageSync() {
  const queryClient = useQueryClient()

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return
      const next = parseStoredValue(event.newValue)
      if (!next) return
      queryClient.setQueryData(postingsQueryOptions.queryKey, (current) => ({ postings: next, error: current?.error ?? null }))
      toast.success('다른 탭에서 바꾼 내용을 불러왔습니다.', { id: TOAST_ID })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [queryClient])
}
