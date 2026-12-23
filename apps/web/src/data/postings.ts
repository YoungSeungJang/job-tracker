import { queryOptions, useQueryClient, useSuspenseQuery, type QueryClient } from '@tanstack/react-query'
import { getDefaultStore } from 'jotai'
import { useEffect, useMemo } from 'react'
import { toast } from 'sonner'
import { DEFAULT_FIRST_STAGE, STATUS_LABEL } from '@/labels'
import { saveErrorAtom } from '@/store/ui'
import type { ApplicationStatus, Posting, StageResult, UpdatePosting } from '@/types'
import { createId, nowIso, postingTitle } from '@/utils'
import { api, ApiError } from './api'
import { createSamplePostings } from './sampleData'
import type { PostingFormValues } from './schemas'

/*
 * 서버(NestJS API)가 데이터 원본이다. 화면은 이 파일의 훅만 쓰며, 훅의 이름과 인자는 localStorage 시절과 같다.
 * - 바꾸면 캐시를 먼저 고쳐 화면에 바로 보이고(낙관적 갱신), 서버 저장이 끝나면 안내를 띄운다.
 * - 한 공고의 저장은 한 번에 하나만 보낸다. 저장 중에 또 바꾸면 끝난 뒤 최신 내용을 이어서 보낸다.
 *   그래서 연달아 바꿔도 앞선 저장의 버전으로 다음 저장을 보내 생기는 거짓 충돌이 없다.
 * - 저장에 실패하면 서버에 마지막으로 저장된 내용으로 되돌리고 안내한다. ‘다시 저장’으로 같은 변경을 다시 보낼 수 있다.
 * - 다른 탭·기기가 먼저 저장했으면(버전 충돌) 서버의 최신 기록으로 바꾸고 알린다.
 */

export const postingsQueryOptions = queryOptions({
  queryKey: ['postings'],
  queryFn: async (): Promise<Posting[]> => (await api<{ postings: Posting[] }>('/postings')).postings,
  staleTime: Number.POSITIVE_INFINITY,
})

export function usePostings(): Posting[] {
  return useSuspenseQuery(postingsQueryOptions).data
}

export function usePosting(id: string): Posting | undefined {
  const postings = usePostings()
  return useMemo(() => postings.find((posting) => posting.id === id), [postings, id])
}

const TOAST_ID = 'status'

/** 저장 성공 안내와 거기에 붙일 동작. 예: 실행 취소 */
interface Feedback {
  message: string
  action?: { label: string; onClick: () => void }
  duration?: number
}

const RESULT_WITH_PARTICLE: Record<StageResult, string> = {
  pending: '대기로',
  passed: '합격으로',
  failed: '탈락으로',
}

const STATUS_WITH_PARTICLE: Record<ApplicationStatus, string> = {
  planned: '지원 예정으로',
  applied: '지원 중으로',
  closed: '종료로',
}

export interface CreateOptions {
  /** 저장 성공 안내의 ‘공고 상세 보기’ 동작 */
  onViewDetail?: (posting: Posting) => void
  /** 저장 성공 안내 뒤에 덧붙일 문장. 예: 새 공고가 보이도록 조건을 초기화한 이유 */
  note?: (posting: Posting) => string | undefined
}

/** 서버에 보내는 공고 내용. 사용자 id·시각은 서버가 정한다. */
function contentOf(posting: Posting) {
  const { company, role, url, deadline, status, stages, requirements, expectedQuestions, interviews } = posting
  return { company, role, url, deadline, status, stages, requirements, expectedQuestions, interviews }
}

/* ───────── 공고별 저장 순서와 실패 복구 ───────── */

class PostingSync {
  /** 서버에 마지막으로 저장된 공고. 실패하면 이 내용으로 되돌린다. */
  private readonly confirmed = new Map<string, Posting>()
  /** 서버에 보내는 중인 공고 */
  private readonly inFlight = new Set<string>()
  /** 보내는 중에 다시 바뀌어 끝난 뒤 보낼 공고와 그때 띄울 안내 */
  private readonly pending = new Map<string, Feedback>()
  /** 마지막으로 실패한 변경을 다시 보내는 방법 */
  private retry: (() => void) | null = null
  /** 로그아웃·만료로 버린 뒤에는 늦게 끝난 요청이 캐시·안내를 건드리지 않는다 */
  private disposed = false

