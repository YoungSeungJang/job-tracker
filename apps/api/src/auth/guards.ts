import { Inject, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { APP_CONFIG, type AppConfig } from '../config.js'
import { apiError } from '../common/errors.js'
import { PUBLIC_ROUTE, type AuthedRequest } from './auth-context.js'
import { SESSION_COOKIE, SessionService } from './session.service.js'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * 변경 요청(POST·PUT·PATCH·DELETE)은 Origin이 화면 주소와 같을 때만 받는다.
 * 세션 쿠키의 SameSite=Lax와 함께 다른 사이트에서 보낸 위조 요청을 막는다.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthedRequest>()
    if (SAFE_METHODS.has(request.method)) return true
    if (request.headers.origin === this.config.appOrigin) return true
    throw apiError(403, 'forbidden_origin', '허용하지 않은 출처의 요청입니다.')
  }
}

/** @Public()이 아닌 모든 경로는 유효한 세션이 있어야 한다. */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE, [context.getHandler(), context.getClass()])
    if (isPublic) return true
    const request = context.switchToHttp().getRequest<AuthedRequest>()
    const auth = await this.sessions.resolve(request.cookies?.[SESSION_COOKIE])
    if (!auth) throw apiError(401, 'unauthenticated', '로그인이 필요합니다.')
    request.auth = auth
    return true
  }
}
