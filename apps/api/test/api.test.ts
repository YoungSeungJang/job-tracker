import type { NestExpressApplication } from '@nestjs/platform-express'
import request from 'supertest'
import type { DataSource } from 'typeorm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { SessionService } from '../src/auth/session.service.js'
import { loadConfig } from '../src/config.js'
import { login, ORIGIN, postingInput, resetDatabase, startApp, testConfig } from './helpers.js'

let app: NestExpressApplication
let db: DataSource

beforeAll(async () => {
  await resetDatabase()
  ;({ app, db } = await startApp())
})

afterAll(async () => {
  await app?.close()
})

beforeEach(async () => {
  await db.query('TRUNCATE users CASCADE')
})

const server = () => app.getHttpServer()

async function createPosting(agent: Awaited<ReturnType<typeof login>>, overrides: Record<string, unknown> = {}) {
  const response = await agent.post('/api/postings').set('Origin', ORIGIN).send(postingInput(overrides)).expect(201)
  return response.body as { id: string; version: number } & Record<string, unknown>
}

describe('인증과 세션', () => {
  it('로그인하지 않은 요청은 401로 거부한다', async () => {
    await request(server()).get('/api/postings').expect(401, { statusCode: 401, code: 'unauthenticated', message: '로그인이 필요합니다.' })
    await request(server()).get('/api/auth/me').expect(401)
    await request(server()).post('/api/postings').set('Origin', ORIGIN).send(postingInput()).expect(401)
  })

  it('변경 요청은 화면 주소의 Origin이 있어야 한다', async () => {
    const agent = await login(app, 'alice')
    const missing = await agent.post('/api/postings').send(postingInput()).expect(403)
    expect(missing.body.code).toBe('forbidden_origin')
    await agent.post('/api/postings').set('Origin', 'https://evil.example').send(postingInput()).expect(403)
  })

  it('세션 쿠키는 HttpOnly·SameSite=Lax이고 DB에는 토큰 원문이 없다', async () => {
    const response = await request(server()).post('/api/auth/dev-login').set('Origin', ORIGIN).send({ name: 'alice' }).expect(201)
    const cookie = String(response.headers['set-cookie'])
    expect(cookie).toMatch(/jt_session=/)
    expect(cookie).toMatch(/HttpOnly/i)
    expect(cookie).toMatch(/SameSite=Lax/i)
    const token = /jt_session=([^;]+)/.exec(cookie)?.[1]
    const rows = (await db.query('SELECT token_hash FROM sessions')) as { token_hash: string }[]
    expect(rows).toHaveLength(1)
    expect(rows[0].token_hash).not.toBe(token)
    expect(rows[0].token_hash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('세션은 발급 후 24시간으로 끝나고, 만료되면 401과 함께 지운다', async () => {
    const agent = await login(app, 'alice')
    const me = await agent.get('/api/auth/me').expect(200)
    const lifetime = new Date(me.body.expiresAt).getTime() - Date.now()
    expect(lifetime).toBeGreaterThan(24 * 60 * 60 * 1000 - 60_000)
    expect(lifetime).toBeLessThanOrEqual(24 * 60 * 60 * 1000)

    await db.query(`UPDATE sessions SET expires_at = now() - interval '1 second'`)
    await agent.get('/api/postings').expect(401)
    expect(await db.query('SELECT id FROM sessions')).toHaveLength(0)
  })

  it('활동해도 만료 시각을 늘리지 않는다', async () => {
    const agent = await login(app, 'alice')
    const before = (await agent.get('/api/auth/me')).body.expiresAt
    await agent.get('/api/postings').expect(200)
    expect((await agent.get('/api/auth/me')).body.expiresAt).toBe(before)
  })

  it('로그아웃하면 서버 세션을 바로 폐기한다', async () => {
    const agent = await login(app, 'alice')
    await agent.post('/api/auth/logout').set('Origin', ORIGIN).expect(204)
    await agent.get('/api/auth/me').expect(401)
    expect(await db.query('SELECT id FROM sessions')).toHaveLength(0)
  })

  it('구글·카카오는 sub가 같아도 다른 사용자이고, 다시 로그인하면 같은 사용자다', async () => {
    const sessions = app.get(SessionService)
    const google = await sessions.findOrCreateUser('google', 'same-sub')
    const kakao = await sessions.findOrCreateUser('kakao', 'same-sub')
    expect(google).not.toBe(kakao)
    expect(await sessions.findOrCreateUser('google', 'same-sub')).toBe(google)
  })

  it('개발 전용 로그인은 운영 설정에서 꺼진다', () => {
    expect(loadConfig({ ...process.env, ...envOf(testConfig()), NODE_ENV: 'production', DEV_LOGIN: 'true' }).devLogin).toBe(false)
  })

  it('설정되지 않은 제공자와 검증할 수 없는 콜백은 로그인 안내로 돌려보낸다', async () => {
    const providers = await request(server()).get('/api/auth/providers').expect(200)
    expect(providers.body).toEqual({ google: false, kakao: false, dev: true })
    const start = await request(server()).get('/api/auth/google/start').expect(302)
    expect(start.headers.location).toBe(`${ORIGIN}/login?login_error=not_configured`)
    const callback = await request(server()).get('/api/auth/kakao/callback?code=x&state=y').expect(302)
    expect(callback.headers.location).toBe(`${ORIGIN}/login?login_error=failed`)
    await request(server()).get('/api/auth/naver/start').expect(404)
  })
})

describe('공고 저장', () => {
  it('새 계정은 빈 기록으로 시작하고, 등록한 공고와 하위 기록을 그대로 돌려준다', async () => {
    const agent = await login(app, 'alice')
    expect((await agent.get('/api/postings').expect(200)).body).toEqual({ postings: [] })

    const created = await createPosting(agent)
    expect(created).toMatchObject({ company: '가온핀테크', status: 'applied', isSample: false, version: 1 })
    expect(created.stages).toHaveLength(2)
    expect(created.interviews).toMatchObject([{ name: '1차 면접', questions: [{ question: '자기소개', note: '1분' }] }])
    const detail = await agent.get(`/api/postings/${created.id}`).expect(200)
    expect(detail.body).toEqual(created)
    expect(detail.body.deadline).toBe('2026-12-31')
    expect(detail.body.stages[0].date).toBe('')
  })

  it('같은 회사·직무·URL의 공고도 등록을 허용한다', async () => {
    const agent = await login(app, 'alice')
    await createPosting(agent)
    await createPosting(agent)
    expect((await agent.get('/api/postings')).body.postings).toHaveLength(2)
  })

  it('잘못된 입력은 400 invalid_input으로 거부한다', async () => {
    const agent = await login(app, 'alice')
    for (const bad of [{ url: 'javascript:alert(1)' }, { deadline: '2026-13-40' }, { company: '  ' }, { status: 'done' }]) {
      const response = await agent.post('/api/postings').set('Origin', ORIGIN).send(postingInput(bad)).expect(400)
      expect(response.body.code).toBe('invalid_input')
    }
  })

  it('다른 사용자의 공고는 조회·수정·삭제할 수 없고 존재 여부도 드러내지 않는다', async () => {
    const alice = await login(app, 'alice')
    const bob = await login(app, 'bob')
    const posting = await createPosting(alice)

    expect((await bob.get('/api/postings')).body.postings).toEqual([])
    const read = await bob.get(`/api/postings/${posting.id}`).expect(404)
    const missing = await bob.get('/api/postings/does-not-exist').expect(404)
    expect(read.body).toEqual(missing.body)
    await bob.put(`/api/postings/${posting.id}`).set('Origin', ORIGIN).send({ ...postingInput({ company: '바뀜' }), version: 1 }).expect(404)
    await bob.delete(`/api/postings/${posting.id}`).set('Origin', ORIGIN).expect(404)
    await bob.put('/api/postings/order').set('Origin', ORIGIN).send({ ids: [posting.id] }).expect(204)

    const unchanged = await alice.get(`/api/postings/${posting.id}`).expect(200)
    expect(unchanged.body).toEqual(posting)
  })

  it('읽은 버전으로 저장하면 버전을 올리고, 지난 버전이면 409와 최신 기록을 돌려준다', async () => {
    const agent = await login(app, 'alice')
    const posting = await createPosting(agent)
    const saved = await agent
      .put(`/api/postings/${posting.id}`)
      .set('Origin', ORIGIN)
      .send({ ...postingInput({ company: '먼저 저장' }), version: 1 })
      .expect(200)
    expect(saved.body.version).toBe(2)

    const stale = await agent
      .put(`/api/postings/${posting.id}`)
      .set('Origin', ORIGIN)
      .send({ ...postingInput({ company: '늦은 저장' }), version: 1 })
      .expect(409)
    expect(stale.body.code).toBe('version_conflict')
    expect(stale.body.posting).toMatchObject({ company: '먼저 저장', version: 2 })
    expect((await agent.get(`/api/postings/${posting.id}`)).body.company).toBe('먼저 저장')
  })

  it('같은 버전으로 동시에 저장하면 하나만 성공한다', async () => {
    const agent = await login(app, 'alice')
    const posting = await createPosting(agent)
    const send = (company: string) =>
      agent.put(`/api/postings/${posting.id}`).set('Origin', ORIGIN).send({ ...postingInput({ company }), version: 1 })
    const results = await Promise.all([send('A'), send('B')])
    expect(results.map((result) => result.status).sort()).toEqual([200, 409])
  })

  it('전형을 탈락으로 기록해도 지원 상태는 바꾸지 않는다', async () => {
    const agent = await login(app, 'alice')
    const posting = await createPosting(agent, {
      stages: [{ id: 'stage-doc', name: '서류 전형', date: '', result: 'pending' }],
    })
    const saved = await agent
      .put(`/api/postings/${posting.id}`)
      .set('Origin', ORIGIN)
      .send({ ...postingInput({ stages: [{ id: 'stage-doc', name: '서류 전형', date: '', result: 'failed' }] }), version: 1 })
      .expect(200)
    expect(saved.body.status).toBe('applied')
    expect(saved.body.stages[0].result).toBe('failed')
  })

  it('전형 순서와 하위 기록을 바꾼 그대로 저장한다', async () => {
    const agent = await login(app, 'alice')
    const posting = await createPosting(agent)
    const input = postingInput()
    const reordered = { ...input, stages: [...input.stages].reverse(), requirements: [], version: 1 }
    const saved = await agent.put(`/api/postings/${posting.id}`).set('Origin', ORIGIN).send(reordered).expect(200)
    expect(saved.body.stages.map((stage: { id: string }) => stage.id)).toEqual(input.stages.map((stage) => stage.id).reverse())
    expect(saved.body.requirements).toEqual([])
  })

  it('공고를 지우면 연결 기록까지 함께 지운다', async () => {
    const agent = await login(app, 'alice')
    const posting = await createPosting(agent)
    await agent.delete(`/api/postings/${posting.id}`).set('Origin', ORIGIN).expect(204)
    await agent.get(`/api/postings/${posting.id}`).expect(404)
    for (const table of ['stages', 'requirements', 'expected_questions', 'interview_rounds', 'interview_questions']) {
      expect(await db.query(`SELECT 1 FROM ${table}`), table).toHaveLength(0)
    }
    await agent.delete(`/api/postings/${posting.id}`).set('Origin', ORIGIN).expect(404)
  })

  it('직접 정렬 순서를 저장하고, 새 공고는 맨 앞·예시는 맨 뒤에 둔다', async () => {
    const agent = await login(app, 'alice')
    const first = await createPosting(agent, { company: '첫째' })
    const second = await createPosting(agent, { company: '둘째' })
    const sample = await createPosting(agent, { company: '예시', isSample: true, placement: 'end' })
    const order = async () => (await agent.get('/api/postings')).body.postings.map((item: { id: string }) => item.id)
    expect(await order()).toEqual([second.id, first.id, sample.id])

    await agent.put('/api/postings/order').set('Origin', ORIGIN).send({ ids: [sample.id, first.id, second.id] }).expect(204)
    expect(await order()).toEqual([sample.id, first.id, second.id])
    const reread = (await agent.get(`/api/postings/${first.id}`)).body
    expect(reread.version).toBe(1)
  })

  it('이미 쓰이는 공고 id로는 등록하지 않는다', async () => {
    const alice = await login(app, 'alice')
    const bob = await login(app, 'bob')
    const posting = await createPosting(alice, { id: 'fixed-id' })
    const response = await bob.post('/api/postings').set('Origin', ORIGIN).send(postingInput({ id: posting.id })).expect(409)
    expect(response.body.code).toBe('id_conflict')
    expect((await bob.get('/api/postings')).body.postings).toEqual([])
  })
})

function envOf(config: ReturnType<typeof testConfig>): NodeJS.ProcessEnv {
  return { DATABASE_URL: config.databaseUrl, APP_ORIGIN: config.appOrigin, AUTH_COOKIE_SECRET: config.cookieSecret }
}
