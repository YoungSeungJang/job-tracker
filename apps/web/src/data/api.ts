/*
 * 서버 API 호출. 개발 중에는 Vite 서버가 /api를 NestJS 서버로 프록시하므로 화면과 같은 출처로 부른다.
 * 세션은 HttpOnly 쿠키라서 화면 코드가 직접 다루지 않는다.
 */

/** 서버 오류 응답의 code. network는 서버에 닿지 못한 경우다. */
export type ApiErrorCode =
  | 'network'
  | 'unauthenticated'
  | 'forbidden_origin'
  | 'invalid_input'
  | 'not_found'
  | 'version_conflict'
  | 'id_conflict'
  | 'unknown'

export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorCode
  readonly body: Record<string, unknown>

  constructor(status: number, code: ApiErrorCode, message: string, body: Record<string, unknown> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.body = body
  }
}

let onUnauthenticated: (() => void) | null = null

/** 로그인이 끝난(만료·폐기) 것을 알게 됐을 때 부를 함수. 라우터가 앱 시작 때 한 번 등록한다. */
export function setUnauthenticatedHandler(handler: () => void) {
  onUnauthenticated = handler
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
}

export async function api<T>(path: string, { method = 'GET', body }: RequestOptions = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'network', '서버에 연결하지 못했습니다. 인터넷 연결이나 서버 상태를 확인한 뒤 다시 시도해 주세요.')
  }

  if (response.status === 204) return undefined as T
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>
  if (response.ok) return data as T

  const code = typeof data.code === 'string' ? (data.code as ApiErrorCode) : 'unknown'
  // 우리 API의 오류(code가 있는 응답)만 화면용 한국어 문구를 담는다. 그 밖의 오류(서버 내부 오류, 프록시 오류 등)는 영어 원문을 보이지 않는다.
  const message =
    code !== 'unknown' && typeof data.message === 'string' ? data.message : '요청을 처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.'
  // 현재 로그인 확인(/auth/me)의 401은 ‘로그인 전’이라는 정상 응답이다.
  if (response.status === 401 && path !== '/auth/me') onUnauthenticated?.()
  throw new ApiError(response.status, code, message, data)
}
