import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm'
import type { LoginProvider } from './login-identity.entity.js'
import type { User } from './user.entity.js'

/** 로그인 세션. 브라우저 쿠키의 원문 대신 SHA-256 해시만 저장한다. */
@Entity('sessions')
export class Session {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string

  @ManyToOne('User', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User

  @Index('uq_sessions_token_hash', { unique: true })
  @Column({ name: 'token_hash', type: 'varchar', length: 64 })
  tokenHash: string

  /** 로그인에 쓴 제공자. 화면에 어느 계정으로 들어왔는지 보여 줄 때 쓴다. */
  @Column({ type: 'varchar', length: 16 })
  provider: LoginProvider

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date

  /** 발급 시점부터 24시간. 활동해도 늘리지 않는다. */
  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date
}
