import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm'
import type { User } from './user.entity.js'

export type LoginProvider = 'google' | 'kakao' | 'dev'

/**
 * 외부 로그인 신원. (provider, subject)가 서비스 사용자 하나를 가리킨다.
 * 이메일이 같아도 제공자가 다르면 다른 사용자다(계정 연결 없음).
 */
@Entity('login_identities')
@Unique('uq_login_identities_provider_subject', ['provider', 'subject'])
export class LoginIdentity {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string

  @ManyToOne('User', (user: User) => user.identities, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User

  @Column({ type: 'varchar', length: 16 })
  provider: LoginProvider

  @Column({ type: 'varchar', length: 255 })
  subject: string

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date
}
