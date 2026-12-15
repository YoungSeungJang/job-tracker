import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import './App.css'
import { AlertIcon, ArrowLeftIcon, CheckIcon, CloseIcon } from './components/Icons'
import { DEFAULT_FILTERS, DEFAULT_FIRST_STAGE } from './labels'
import { navigate, paths, useHashRoute, type Route } from './router'
import { createSamplePostings } from './sampleData'
import { loadPostings, parseStoredValue, savePostings, STORAGE_KEY } from './storage'
import type { ListFilters, Posting, UpdatePosting } from './types'
import { createId, nowIso } from './utils'
import { Dashboard } from './views/Dashboard'
import { PostingDetail } from './views/PostingDetail'
import { PostingForm, type PostingFormValues } from './views/PostingForm'

interface Toast {
  id: number
  message: string
}

const APP_NAME = '취업 준비 현황'

function findPosting(route: Route, postings: Posting[]): Posting | undefined {
  if (route.name !== 'detail' && route.name !== 'edit') return undefined
  return postings.find((posting) => posting.id === route.id)
}

export default function App() {
  const [initial] = useState(loadPostings)
  const [postings, setPostings] = useState<Posting[]>(initial.postings)
  const postingsRef = useRef<Posting[]>(initial.postings)
  const [loadError, setLoadError] = useState<string | null>(initial.error)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const toastSeq = useRef(0)
  const [filters, setFilters] = useState<ListFilters>(DEFAULT_FILTERS)
  const { route, key } = useHashRoute()
  const previousKey = useRef(key)

  const showToast = useCallback((message: string) => {
    toastSeq.current += 1
    setToast({ id: toastSeq.current, message })
  }, [])

  /** 메모리 상태를 바꾸고 곧바로 브라우저 저장소에 기록한다 */
  const commit = useCallback(
    (next: Posting[], message: string) => {
      postingsRef.current = next
      setPostings(next)
      const result = savePostings(next)
      if (result.ok) {
        setSaveError(null)
        showToast(message)
      } else {
        setToast(null)
        setSaveError(result.message)
      }
    },
    [showToast],
  )

  const retrySave = () => {
    const result = savePostings(postingsRef.current)
    if (result.ok) {
      setSaveError(null)
      showToast('저장하지 못했던 변경 사항을 저장했습니다.')
    } else {
      setSaveError(result.message)
    }
  }

  /* 성공 안내는 잠시 뒤 사라진다. 오류는 사용자가 닫거나 해결할 때까지 남는다. */
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4500)
    return () => window.clearTimeout(timer)
  }, [toast])

  /* 다른 탭에서 저장한 내용 반영 */
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return
      const next = parseStoredValue(event.newValue)
      if (!next) return
      postingsRef.current = next
      setPostings(next)
      showToast('다른 탭에서 바꾼 내용을 불러왔습니다.')
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [showToast])

  /* 화면이 바뀌면 맨 위로 이동하고 제목으로 포커스를 옮긴다 */
  useEffect(() => {
    if (previousKey.current === key) return
    previousKey.current = key
    window.scrollTo(0, 0)
    document.getElementById('page-title')?.focus({ preventScroll: true })
  }, [key])

  const current = findPosting(route, postings)

  useEffect(() => {
    let title = APP_NAME
    if (route.name === 'new') title = `공고 등록 · ${APP_NAME}`
    else if (current && route.name === 'edit') title = `${current.company} 기본 정보 수정 · ${APP_NAME}`
    else if (current) title = `${current.company} ${current.role} · ${APP_NAME}`
    else if (route.name !== 'dashboard') title = `공고를 찾을 수 없습니다 · ${APP_NAME}`
    document.title = title
  }, [route, current])

  const handleCreate = (values: PostingFormValues) => {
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
    commit([posting, ...postingsRef.current], `${posting.company} ${posting.role} 공고를 등록했습니다.`)
    navigate(paths.detail(posting.id))
  }

  const updatePosting =
    (id: string): UpdatePosting =>
    (updater, message) => {
      commit(
        postingsRef.current.map((posting) =>
          posting.id === id ? { ...updater(posting), id: posting.id, updatedAt: nowIso() } : posting,
        ),
        message,
      )
    }

  const handleEdit = (id: string, values: PostingFormValues) => {
    const { company, role, url, deadline } = values
    updatePosting(id)((posting) => ({ ...posting, company, role, url, deadline }), '기본 정보를 저장했습니다.')
    navigate(paths.detail(id))
  }

  const handleDelete = (posting: Posting) => {
    commit(
      postingsRef.current.filter((item) => item.id !== posting.id),
      `${posting.company} ${posting.role} 공고를 삭제했습니다.`,
    )
    navigate(paths.dashboard)
  }

  const handleLoadSamples = () => {
    const samples = createSamplePostings()
    commit(
      [...postingsRef.current.filter((posting) => !posting.isSample), ...samples],
      `예시 공고 ${samples.length}건을 불러왔습니다. 예시에는 ‘예시’ 표시가 붙습니다.`,
    )
  }

  const handleClearSamples = () => {
    commit(
      postingsRef.current.filter((posting) => !posting.isSample),
      '예시 공고를 모두 지웠습니다. 직접 등록한 공고는 그대로 남아 있습니다.',
    )
  }

  const skipToMain = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    document.getElementById('main')?.focus()
  }

  let view
  if (route.name === 'dashboard') {
    view = (
      <Dashboard
        postings={postings}
        filters={filters}
        onFiltersChange={setFilters}
        onLoadSamples={handleLoadSamples}
        onClearSamples={handleClearSamples}
      />
    )
  } else if (route.name === 'new') {
    view = <PostingForm key="new" mode="new" cancelHref={paths.dashboard} onSubmit={handleCreate} />
  } else if (route.name === 'edit' && current) {
    view = (
      <PostingForm
        key={`edit-${current.id}`}
        mode="edit"
        posting={current}
        cancelHref={paths.detail(current.id)}
        onSubmit={(values) => handleEdit(current.id, values)}
      />
    )
  } else if (route.name === 'detail' && current) {
    view = (
      <PostingDetail
        key={current.id}
        posting={current}
        onUpdate={updatePosting(current.id)}
        onDelete={() => handleDelete(current)}
      />
    )
  } else {
    view = <NotFound />
  }

  return (
    <>
      <a className="skip-link button-sm" href="#main" onClick={skipToMain}>
        본문으로 건너뛰기
      </a>

      <header className="app-bar">
        <div className="app-bar-inner">
          <a className="brand title-3" href={paths.dashboard}>
            <BrandMark />
            {APP_NAME}
          </a>
          <nav aria-label="주요 메뉴" className="app-nav">
            <a
              className="nav-link body-5"
              href={paths.dashboard}
              aria-current={route.name === 'dashboard' ? 'page' : undefined}
            >
              전체 현황
            </a>
            <a className="nav-link body-5" href={paths.newPosting} aria-current={route.name === 'new' ? 'page' : undefined}>
              공고 등록
            </a>
          </nav>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <div role="alert" className="alert-region">
          {saveError && (
            <div className="banner banner-error">
              <AlertIcon className="banner-icon" />
              <div className="banner-body">
                <p className="title-4">저장하지 못했습니다</p>
                <p className="caption-2">{saveError}</p>
              </div>
              <div className="banner-actions">
                <button type="button" className="btn btn-secondary button-sm" onClick={retrySave}>
                  다시 저장
                </button>
              </div>
            </div>
          )}
          {loadError && (
            <div className="banner banner-warning">
              <AlertIcon className="banner-icon" />
              <div className="banner-body">
                <p className="title-4">저장된 기록을 불러오는 중 문제가 생겼습니다</p>
                <p className="caption-2">{loadError}</p>
              </div>
              <div className="banner-actions">
                <button
                  type="button"
                  className="btn btn-icon"
                  aria-label="불러오기 문제 안내 닫기"
                  onClick={() => setLoadError(null)}
                >
                  <CloseIcon width={18} height={18} />
                </button>
              </div>
            </div>
          )}
        </div>

        {view}
      </main>

      <footer className="app-footer">
        <p className="caption-2 text-muted">
          모든 기록은 지금 사용하는 브라우저의 저장소에만 보관됩니다. 다른 기기와 동기화되지 않으며 브라우저 데이터를 지우면 함께 사라집니다.
        </p>
      </footer>

      <div className="toast-region" role="status" aria-live="polite">
        {toast && (
          <div className="toast" key={toast.id}>
            <CheckIcon width={18} height={18} className="toast-icon" />
            <p className="body-5">{toast.message}</p>
            <button type="button" className="toast-close" aria-label="안내 닫기" onClick={() => setToast(null)}>
              <CloseIcon width={16} height={16} />
            </button>
          </div>
        )}
      </div>
    </>
  )
}

function NotFound() {
  return (
    <div className="page page-narrow">
      <section className="empty-start" aria-labelledby="page-title">
        <h1 id="page-title" className="heading-5" tabIndex={-1}>
          공고를 찾을 수 없습니다
        </h1>
        <p className="body-6 text-muted empty-lead">
          삭제된 공고이거나 주소가 잘못되었을 수 있습니다. 전체 현황에서 공고를 다시 찾아 주세요.
        </p>
        <div className="empty-actions">
          <a className="btn btn-primary button-md" href={paths.dashboard}>
            <ArrowLeftIcon width={18} height={18} />
            전체 현황으로
          </a>
        </div>
      </section>
    </div>
  )
}

function BrandMark() {
  return (
    <svg className="brand-mark" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <rect width="28" height="28" rx="8" fill="#2F5D57" />
      <path d="M8 10h12M8 14h8M8 18h5" stroke="#F4F1EA" strokeWidth="2" strokeLinecap="round" />
      <circle cx="19.5" cy="18" r="2.5" fill="#E9C98B" />
    </svg>
  )
}
