import { QueryClient } from '@tanstack/react-query'
import { createRouter } from '@tanstack/react-router'
import { setUnauthenticatedHandler } from './data/api'
import { endSession } from './data/session'
import { routeTree } from './routeTree.gen'

export const queryClient = new QueryClient()

// 어느 요청에서든 로그인이 끝난 것(만료·폐기)을 알면 기록을 지우고 로그인 화면으로 돌아간다.
setUnauthenticatedHandler(() => endSession(queryClient, 'expired'))

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
  // 데이터 신선도는 TanStack Query가 관리한다.
  defaultPreloadStaleTime: 0,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
