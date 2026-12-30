import { Body, Controller, Get, HttpCode, Inject, Param, Post, Req, Res } from '@nestjs/common'
import type { Request, Response } from 'express'
import { z } from 'zod'
import { APP_CONFIG, type AppConfig } from '../config.js'
import { apiError } from '../common/errors.js'
import { ZodPipe } from '../common/zod.pipe.js'
import { CurrentAuth, Public, type AuthContext } from './auth-context.js'
import { OidcService, type OidcProvider, type PendingLogin } from './oidc.service.js'
import { SESSION_COOKIE, SessionService } from './session.service.js'
import { signValue, verifyValue } from './signed-cookie.js'

const PENDING_COOKIE = 'jt_oauth'
const PROVIDERS: readonly OidcProvider[] = ['google', 'kakao']

const devLoginSchema = z.object({
  /** 개발용 계정 이름. 다른 이름은 다른 사용자다(격리 확인용). */
  name: z.string().trim().regex(/^[a-z0-9-]{1,32}$/, '영문 소문자, 숫자, -만 쓸 수 있습니다.').default('local'),
})

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly sessions: SessionService,
    private readonly oidc: OidcService,
  ) {}

  /** 로그인 화면이 버튼을 그릴 때 쓴다. 설정되지 않은 제공자는 false. */
  @Public()
  @Get('providers')
  providers() {
    return { google: this.oidc.isConfigured('google'), kakao: this.oidc.isConfigured('kakao'), dev: this.config.devLogin }
  }

  @Get('me')
  me(@CurrentAuth() auth: AuthContext) {
    return { user: { id: auth.userId }, provider: auth.provider, expiresAt: auth.expiresAt.toISOString() }
  }

  /** 제공자 로그인 화면으로 보낸다. state·nonce·PKCE 값은 10분짜리 서명 쿠키에 둔다. */
  @Public()
  @Get(':provider/start')
  async start(@Param('provider') provider: string, @Res() response: Response) {
    const name = this.provider(provider)
    if (!this.oidc.isConfigured(name)) return response.redirect(this.loginUrl('not_configured'))
    try {
      const { url, pending } = await this.oidc.start(name)
      response.cookie(PENDING_COOKIE, signValue(pending, this.config.cookieSecret), {
        httpOnly: true,
        sameSite: 'lax',
        secure: this.config.production,
        path: '/api/auth',
        maxAge: 10 * 60 * 1000,
      })
      return response.redirect(url.href)
    } catch {
      return response.redirect(this.loginUrl('failed'))
    }
  }

  /** 제공자가 돌려보낸 콜백. 검증에 성공하면 세션을 만들고 화면으로 돌아간다. 실패 이유는 화면에 노출하지 않는다. */
  @Public()
  @Get(':provider/callback')
  async callback(@Param('provider') provider: string, @Req() request: Request, @Res() response: Response) {
    const name = this.provider(provider)
    const pending = verifyValue<PendingLogin>(request.cookies?.[PENDING_COOKIE], this.config.cookieSecret)
    response.clearCookie(PENDING_COOKIE, { path: '/api/auth' })
    if (!pending || pending.provider !== name || pending.exp < Date.now()) return response.redirect(this.loginUrl('failed'))
    if (typeof request.query.error === 'string') return response.redirect(this.loginUrl('cancelled'))
    try {
      const query = request.url.slice(request.url.indexOf('?'))
      const subject = await this.oidc.finish(pending, query.startsWith('?') ? query : '')
      await this.signIn(response, name, subject)
      return response.redirect(`${this.config.appOrigin}/workspace`)
    } catch {
      return response.redirect(this.loginUrl('failed'))
    }
  }

  /** 개발 전용 로그인. 운영이거나 DEV_LOGIN이 꺼져 있으면 없는 경로처럼 응답한다. */
  @Public()
  @Post('dev-login')
  async devLogin(@Body(new ZodPipe(devLoginSchema)) body: z.output<typeof devLoginSchema>, @Res({ passthrough: true }) response: Response) {
    if (!this.config.devLogin) throw apiError(404, 'not_found', '없는 경로입니다.')
    const { expiresAt } = await this.signIn(response, 'dev', body.name)
    return { provider: 'dev', expiresAt: expiresAt.toISOString() }
  }

  /** 서버 세션을 바로 폐기하고 쿠키를 지운다. 세션이 없어도 성공으로 응답한다. */
  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.sessions.destroy(request.cookies?.[SESSION_COOKIE])
    response.clearCookie(SESSION_COOKIE, this.sessions.cookieOptions())
  }

  private async signIn(response: Response, provider: OidcProvider | 'dev', subject: string) {
    const userId = await this.sessions.findOrCreateUser(provider, subject)
    const session = await this.sessions.create(userId, provider)
    response.cookie(SESSION_COOKIE, session.token, this.sessions.cookieOptions(session.expiresAt))
    return session
  }

  private provider(value: string): OidcProvider {
    if ((PROVIDERS as readonly string[]).includes(value)) return value as OidcProvider
    throw apiError(404, 'not_found', '없는 로그인 제공자입니다.')
  }

  /** 화면의 로그인 안내로 돌아가는 주소. 이유 코드만 넘긴다. */
  private loginUrl(reason: 'failed' | 'cancelled' | 'not_configured'): string {
    return `${this.config.appOrigin}/login?login_error=${reason}`
  }
}
