import { useQuery } from '@tanstack/react-query'
import { useAtomValue } from 'jotai'
import { CircleAlert } from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/data/api'
import { providersQueryOptions, startLogin, useAuthActions } from '@/data/session'
import { useDocumentTitle } from '@/hooks/use-document-title'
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
    <div className="page page-narrow">
      <section className={cn(SURFACE, 'grid gap-6')} aria-labelledby="page-title">
        <div className="grid gap-2">
          <h1 id="page-title" className="heading-4" tabIndex={-1}>
            로그인
          </h1>
          <p className="body-6 text-muted-foreground">
            공고, 전형 결과, 준비 메모를 내 계정에 저장해 다른 기기에서도 이어서 볼 수 있습니다. 로그인은 최대 24시간 유지됩니다.
          </p>
        </div>

        {notice === 'expired' && (
          <Notice title="다시 로그인해 주세요">로그인한 지 24시간이 지나 로그인이 끝났습니다. 저장된 기록은 그대로 있습니다.</Notice>
        )}
        {notice === 'signed-out' && <p className="caption-2 text-muted-foreground" role="status">로그아웃했습니다.</p>}
        {loginError && <Notice title="로그인 안내">{LOGIN_ERROR[loginError] ?? LOGIN_ERROR.failed}</Notice>}
        {providers.isError && (
          <Notice title="서버에 연결하지 못했습니다">잠시 뒤 다시 시도해 주세요. 로컬이라면 API 서버가 켜져 있는지 확인해 주세요.</Notice>
        )}

        <div className="grid gap-3">
          <ProviderButton label="구글로 계속하기" available={ready && providers.data.google} loading={!ready} onClick={() => startLogin('google')} />
          <ProviderButton label="카카오로 계속하기" available={ready && providers.data.kakao} loading={!ready} onClick={() => startLogin('kakao')} />
          {ready && !providers.data.google && !providers.data.kakao && (
            <p className="caption-2 text-muted-foreground">
              서버에 구글·카카오 로그인 설정이 없어 지금은 쓸 수 없습니다. apps/api/.env의 GOOGLE_CLIENT_ID, KAKAO_CLIENT_ID를 확인해 주세요.
            </p>
          )}
        </div>

        <ul className="caption-2 grid list-disc gap-1 pl-5 text-ink-secondary">
          <li>구글과 카카오로 각각 로그인하면 서로 다른 계정으로 시작합니다. 한쪽에서 저장한 기록은 다른 쪽에 보이지 않습니다.</li>
          <li>이전에 이 브라우저에만 저장한 기록과 예시 공고는 옮겨 오지 않습니다. 새 계정은 빈 기록으로 시작합니다.</li>
        </ul>

        {ready && providers.data.dev && (
          <div className="grid gap-2 border-t border-border pt-4">
            <Button
              variant="ghost"
              className="justify-self-start"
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
            <p className="caption-2 text-muted-foreground">로컬 개발 전용입니다. 운영 환경에서는 나타나지 않습니다.</p>
            {devError && (
              <p className="caption-2 text-error" role="alert">
                {devError}
              </p>
            )}
          </div>
        )}
      </section>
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
