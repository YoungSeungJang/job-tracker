import { useQuery, type QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Link, Outlet, useRouter, useRouterState } from '@tanstack/react-router'
import { useAtomValue } from 'jotai'
import { CircleAlert } from 'lucide-react'
import { useEffect, useState, type MouseEvent } from 'react'
import { BrandMark } from '@/components/brand-mark'
import { NotFound } from '@/components/not-found'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { postingsQueryOptions, usePostingActions, useServerSync } from '@/data/postings'
import { sessionQueryOptions, useAuthActions, type SessionInfo } from '@/data/session'
import { APP_NAME } from '@/hooks/use-document-title'
import { cn } from '@/lib/utils'
import { saveErrorAtom } from '@/store/ui'
import { LoginPage } from '@/views/LoginPage'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // 로그인했을 때만 내 공고를 받는다. 공개 메인은 로그인 전에도 볼 수 있다.
  loader: async ({ context, location }) => {
    if (location.pathname === '/') return
    const session = await context.queryClient.ensureQueryData(sessionQueryOptions)
    if (session) await context.queryClient.ensureQueryData(postingsQueryOptions)
  },
  component: RootLayout,
  notFoundComponent: NotFound,
  errorComponent: ServerUnavailable,
})

function RootLayout() {
  const session = useQuery(sessionQueryOptions).data ?? null
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const publicRoute = pathname === '/' || pathname === '/login'
  const workspaceShell = Boolean(session && !publicRoute)
  useFocusOnNavigate()

  const skipToMain = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    document.getElementById('main')?.focus()
  }

  return (
    <>
      <a
        className="button-sm fixed top-2 left-2 z-50 -translate-y-[160%] rounded-lg bg-primary px-3 py-2 text-primary-foreground no-underline transition-transform duration-500 ease-smooth focus:translate-y-0 motion-reduce:transition-opacity"
        href="#main"
        onClick={skipToMain}
      >
        본문으로 건너뛰기
      </a>

      {workspaceShell && <AppBar session={session} />}

      <main id="main" tabIndex={-1} className="block focus:outline-none">
        {workspaceShell ? <SignedIn /> : publicRoute ? <Outlet /> : <LoginPage />}
      </main>

      {workspaceShell && (
        <footer className="mx-auto max-w-[1120px] px-4 pt-6 pb-20 sm:px-6">
          <p className="caption-2 text-muted-foreground">
            내 기록은 로그인한 계정에만 저장됩니다.
          </p>
        </footer>
      )}

      <Toaster closeButton duration={4500} />
    </>
  )
}

function SignedIn() {
  useServerSync()
  return (
    <>
      <StatusBanners />
      <Outlet />
    </>
  )
}

/** 화면이 바뀌면 맨 위로 이동하고 새 화면의 제목으로 포커스를 옮긴다 */
function useFocusOnNavigate() {
  const router = useRouter()

  useEffect(
    () =>
      router.subscribe('onRendered', (event) => {
        if (!event.fromLocation || !event.pathChanged) return
        window.scrollTo(0, 0)
        document.getElementById('page-title')?.focus({ preventScroll: true })
      }),
    [router],
  )
}

/**
 * 현재 화면은 선택 상태의 옅은 라임 면과 잉크 글자로 표시하고, aria-current로 보조 기술에도 알린다.
 * 본문 제목이 같은 화면 이름을 크게 보여 주므로 굵기는 올리지 않아 머리글의 강도를 낮춘다.
 * 다른 메뉴의 hover는 무채색 옅은 면(canvas)이라 선택 표시와 섞이지 않는다.
 * 바깥 바(rounded-2xl, 안쪽 여백 8px) 안의 링크 반경은 16 − 8 = 8px(rounded-lg)이다.
 */
const NAV_LINK =
  'body-5 inline-flex min-h-10 items-center rounded-lg px-3 py-2 text-muted-foreground no-underline transition-colors duration-300 ease-smooth hover:bg-surface-hover hover:text-foreground aria-[current=page]:bg-brand-soft aria-[current=page]:text-foreground'

