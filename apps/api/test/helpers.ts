import 'reflect-metadata'
import type { NestExpressApplication } from '@nestjs/platform-express'
import request from 'supertest'
import { DataSource } from 'typeorm'
import { createApp } from '../src/app.factory.js'
import { loadConfig, type AppConfig } from '../src/config.js'
import { createDataSource } from '../src/database/data-source.js'

export const ORIGIN = 'http://localhost:5173'

export function testDatabaseUrl(): string {
  return process.env.TEST_DATABASE_URL ?? 'postgres://jobtracker:jobtracker@127.0.0.1:5433/jobtracker_test'
}

export function testConfig(overrides: Partial<NodeJS.ProcessEnv> = {}): AppConfig {
  return loadConfig({
    NODE_ENV: 'test',
    DATABASE_URL: testDatabaseUrl(),
    APP_ORIGIN: ORIGIN,
    AUTH_COOKIE_SECRET: 'test-secret-test-secret-test-secret-0000',
    DEV_LOGIN: 'true',
    ...overrides,
  })
}

/** 테스트 데이터베이스를 비우고 마이그레이션을 처음부터 적용한다(자동 동기화를 쓰지 않는 운영 경로와 같다). */
export async function resetDatabase(): Promise<void> {
  const dataSource = createDataSource(testDatabaseUrl())
  await dataSource.initialize()
  try {
    await dataSource.query('DROP SCHEMA public CASCADE')
    await dataSource.query('CREATE SCHEMA public')
    await dataSource.runMigrations({ transaction: 'each' })
  } finally {
    await dataSource.destroy()
  }
}

export async function startApp(config = testConfig()): Promise<{ app: NestExpressApplication; db: DataSource }> {
  const app = await createApp(config)
  app.useLogger(false)
  await app.init()
  return { app, db: app.get(DataSource) }
}

/** 개발 전용 로그인으로 세션 쿠키를 가진 에이전트를 만든다. 이름이 다르면 다른 사용자다. */
export async function login(app: NestExpressApplication, name: string) {
  const agent = request.agent(app.getHttpServer())
  await agent.post('/api/auth/dev-login').set('Origin', ORIGIN).send({ name }).expect(201)
  return agent
}

let sequence = 0

/** 하위 기록 id는 전체에서 고유해야 하므로(화면은 UUID를 만든다) 부를 때마다 새 id를 쓴다. */
export function postingInput(overrides: Record<string, unknown> = {}) {
  const n = ++sequence
  return {
    company: '가온핀테크',
    role: '백엔드 개발자',
    url: 'https://careers.example.com/jobs/1',
    deadline: '2026-12-31',
    status: 'applied',
    stages: [
      { id: `stage-doc-${n}`, name: '서류 전형', date: '', result: 'passed' },
      { id: `stage-int-${n}`, name: '1차 면접', date: '2027-01-05', result: 'pending' },
    ],
    requirements: [{ id: `req-${n}`, kind: 'qualification', text: 'Node.js 경험', experience: '사내 API 개발' }],
    expectedQuestions: [{ id: `eq-${n}`, question: '트랜잭션 격리 수준은?', note: '' }],
    interviews: [{ id: `round-${n}`, name: '1차 면접', date: '2027-01-05', questions: [{ id: `iq-${n}`, question: '자기소개', note: '1분' }] }],
    ...overrides,
  }
}