  private readonly queryClient: QueryClient

  constructor(queryClient: QueryClient) {
    this.queryClient = queryClient
  }

  get busy(): boolean {
    return this.inFlight.size > 0 || this.pending.size > 0
  }

  list(): Posting[] {
    return this.queryClient.getQueryData<Posting[]>(postingsQueryOptions.queryKey) ?? []
  }

  find(id: string): Posting | undefined {
    return this.list().find((posting) => posting.id === id)
  }

  dispose() {
    this.disposed = true
  }

  write(update: (postings: Posting[]) => Posting[]) {
    if (this.disposed) return
    // 창 포커스로 다시 받는 중인 목록이 늦게 도착해 방금 바꾼 내용을 덮지 않도록 그 조회를 취소한다.
    void this.queryClient.cancelQueries({ queryKey: postingsQueryOptions.queryKey })
    this.queryClient.setQueryData<Posting[]>(postingsQueryOptions.queryKey, (current) => update(current ?? []))
  }

  replace(id: string, next: Posting) {
    this.write((postings) => postings.map((posting) => (posting.id === id ? next : posting)))
  }

  update(id: string, updater: (posting: Posting) => Posting, feedback: Feedback) {
    const current = this.find(id)
    if (!current) return
    if (!this.inFlight.has(id) && !this.pending.has(id)) this.confirmed.set(id, current)
    this.replace(id, { ...updater(current), id, updatedAt: nowIso() })
    this.pending.set(id, feedback)
    if (!this.inFlight.has(id)) void this.flush(id)
  }

  create(posting: Posting, placement: 'start' | 'end', feedback: Feedback | ((saved: Posting) => Feedback)) {
    this.write((postings) => (placement === 'start' ? [posting, ...postings] : [...postings, posting]))
    this.inFlight.add(posting.id)
    return api<Posting>('/postings', {
      method: 'POST',
      body: { ...contentOf(posting), id: posting.id, isSample: posting.isSample, placement },
    })
      .then((saved) => {
        this.confirmed.set(saved.id, saved)
        // 등록이 끝나기 전에 고친 내용이 있으면 그 내용을 남기고 버전만 받는다.
        const local = this.find(saved.id)
        this.replace(saved.id, this.pending.has(saved.id) && local ? { ...local, version: saved.version } : saved)
        this.succeed(typeof feedback === 'function' ? feedback(saved) : feedback)
        return true
      })
      .catch((error: unknown) => {
        this.pending.delete(posting.id)
        this.write((postings) => postings.filter((item) => item.id !== posting.id))
        this.fail(error, () => void this.create(posting, placement, feedback))
        return false
      })
      .finally(() => this.settle(posting.id))
  }

