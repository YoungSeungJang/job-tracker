import { queryOptions, useQueryClient, useSuspenseQuery, type QueryClient } from '@tanstack/react-query'
import { getDefaultStore } from 'jotai'
import { useMemo } from 'react'
import { toast } from 'sonner'
import { authNoticeAtom, saveErrorAtom, type AuthNotice } from '@/store/ui'
import { api, ApiError } from './api'
import { postingsQueryOptions, resetPostingSync } from './postings'

export type LoginProvider = 'google' | 'kakao' | 'dev'

export interface SessionInfo {
  user: { id: string }
  provider: LoginProvider
  /** 로그인 시점부터 24시간 */
  expiresAt: string
}

export interface AuthProviders {
  google: boolean
  kakao: boolean
  /** 개발 전용 로그인(운영에서는 항상 false) */
  dev: boolean
}

/** 현재 로그인. 로그인 전이면 null */
export const sessionQueryOptions = queryOptions({
  queryKey: ['session'],
  queryFn: async (): Promise<SessionInfo | null> => {
    try {
      return await api<SessionInfo>('/auth/me')
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null
      throw error
    }
  },
  staleTime: Number.POSITIVE_INFINITY,
  retry: false,
})

export const providersQueryOptions = queryOptions({
  queryKey: ['auth-providers'],
  queryFn: () => api<AuthProviders>('/auth/providers'),
  staleTime: Number.POSITIVE_INFINITY,
})

export function useSession(): SessionInfo | null {
  return useSuspenseQuery(sessionQueryOptions).data
}

/** 로그인이 끝났을 때(로그아웃·만료) 개인 기록을 캐시에서 지우고 로그인 화면으로 돌아간다. */
export function endSession(queryClient: QueryClient, notice: AuthNotice) {
  getDefaultStore().set(authNoticeAtom, notice)
  // 이전 로그인의 저장 실패 안내와 ‘다시 저장’을 다음 로그인에 남기지 않는다.
  getDefaultStore().set(saveErrorAtom, null)
  toast.dismiss()
  // 로그인 화면으로 먼저 바꾼 뒤 기록을 지워, 지원 현황이 빈 캐시를 다시 불러오려 하지 않게 한다.
  queryClient.setQueryData(sessionQueryOptions.queryKey, null)
  resetPostingSync(queryClient)
  queryClient.removeQueries({ queryKey: postingsQueryOptions.queryKey })
}

/** 구글·카카오 로그인은 서버의 시작 주소로 이동해 제공자 화면을 거친 뒤 돌아온다. */
export function startLogin(provider: 'google' | 'kakao') {
  window.location.assign(`/api/auth/${provider}/start`)
}

export function useAuthActions() {
  const queryClient = useQueryClient()

  return useMemo(
    () => ({
      /** 개발 전용 로그인. 공고를 먼저 받아 둔 뒤 로그인 상태로 바꿔 화면이 빈 채로 깜박이지 않게 한다. */
      async devLogin(name = 'local') {
        await api('/auth/dev-login', { method: 'POST', body: { name } })
        // 이전 로그인의 목록이 캐시에 남아 있어도 새 계정의 목록을 서버에서 다시 받는다.
        await queryClient.fetchQuery({ ...postingsQueryOptions, staleTime: 0 })
        getDefaultStore().set(authNoticeAtom, null)
        await queryClient.fetchQuery({ ...sessionQueryOptions, staleTime: 0 })
      },

      async logout() {
        // 서버에 닿지 못해도 화면에서는 로그아웃한다. 서버 세션은 24시간 뒤 스스로 끝난다.
        await api('/auth/logout', { method: 'POST' }).catch(() => undefined)
        endSession(queryClient, 'signed-out')
      },
    }),
    [queryClient],
  )
}
