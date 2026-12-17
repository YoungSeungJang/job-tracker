import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useSetAtom } from 'jotai'
import { useCallback, useEffect, useMemo } from 'react'
import { toast } from 'sonner'
import { DEFAULT_FIRST_STAGE, STATUS_LABEL } from '@/labels'
import { saveErrorAtom } from '@/store/ui'
import type { ApplicationStatus, Posting, StageResult, UpdatePosting } from '@/types'
import { closesOnDocumentFailure, createId, nowIso, postingTitle, shortStageName } from '@/utils'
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

/** 저장 성공 안내에 붙일 동작. 예: 실행 취소 */
interface CommitFeedback {
  action?: { label: string; onClick: () => void }
  duration?: number
}

const RESULT_WITH_PARTICLE: Record<StageResult, string> = {
  pending: '대기로',
  passed: '합격으로',
  failed: '탈락으로',
}

export interface CreateOptions {
  /** 저장 성공 안내의 ‘공고 상세 보기’ 동작 */
  onViewDetail?: (posting: Posting) => void
  /** 저장 성공 안내 뒤에 덧붙일 문장. 예: 새 공고가 보이도록 조건을 초기화한 이유 */
  note?: (posting: Posting) => string | undefined
}

const STATUS_WITH_PARTICLE: Record<ApplicationStatus, string> = {
  planned: '지원 예정으로',
  applied: '지원 중으로',
  closed: '종료로',
}

/**
 * 캐시를 곧바로 바꾸고 저장소에 기록한다.
 * 캐시를 같은 이벤트 안에서 바꾸므로, 바로 이어지는 화면 전환에도 바뀐 데이터가 보인다.
 */
function useCommit() {
  const queryClient = useQueryClient()
  const setSaveError = useSetAtom(saveErrorAtom)

  const { mutate } = useMutation({
    mutationFn: async ({ postings }: { postings: Posting[]; message: string; feedback?: CommitFeedback }) => {
      const result = savePostings(postings)
      if (!result.ok) throw new Error(result.message)
    },
    onSuccess: (_data, { message, feedback }) => {
      setSaveError(null)
      toast.success(message, { id: TOAST_ID, action: feedback?.action, duration: feedback?.duration })
    },
    onError: (error) => {
      toast.dismiss(TOAST_ID)
      setSaveError(error.message)
    },
  })

  return useCallback(
    (update: (postings: Posting[]) => Posting[], message: string, feedback?: CommitFeedback) => {
      const current = queryClient.getQueryData(postingsQueryOptions.queryKey)
      const next = update(current?.postings ?? [])
      queryClient.setQueryData(postingsQueryOptions.queryKey, { postings: next, error: current?.error ?? null })
      mutate({ postings: next, message, feedback })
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
      create(values: PostingFormValues, options: CreateOptions = {}): Posting {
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
        const { onViewDetail, note } = options
        commit(
          (postings) => [posting, ...postings],
          [`${postingTitle(posting)} 공고를 등록했습니다.`, note?.(posting)].filter(Boolean).join(' '),
          onViewDetail
            ? { duration: 8000, action: { label: '공고 상세 보기', onClick: () => onViewDetail(posting) } }
            : undefined,
        )
        return posting
      },

      update,

      reorder(postingIds: readonly string[], previousIds: readonly string[]) {
        const applyOrder = (ids: readonly string[]) => (postings: Posting[]) => {
          const byId = new Map(postings.map((posting) => [posting.id, posting]))
          const ordered = ids.flatMap((id) => {
            const posting = byId.get(id)
            return posting ? [posting] : []
          })
          const included = new Set(ids)
          let index = 0
          return postings.map((posting) => included.has(posting.id) ? ordered[index++] : posting)
        }

        commit(applyOrder(postingIds), '공고 순서를 바꿨습니다.', {
          duration: 8000,
          action: {
            label: '실행 취소',
            onClick: () => commit(applyOrder(previousIds), '공고 순서를 되돌렸습니다.'),
          },
        })
      },

      /**
       * 지원 상태만 바꾼다. 전형과 전형 결과는 건드리지 않는다.
       * 안내에 실행 취소를 붙이며, 취소하면 이전 지원 상태로만 되돌린다.
       */
      moveStatus(posting: Posting, status: ApplicationStatus) {
        const previous = posting.status
        if (previous === status) return
        const setStatus = (next: ApplicationStatus) => (postings: Posting[]) =>
          postings.map((item) => (item.id === posting.id ? { ...item, status: next, updatedAt: nowIso() } : item))

        commit(setStatus(status), `${posting.company} 공고를 ${STATUS_WITH_PARTICLE[status]} 옮겼습니다.`, {
          duration: 8000,
          action: {
            label: '실행 취소',
            onClick: () =>
              commit(
                setStatus(previous),
                `${posting.company} 공고를 다시 ${STATUS_LABEL[previous]} 상태로 되돌렸습니다.`,
              ),
          },
        })
      },

      /**
       * 전형 결과를 저장한다.
       * 지원 중 공고에서 서류 전형을 방금 탈락으로 기록했고 후속 진행의 근거가 없으면
       * 지원 상태도 종료로 바꿔 한 번에 저장하고, 실행 취소로 결과와 지원 상태만 함께 되돌린다.
       * 그 밖의 경우에는 결과만 저장하고 지원 상태는 그대로 둔다.
       */
      recordStageResult(posting: Posting, stageId: string, result: StageResult) {
        const stage = posting.stages.find((item) => item.id === stageId)
        if (!stage || stage.result === result) return

        const closes = result === 'failed' && closesOnDocumentFailure(posting, stageId)
        if (!closes) {
          update(posting.id)(
            (current) => ({
              ...current,
              stages: current.stages.map((item) => (item.id === stageId ? { ...item, result } : item)),
            }),
            `${stage.name} 결과를 ${RESULT_WITH_PARTICLE[result]} 저장했습니다.`,
          )
          return
        }

        const previous = { result: stage.result, status: posting.status }
        const apply = (nextResult: StageResult, nextStatus: ApplicationStatus) => (postings: Posting[]) =>
          postings.map((item) =>
            item.id === posting.id
              ? {
                  ...item,
                  status: nextStatus,
                  stages: item.stages.map((s) => (s.id === stageId ? { ...s, result: nextResult } : s)),
                  updatedAt: nowIso(),
                }
              : item,
          )

        commit(
          apply('failed', 'closed'),
          `${shortStageName(stage)} 탈락을 기록하고 지원 상태를 종료로 바꿨습니다.`,
          {
            duration: 8000,
            action: {
              label: '실행 취소',
              onClick: () =>
                commit(
                  apply(previous.result, previous.status),
                  `${stage.name} 결과를 ${RESULT_WITH_PARTICLE[previous.result]}, 지원 상태를 ${STATUS_WITH_PARTICLE[previous.status]} 되돌렸습니다.`,
                ),
            },
          },
        )
      },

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