  remove(posting: Posting, feedback: Feedback) {
    const index = this.list().findIndex((item) => item.id === posting.id)
    if (index < 0) return
    this.pending.delete(posting.id)
    this.write((postings) => postings.filter((item) => item.id !== posting.id))
    void api(`/postings/${posting.id}`, { method: 'DELETE' })
      .then(() => {
        this.confirmed.delete(posting.id)
        this.succeed(feedback)
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.code === 'not_found') {
          this.succeed(feedback)
          return
        }
        const restored = this.confirmed.get(posting.id) ?? posting
        this.write((postings) => [...postings.slice(0, index), restored, ...postings.slice(index)])
        this.fail(error, () => this.remove(restored, feedback))
      })
  }

  reorder(apply: (postings: Posting[]) => Posting[], revert: (postings: Posting[]) => Posting[], feedback: Feedback) {
    this.write(apply)
    void api('/postings/order', { method: 'PUT', body: { ids: this.list().map((posting) => posting.id) } })
      .then(() => this.succeed(feedback))
      .catch((error: unknown) => {
        this.write(revert)
        this.fail(error, () => this.reorder(apply, revert, feedback))
      })
  }

  retrySave() {
    const retry = this.retry
    this.retry = null
    getDefaultStore().set(saveErrorAtom, null)
    retry?.()
  }

  private async flush(id: string) {
    const feedback = this.pending.get(id)
    const snapshot = this.find(id)
    this.pending.delete(id)
    if (!snapshot || !feedback) return
    this.inFlight.add(id)
    try {
      const saved = await api<Posting>(`/postings/${id}`, {
        method: 'PUT',
        body: { ...contentOf(snapshot), version: snapshot.version },
      })
      this.confirmed.set(id, saved)
      const local = this.find(id)
      if (local) this.replace(id, this.pending.has(id) ? { ...local, version: saved.version } : saved)
      this.succeed(feedback)
    } catch (error) {
      // 보내는 동안 이어서 고친 내용까지 포함한 화면의 최신 내용. ‘다시 저장’은 이 내용을 보낸다.
      const attempted = this.find(id) ?? snapshot
      this.pending.delete(id)
      // 저장을 기다리는 동안 공고를 지웠으면 결과를 화면에 되돌리지 않는다.
      if (this.disposed || !this.find(id)) return
      if (error instanceof ApiError && error.code === 'version_conflict' && error.body.posting) {
        const latest = error.body.posting as Posting
        this.confirmed.set(id, latest)
        this.replace(id, latest)
        toast.warning('다른 탭이나 기기에서 먼저 저장한 내용이 있어 이번 변경은 저장하지 않았습니다. 최신 내용을 불러왔으니 확인한 뒤 다시 고쳐 주세요.', {
          id: TOAST_ID,
          duration: 10_000,
        })
        return
      }
      if (error instanceof ApiError && error.code === 'not_found') {
        this.write((postings) => postings.filter((posting) => posting.id !== id))
        toast.warning('다른 곳에서 이미 삭제한 공고입니다.', { id: TOAST_ID })
        return
      }
      const base = this.confirmed.get(id)
      if (base) this.replace(id, base)
      this.fail(error, () => {
        const current = this.find(id)
        if (!current) return
        this.update(id, () => ({ ...attempted, version: current.version }), { message: '저장하지 못했던 변경 사항을 저장했습니다.' })
      })
    } finally {
      this.settle(id)
    }
  }

  private settle(id: string) {
    this.inFlight.delete(id)
    if (!this.disposed && this.pending.has(id)) void this.flush(id)
  }

  private succeed(feedback: Feedback) {
    if (this.disposed) return
    getDefaultStore().set(saveErrorAtom, null)
    if (!feedback.message) return
    toast.success(feedback.message, { id: TOAST_ID, action: feedback.action, duration: feedback.duration })
  }

  private fail(error: unknown, retry: () => void) {
    // 로그인이 끝난 경우는 api()가 로그인 화면으로 돌려보내므로 저장 실패로 안내하지 않는다.
    if (this.disposed || (error instanceof ApiError && error.code === 'unauthenticated')) return
    this.retry = retry
    toast.dismiss(TOAST_ID)
    const message = error instanceof Error ? error.message : '저장하지 못했습니다.'
    getDefaultStore().set(saveErrorAtom, `${message} 화면은 마지막으로 저장된 내용으로 되돌렸습니다.`)
  }
}

const syncs = new WeakMap<QueryClient, PostingSync>()

function syncFor(queryClient: QueryClient): PostingSync {
  let sync = syncs.get(queryClient)
  if (!sync) {
    sync = new PostingSync(queryClient)
    syncs.set(queryClient, sync)
  }
  return sync
}

/** 로그아웃·만료 때 저장 대기 상태를 버린다 */
export function resetPostingSync(queryClient: QueryClient) {
  syncs.get(queryClient)?.dispose()
  syncs.delete(queryClient)
}

