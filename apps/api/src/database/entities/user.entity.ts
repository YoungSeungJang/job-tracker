import { CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm'
import type { LoginIdentity } from './login-identity.entity.js'

/** 서비스 사용자. 개인 기록의 소유자이며 비밀번호나 제공자 토큰을 갖지 않는다. */
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date

  @OneToMany('LoginIdentity', (identity: LoginIdentity) => identity.user)
  identities: LoginIdentity[]
}
