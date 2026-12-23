import { Inject, Injectable } from '@nestjs/common'
import { createHash, randomBytes } from 'node:crypto'
import type { CookieOptions } from 'express'
import { DataSource } from 'typeorm'
import { APP_CONFIG, type AppConfig } from '../config.js'
import { LoginIdentity, Session, User } from '../database/entities/index.js'
import type { LoginProvider } from '../database/entities/login-identity.entity.js'
import type { AuthContext } from './auth-context.js'

export const SESSION_COOKIE = 'jt_session'
/** 로그인 시점부터 24시간. 활동해도 늘리지 않는다. */
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

/**
 * 서비스 사용자와 로그인 세션.
 * - 사용자는 (제공자, sub)로 찾는다. 이메일이 같아도 제공자가 다르면 다른 사용자다.
 * - 브라우저에는 무작위 세션 토큰만 보내고, DB에는 그 SHA-256 해시만 둔다.
 */
@Injectable()
export class SessionService {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** 처음 로그인하면 사용자를 만들고, 다시 로그인하면 같은 사용자를 돌려준다. */
  async findOrCreateUser(provider: LoginProvider, subject: string): Promise<string> {
    const existing = await this.dataSource.manager.findOneBy(LoginIdentity, { provider, subject })
    if (existing) return existing.userId
    try {
      return await this.dataSource.transaction(async (manager) => {
        const user = await manager.save(manager.create(User, {}))
        await manager.insert(LoginIdentity, { userId: user.id, provider, subject })
        return user.id
      })
    } catch (error) {
      // 같은 계정으로 동시에 처음 로그인한 경우: 먼저 만든 사용자를 쓴다.
      const raced = await this.dataSource.manager.findOneBy(LoginIdentity, { provider, subject })
      if (raced) return raced.userId
      throw error
    }
  }

  async create(userId: string, provider: LoginProvider): Promise<{ token: string; expiresAt: Date }> {
    const token = randomBytes(32).toString('base64url')
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS)
    await this.dataSource.manager.insert(Session, { userId, provider, tokenHash: hashToken(token), expiresAt })
    return { token, expiresAt }
  }

  /** 유효한 세션이면 로그인 정보를, 없거나 만료됐으면 null. 만료된 세션은 이때 지운다. */
  async resolve(token: string | undefined): Promise<AuthContext | null> {
    if (!token) return null
    const session = await this.dataSource.manager.findOneBy(Session, { tokenHash: hashToken(token) })
    if (!session) return null
    if (session.expiresAt.getTime() <= Date.now()) {
      await this.dataSource.manager.delete(Session, { id: session.id })
      return null
    }
    return { userId: session.userId, provider: session.provider, expiresAt: session.expiresAt }
  }

  async destroy(token: string | undefined): Promise<void> {
    if (!token) return
    await this.dataSource.manager.delete(Session, { tokenHash: hashToken(token) })
  }

  cookieOptions(expiresAt?: Date): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.config.production,
      path: '/',
      ...(expiresAt ? { expires: expiresAt } : {}),
    }
  }
}
