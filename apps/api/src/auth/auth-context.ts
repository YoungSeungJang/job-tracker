import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common'
import type { Request } from 'express'
import type { LoginProvider } from '../database/entities/login-identity.entity.js'

/** 세션 가드가 요청에 붙이는 로그인 정보. 사용자 id는 이 값만 믿는다(URL·본문의 사용자 id는 받지 않는다). */
export interface AuthContext {
  userId: string
  provider: LoginProvider
  expiresAt: Date
}

export type AuthedRequest = Request & { auth?: AuthContext }

export const PUBLIC_ROUTE = 'auth:public'

/** 로그인 없이 부를 수 있는 경로(로그인 시작·콜백, 상태 확인 등) */
export const Public = () => SetMetadata(PUBLIC_ROUTE, true)

/** 컨트롤러 인자로 현재 사용자 정보를 받는다 */
export const CurrentAuth = createParamDecorator((_data: unknown, context: ExecutionContext): AuthContext => {
  const request = context.switchToHttp().getRequest<AuthedRequest>()
  if (!request.auth) throw new Error('세션 가드를 거치지 않은 요청입니다.')
  return request.auth
})
