import { useEffect, useMemo, useState } from 'react'

export type Route =
  | { name: 'dashboard' }
  | { name: 'new' }
  | { name: 'detail'; id: string }
  | { name: 'edit'; id: string }
  | { name: 'notFound' }

export const paths = {
  dashboard: '#/',
  newPosting: '#/new',
  detail: (id: string) => `#/postings/${encodeURIComponent(id)}`,
  edit: (id: string) => `#/postings/${encodeURIComponent(id)}/edit`,
}

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/'
  if (path === '/' || path === '') return { name: 'dashboard' }
  if (path === '/new') return { name: 'new' }
  const match = /^\/postings\/([^/]+)(\/edit)?$/.exec(path)
  if (match) {
    let id: string
    try {
      id = decodeURIComponent(match[1])
    } catch {
      return { name: 'notFound' }
    }
    return match[2] ? { name: 'edit', id } : { name: 'detail', id }
  }
  return { name: 'notFound' }
}

const listeners = new Set<(hash: string) => void>()

/**
 * 해시를 바꾸고 구독 중인 화면 상태도 즉시 갱신한다.
 * hashchange 이벤트를 기다리지 않으므로 같은 이벤트에서 바뀐 데이터와 화면 전환이 함께 반영된다.
 */
export function navigate(path: string): void {
  if (window.location.hash !== path) window.location.hash = path
  for (const listener of listeners) listener(path)
}

export function useHashRoute(): { route: Route; key: string } {
  const [hash, setHash] = useState(() => window.location.hash)
  useEffect(() => {
    const onChange = () => setHash(window.location.hash)
    listeners.add(setHash)
    window.addEventListener('hashchange', onChange)
    return () => {
      listeners.delete(setHash)
      window.removeEventListener('hashchange', onChange)
    }
  }, [])
  const route = useMemo(() => parseRoute(hash), [hash])
  return { route, key: hash || '#/' }
}
