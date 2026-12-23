import { z } from 'zod'

/**
 * 서버 설정. 환경 변수만 읽고, 형식이 틀리면 시작하지 않는다.
 * 구글·카카오 자격 증명은 비어 있어도 되며, 비어 있는 제공자는 로그인 화면에서 쓸 수 없다고 안내한다.
 */
const optional = z
  .string()
  .optional()
  .transform((value) => (value && value.trim() ? value.trim() : undefined))

const schema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL이 필요합니다.'),
  APP_ORIGIN: z.url().default('http://localhost:5173'),
  AUTH_COOKIE_SECRET: z.string().min(32, 'AUTH_COOKIE_SECRET은 32자 이상이어야 합니다.'),
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  KAKAO_CLIENT_ID: optional,
  KAKAO_CLIENT_SECRET: optional,
  DEV_LOGIN: optional,
})

export interface AppConfig {
  production: boolean
  port: number
  databaseUrl: string
  /** 화면의 출처. 예: http://localhost:5173 */
  appOrigin: string
  cookieSecret: string
  google?: { clientId: string; clientSecret: string }
  kakao?: { clientId: string; clientSecret?: string }
  /** 개발 전용 로그인. 운영(NODE_ENV=production)에서는 설정과 상관없이 꺼진다. */
  devLogin: boolean
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = schema.safeParse(env)
  if (!parsed.success) {
    const lines = parsed.error.issues.map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
    throw new Error(`서버 설정을 확인해 주세요.\n${lines.join('\n')}`)
  }
  const value = parsed.data
  const production = value.NODE_ENV === 'production'
  return {
    production,
    port: value.PORT,
    databaseUrl: value.DATABASE_URL,
    appOrigin: new URL(value.APP_ORIGIN).origin,
    cookieSecret: value.AUTH_COOKIE_SECRET,
    google:
      value.GOOGLE_CLIENT_ID && value.GOOGLE_CLIENT_SECRET
        ? { clientId: value.GOOGLE_CLIENT_ID, clientSecret: value.GOOGLE_CLIENT_SECRET }
        : undefined,
    kakao: value.KAKAO_CLIENT_ID ? { clientId: value.KAKAO_CLIENT_ID, clientSecret: value.KAKAO_CLIENT_SECRET } : undefined,
    devLogin: !production && value.DEV_LOGIN === 'true',
  }
}

/** Nest 의존성 주입 토큰 */
export const APP_CONFIG = Symbol('APP_CONFIG')