export function usePostingActions() {
  const queryClient = useQueryClient()

  return useMemo(() => {
    const sync = syncFor(queryClient)

    const update =
      (id: string): UpdatePosting =>
      (updater, message) =>
        sync.update(id, updater, { message })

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
          version: 0,
          createdAt: stamp,
          updatedAt: stamp,
        }
        const { onViewDetail, note } = options
        void sync.create(posting, 'start', (saved) => ({
          message: [`${postingTitle(saved)} 공고를 등록했습니다.`, note?.(saved)].filter(Boolean).join(' '),
          ...(onViewDetail
            ? { duration: 8000, action: { label: '공고 상세 보기', onClick: () => onViewDetail(saved) } }
            : {}),
        }))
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
          return postings.map((posting) => (included.has(posting.id) ? ordered[index++] : posting))
        }

        sync.reorder(applyOrder(postingIds), applyOrder(previousIds), {
          message: '공고 순서를 바꿨습니다.',
          duration: 8000,
          action: {
            label: '실행 취소',
            onClick: () => sync.reorder(applyOrder(previousIds), applyOrder(postingIds), { message: '공고 순서를 되돌렸습니다.' }),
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
        sync.update(posting.id, (current) => ({ ...current, status }), {
          message: `${posting.company} 공고를 ${STATUS_WITH_PARTICLE[status]} 옮겼습니다.`,
          duration: 8000,
          action: {
            label: '실행 취소',
            onClick: () =>
              sync.update(posting.id, (current) => ({ ...current, status: previous }), {
                message: `${posting.company} 공고를 다시 ${STATUS_LABEL[previous]} 상태로 되돌렸습니다.`,
              }),
          },
        })
      },

      /**
       * 전형 결과만 저장한다. 어느 전형에서 탈락을 기록해도 지원 상태는 바꾸지 않으며,
       * 지원이 끝났다면 사용자가 직접 종료로 바꾼다.
       */
      recordStageResult(posting: Posting, stageId: string, result: StageResult) {
        const stage = posting.stages.find((item) => item.id === stageId)
        if (!stage || stage.result === result) return
        update(posting.id)(
          (current) => ({
            ...current,
            stages: current.stages.map((item) => (item.id === stageId ? { ...item, result } : item)),
          }),
          `${stage.name} 결과를 ${RESULT_WITH_PARTICLE[result]} 저장했습니다.`,
        )
      },

      editBasics(id: string, values: PostingFormValues) {
        const { company, role, url, deadline } = values
        update(id)((posting) => ({ ...posting, company, role, url, deadline }), '기본 정보를 저장했습니다.')
      },

      remove(posting: Posting) {
        sync.remove(posting, { message: `${postingTitle(posting)} 공고를 삭제했습니다.` })
      },

      /** 예시 공고를 내 기록으로 저장한다(맨 뒤). 이미 있던 예시는 지우고 새로 만든다. */
      async loadSamples() {
        for (const sample of sync.list().filter((posting) => posting.isSample)) {
          sync.remove(sample, { message: '이전 예시 공고를 지웠습니다.' })
        }
        const samples = createSamplePostings()
        const silent = { message: '' }
        for (const [index, sample] of samples.entries()) {
          const last = index === samples.length - 1
          const ok = await sync.create(
            sample,
            'end',
            last ? { message: `예시 공고 ${samples.length}건을 불러왔습니다. 예시에는 ‘예시’ 표시가 붙습니다.` } : silent,
          )
          if (!ok) break
        }
      },

      clearSamples() {
        const samples = sync.list().filter((posting) => posting.isSample)
        for (const sample of samples) {
          sync.remove(sample, { message: '예시 공고를 모두 지웠습니다. 직접 등록한 공고는 그대로 남아 있습니다.' })
        }
      },

      /** 저장에 실패했던 마지막 변경을 다시 보낸다 */
      retrySave() {
        sync.retrySave()
      },
    }
  }, [queryClient])
}

/**
 * 다른 탭·기기에서 바꾼 내용을 반영한다. 창으로 돌아올 때 저장 중인 변경이 없으면 목록을 다시 받는다.
 * 세션이 끝났으면 이때의 401로 로그인 화면으로 돌아간다.
 */
export function useServerSync() {
  const queryClient = useQueryClient()

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible' || syncFor(queryClient).busy) return
      void queryClient.invalidateQueries({ queryKey: postingsQueryOptions.queryKey })
    }
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [queryClient])
}
