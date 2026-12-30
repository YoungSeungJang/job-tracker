import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useAtomValue } from 'jotai'
import { ArrowLeft, CircleAlert } from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { BrandMark } from '@/components/brand-mark'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/data/api'
import { providersQueryOptions, startLogin, useAuthActions } from '@/data/session'
import { APP_NAME, useDocumentTitle } from '@/hooks/use-document-title'
import { cn, SURFACE } from '@/lib/utils'
import { authNoticeAtom } from '@/store/ui'

/** 서버가 로그인 콜백 뒤 돌려보낼 때 붙이는 이유 코드(?login_error=) */
const LOGIN_ERROR: Record<string, string> = {
  failed: '로그인하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
  cancelled: '로그인을 취소했습니다.',
  not_configured: '이 로그인 방법은 아직 서버에 설정되지 않았습니다.',
}

/**
 * 로그인 화면. 구글·카카오로 로그인하며 서비스 비밀번호는 받지 않는다.
 * 두 제공자는 서로 다른 계정으로 시작한다는 점과, 이 브라우저에만 있던 기록을 옮기지 않는다는 점을 알린다.
 */
export function LoginPage() {
  useDocumentTitle('로그인')
  const notice = useAtomValue(authNoticeAtom)
  const providers = useQuery(providersQueryOptions)
  const { devLogin } = useAuthActions()
  const [loginError] = useState(() => new URLSearchParams(window.location.search).get('login_error'))
  const [devPending, setDevPending] = useState(false)
  const [devError, setDevError] = useState<string | null>(null)
  const ready = providers.isSuccess

  return (
    <div className="page">
      <Link to="/" className="body-5 inline-flex w-fit items-center gap-2 text-ink-secondary no-underline hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" />
        메인으로 돌아가기
      </Link>
      <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
        <section className="flex min-h-64 flex-col justify-between gap-10 rounded-2xl bg-ink p-6 text-white sm:p-8 lg:min-h-[36rem]" aria-label={`${APP_NAME} 소개`}>
          <div className="flex items-center gap-3">
            <BrandMark inverse className="size-10" />
            <span className="brand-wordmark">{APP_NAME}</span>
          </div>
          <div className="grid gap-4">
            <p className="caption-3 text-lime">나의 취업 준비 공간</p>
            <p className="heading-4 text-white">지원의 모든 순간을<br />한눈에.</p>
            <p className="body-3 max-w-sm text-white/75">
              지원할 공고부터 전형 결과와 면접 질문까지, 내 기록을 한곳에 모아 보세요.
            </p>
          </div>
          <p className="caption-2 text-white/60">공고 저장 · 전형 관리 · 면접 기록</p>
        </section>

        <section className={cn(SURFACE, 'grid content-center gap-6 p-6 sm:p-8')} aria-labelledby="page-title">
          <div className="grid gap-2">
            <h1 id="page-title" className="heading-4" tabIndex={-1}>로그인</h1>
            <p className="body-6 text-muted-foreground">
              내 계정에 기록을 저장하고 다른 기기에서도 이어서 확인하세요. 로그인은 최대 24시간 유지됩니다.
            </p>
          </div>

          {notice === 'expired' && (
            <Notice title="다시 로그인해 주세요">로그인한 지 24시간이 지나 로그인이 끝났습니다. 저장된 기록은 그대로 있습니다.</Notice>
          )}
          {notice === 'signed-out' && <p className="caption-2 text-muted-foreground" role="status">로그아웃했습니다.</p>}
          {loginError && <Notice title="로그인 안내">{LOGIN_ERROR[loginError] ?? LOGIN_ERROR.failed}</Notice>}
          {providers.isError && (
            <Notice title="서버에 연결하지 못했습니다">잠시 뒤 다시 시도해 주세요.</Notice>
          )}

          <div className="grid gap-3">
            <ProviderButton label="구글로 계속하기" available={ready && providers.data.google} loading={!ready} onClick={() => startLogin('google')} />
            <ProviderButton label="카카오로 계속하기" available={ready && providers.data.kakao} loading={!ready} onClick={() => startLogin('kakao')} />
            {ready && !providers.data.google && !providers.data.kakao && (
              <p className="caption-2 text-muted-foreground" role="status">
                {providers.data.dev ? '구글·카카오 로그인은 준비 중입니다. 지금은 개발용 계정으로 화면을 확인할 수 있습니다.' : '현재 로그인할 수 없습니다. 잠시 뒤 다시 시도해 주세요.'}
              </p>
            )}
          </div>

          {ready && providers.data.dev && (
            <div className="grid gap-2 border-t border-border pt-5">
              <Button
                variant={!providers.data.google && !providers.data.kakao ? 'default' : 'secondary'}
                className="w-full"
                disabled={devPending}
                onClick={() => {
                  setDevPending(true)
                  setDevError(null)
                  devLogin()
                    .catch((error: unknown) => setDevError(error instanceof ApiError ? error.message : '로그인하지 못했습니다.'))
                    .finally(() => setDevPending(false))
                }}
              >
                개발용 계정으로 로그인
              </Button>
              <p className="caption-2 text-muted-foreground">로컬 개발 환경에서만 사용할 수 있습니다.</p>
              {devError && <p className="caption-2 text-error" role="alert">{devError}</p>}
            </div>
          )}

          <div className="grid gap-1 border-t border-border pt-5">
            <p className="caption-2 text-ink-secondary">구글과 카카오는 각각 별도 계정입니다. 기록은 계정 간에 공유되지 않습니다.</p>
            <p className="caption-2 text-muted-foreground">이 브라우저에만 저장했던 이전 기록과 예시 공고는 새 계정으로 옮겨지지 않습니다.</p>
          </div>
        </section>
      </div>
    </div>
  )
}

function ProviderButton({ label, available, loading, onClick }: { label: string; available: boolean; loading: boolean; onClick: () => void }) {
  return (
    <Button variant="secondary" className="w-full" disabled={!available} aria-busy={loading || undefined} onClick={onClick}>
      {label}
    </Button>
  )
}

function Notice({ title, children }: { title: string; children: string }) {
  return (
    <Alert className="flex items-start gap-3 rounded-xl border-warning-border bg-warning-soft px-4 py-3 text-warning-fg">
      <CircleAlert className="mt-0.5 size-5 shrink-0" />
      <div className="grid gap-0.5">
        <AlertTitle className="title-4">{title}</AlertTitle>
        <AlertDescription className="caption-2 text-foreground">{children}</AlertDescription>
      </div>
    </Alert>
  )
}