const PROVIDER_LABEL: Record<SessionInfo['provider'], string> = {
  google: '구글 계정',
  kakao: '카카오 계정',
  dev: '개발용 계정',
}

function AppBar({ session }: { session: SessionInfo | null }) {
  // 지원 현황(/workspace)에는 본문 머리에 같은 ‘공고 등록’ 주요 버튼이 있으므로 내비의 링크는 감춘다.
  // 다른 화면에서는 어디서든 등록으로 갈 수 있도록 그대로 둔다.
  const onDashboard = useRouterState({ select: (state) => state.location.pathname === '/workspace' })

  return (
    <header className="sticky top-3 z-20 mt-3 px-4 sm:px-6">
      <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 rounded-2xl border border-border bg-card/82 py-2 pr-2 pl-4 backdrop-blur-md">
        <Link to="/" className="brand-wordmark inline-flex items-center gap-2 rounded-md whitespace-nowrap no-underline" aria-label={`${APP_NAME} 홈`}>
          <BrandMark />
          {APP_NAME}
        </Link>
        {session && (
          <div className="flex items-center gap-1">
            <nav aria-label="주요 메뉴" className="flex gap-1">
              <Link to="/workspace" activeOptions={{ exact: true, includeSearch: false }} className={NAV_LINK}>
                전체 현황
              </Link>
              {!onDashboard && (
                <Link to="/postings/new" className={NAV_LINK}>
                  공고 등록
                </Link>
              )}
            </nav>
            <LogoutButton provider={session.provider} />
          </div>
        )}
      </div>
    </header>
  )
}

const BANNER = 'flex items-start gap-3 rounded-xl px-4 py-3 max-sm:flex-wrap'

function StatusBanners() {
  const saveError = useAtomValue(saveErrorAtom)
  const { retrySave } = usePostingActions()

  return (
    <div role="alert" className={cn('mx-auto mt-6 grid max-w-[1120px] gap-3 px-4 sm:px-6', !saveError && 'hidden')}>
      {saveError && (
        <Alert role={undefined} className={cn(BANNER, 'border-danger-border bg-danger-soft text-error')}>
          <CircleAlert className="mt-0.5 size-5 shrink-0" />
          <div className="grid flex-1 gap-0.5">
            <AlertTitle className="title-4">저장하지 못했습니다</AlertTitle>
            <AlertDescription className="caption-2 text-foreground">{saveError}</AlertDescription>
          </div>
          <Button variant="secondary" size="sm" className="max-sm:w-full" onClick={retrySave}>
            다시 저장
          </Button>
        </Alert>
      )}
    </div>
  )
}

/** 로그아웃. 어느 계정으로 들어왔는지 함께 알려 준다(구글·카카오는 서로 다른 계정). */
function LogoutButton({ provider }: { provider: SessionInfo['provider'] }) {
  const { logout } = useAuthActions()
  const [pending, setPending] = useState(false)

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      title={`${PROVIDER_LABEL[provider]}으로 로그인했습니다`}
      onClick={() => {
        setPending(true)
        void logout().finally(() => setPending(false))
      }}
    >
      로그아웃
      <span className="sr-only"> ({PROVIDER_LABEL[provider]})</span>
    </Button>
  )
}

/** 서버나 데이터베이스에 닿지 못해 로그인 상태도 확인할 수 없을 때 */
function ServerUnavailable() {
  const router = useRouter()
  return (
    <div className="page page-narrow">
      <Alert className={cn(BANNER, 'border-warning-border bg-warning-soft text-warning-fg')}>
        <CircleAlert className="mt-0.5 size-5 shrink-0" />
        <div className="grid flex-1 gap-0.5">
          <AlertTitle className="title-4">서버에 연결하지 못했습니다</AlertTitle>
          <AlertDescription className="caption-2 text-foreground">
            잠시 뒤 다시 시도해 주세요. 로컬에서 실행 중이라면 API 서버와 데이터베이스가 켜져 있는지 확인해 주세요.
          </AlertDescription>
        </div>
        <Button variant="secondary" size="sm" className="max-sm:w-full" onClick={() => void router.invalidate()}>
          다시 시도
        </Button>
      </Alert>
    </div>
  )
}
