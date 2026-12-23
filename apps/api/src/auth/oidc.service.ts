import { Inject, Injectable } from '@nestjs/common'
import * as client from 'openid-client'
import { APP_CONFIG, type AppConfig } from '../config.js'

export type OidcProvider = 'google' | 'kakao'

const ISSUERS: Record<OidcProvider, string> = {
  google: 'https://accounts.google.com',
  kakao: 'https://kauth.kakao.com',
}

/** 로그인 시작과 콜백 사이에 서명 쿠키로 보관하는 값 */
export interface PendingLogin {
  provider: OidcProvider
  state: string
  nonce: string
  verifier: string
  /** 만료 시각(ms) */
  exp: number
}

/**
 * 구글·카카오 OpenID Connect 인가 코드 흐름(PKCE S256, state, nonce).
 * 콜백에서 ID 토큰의 서명·발급자·대상·nonce를 openid-client가 검증한 뒤 sub만 쓴다.
 * 제공자 액세스 토큰은 저장하지 않는다.
 */
@Injectable()
export class OidcService {
  private readonly configs = new Map<OidcProvider, Promise<client.Configuration>>()

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  isConfigured(provider: OidcProvider): boolean {
    return provider === 'google' ? Boolean(this.config.google) : Boolean(this.config.kakao)
  }

  redirectUri(provider: OidcProvider): string {
    return `${this.config.appOrigin}/api/auth/${provider}/callback`
  }

  async start(provider: OidcProvider): Promise<{ url: URL; pending: PendingLogin }> {
    const configuration = await this.configuration(provider)
    const verifier = client.randomPKCECodeVerifier()
    const pending: PendingLogin = {
      provider,
      state: client.randomState(),
      nonce: client.randomNonce(),
      verifier,
      exp: Date.now() + 10 * 60 * 1000,
    }
    const url = client.buildAuthorizationUrl(configuration, {
      redirect_uri: this.redirectUri(provider),
      scope: 'openid',
      code_challenge: await client.calculatePKCECodeChallenge(verifier),
      code_challenge_method: 'S256',
      state: pending.state,
      nonce: pending.nonce,
    })
    return { url, pending }
  }

  /** 콜백 주소(쿼리 포함)를 검증하고 제공자의 사용자 식별자(sub)를 돌려준다. */
  async finish(pending: PendingLogin, callbackQuery: string): Promise<string> {
    const configuration = await this.configuration(pending.provider)
    const currentUrl = new URL(`${this.redirectUri(pending.provider)}${callbackQuery}`)
    const tokens = await client.authorizationCodeGrant(configuration, currentUrl, {
      pkceCodeVerifier: pending.verifier,
      expectedState: pending.state,
      expectedNonce: pending.nonce,
      idTokenExpected: true,
    })
    const subject = tokens.claims()?.sub
    if (!subject) throw new Error('ID 토큰에 sub가 없습니다.')
    return subject
  }

  private configuration(provider: OidcProvider): Promise<client.Configuration> {
    let configuration = this.configs.get(provider)
    if (!configuration) {
      configuration = this.discover(provider)
      // 발견에 실패하면 다음 요청에서 다시 시도한다.
      configuration.catch(() => this.configs.delete(provider))
      this.configs.set(provider, configuration)
    }
    return configuration
  }

  private async discover(provider: OidcProvider): Promise<client.Configuration> {
    const issuer = new URL(ISSUERS[provider])
    if (provider === 'google') {
      const google = this.config.google
      if (!google) throw new Error('구글 로그인이 설정되지 않았습니다.')
      return client.discovery(issuer, google.clientId, undefined, client.ClientSecretPost(google.clientSecret))
    }
    const kakao = this.config.kakao
    if (!kakao) throw new Error('카카오 로그인이 설정되지 않았습니다.')
    return client.discovery(issuer, kakao.clientId, undefined, kakao.clientSecret ? client.ClientSecretPost(kakao.clientSecret) : client.None())
  }
}
