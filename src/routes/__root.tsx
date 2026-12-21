import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Link, Outlet, useRouter, useRouterState } from '@tanstack/react-router'
import { useAtom, useAtomValue } from 'jotai'
import { CircleAlert, X } from 'lucide-react'
import { useEffect, type MouseEvent } from 'react'
import { NotFound } from '@/components/not-found'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { postingsQueryOptions, usePostingActions, usePostingsQuery, useStorageSync } from '@/data/postings'
import { APP_NAME } from '@/hooks/use-document-title'
import { cn } from '@/lib/utils'
import { loadErrorDismissedAtom, saveErrorAtom } from '@/store/ui'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: ({ context }) => context.queryClient.ensureQueryData(postingsQueryOptions),
  component: RootLayout,
  notFoundComponent: NotFound,
})

function RootLayout() {
  useStorageSync()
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

      <AppBar />

      <main id="main" tabIndex={-1} className="block focus:outline-none">
        <StatusBanners />
        <Outlet />
      </main>

      <footer className="mx-auto max-w-[1120px] px-4 pt-6 pb-20 sm:px-6">
        <p className="caption-2 text-muted-foreground">
          모든 기록은 지금 사용하는 브라우저의 저장소에만 보관됩니다. 다른 기기와 동기화되지 않으며 브라우저 데이터를 지우면 함께 사라집니다.
        </p>
      </footer>

      <Toaster closeButton duration={4500} />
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

function AppBar() {
  // 지원 현황(/)에는 본문 머리에 같은 ‘공고 등록’ 주요 버튼이 있으므로 내비의 링크는 감춘다.
  // 다른 화면에서는 어디서든 등록으로 갈 수 있도록 그대로 둔다.
  const onDashboard = useRouterState({ select: (state) => state.location.pathname === '/' })

  return (
    <header className="sticky top-3 z-20 mt-3 px-4 sm:px-6">
      <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 rounded-2xl border border-border bg-card/82 py-2 pr-2 pl-4 backdrop-blur-md">
        <Link to="/" className="title-3 inline-flex items-center gap-2 rounded-md whitespace-nowrap no-underline">
          <BrandMark />
          {APP_NAME}
        </Link>
        <nav aria-label="주요 메뉴" className="flex gap-1">
          <Link to="/" activeOptions={{ exact: true, includeSearch: false }} className={NAV_LINK}>
            전체 현황
          </Link>
          {!onDashboard && (
            <Link to="/postings/new" className={NAV_LINK}>
              공고 등록
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}

const BANNER = 'flex items-start gap-3 rounded-xl px-4 py-3 max-sm:flex-wrap'

function StatusBanners() {
  const saveError = useAtomValue(saveErrorAtom)
  const [loadErrorDismissed, setLoadErrorDismissed] = useAtom(loadErrorDismissedAtom)
  const { error: loadError } = usePostingsQuery()
  const { retrySave } = usePostingActions()
  const showLoadError = loadError && !loadErrorDismissed

  return (
    <div
      role="alert"
      className={cn('mx-auto mt-6 grid max-w-[1120px] gap-3 px-4 sm:px-6', !saveError && !showLoadError && 'hidden')}
    >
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
      {showLoadError && (
        <Alert role={undefined} className={cn(BANNER, 'border-warning-border bg-warning-soft text-warning-fg')}>
          <CircleAlert className="mt-0.5 size-5 shrink-0" />
          <div className="grid flex-1 gap-0.5">
            <AlertTitle className="title-4">저장된 기록을 불러오는 중 문제가 생겼습니다</AlertTitle>
            <AlertDescription className="caption-2 text-foreground">{loadError}</AlertDescription>
          </div>
          <Button
            variant="outline"
            size="icon"
            aria-label="불러오기 문제 안내 닫기"
            onClick={() => setLoadErrorDismissed(true)}
          >
            <X />
          </Button>
        </Alert>
      )}
    </div>
  )
}

function BrandMark() {
  return (
    <svg className="shrink-0" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <rect width="28" height="28" rx="8" className="fill-ink" />
      {/* 로고 심볼: 잉크 바탕 위의 라임 선과 점 */}
      <path d="M8 10h12M8 14h8M8 18h5" className="stroke-brand" strokeWidth="2" strokeLinecap="round" />
      <circle cx="19.5" cy="18" r="2.5" className="fill-brand" />
    </svg>
  )
}
