import { createHmac, timingSafeEqual } from 'node:crypto'

/** 짧게 쓰는 서명 쿠키 값: base64url(JSON).HMAC-SHA256. 내용은 숨기지 않으므로 비밀값을 담지 않는다. */
export function signValue(payload: object, secret: string): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`
}

export function verifyValue<T>(value: unknown, secret: string): T | null {
  if (typeof value !== 'string') return null
  const [body, signature, extra] = value.split('.')
  if (!body || !signature || extra !== undefined) return null
  const expected = Buffer.from(createHmac('sha256', secret).update(body).digest('base64url'))
  const actual = Buffer.from(signature)
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T
  } catch {
    return null
  }
}
