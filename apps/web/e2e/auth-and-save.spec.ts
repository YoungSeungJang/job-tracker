import { expect, test, type Page, type Route } from '@playwright/test'

const posting = {
  id: 'e2e-posting',
  company: '테스트 회사',
  role: '기존 직무',
  url: '',
  deadline: '',
  status: 'planned',
  stages: [{ id: 'e2e-stage', name: '서류 전형', date: '', result: 'pending' }],
  requirements: [],
  expectedQuestions: [],
  interviews: [],
  isSample: false,
  version: 1,
  createdAt: '2026-12-26T00:00:00.000Z',
  updatedAt: '2026-12-26T00:00:00.000Z',
}

type Posting = typeof posting

function json(route: Route, status: number, body: unknown) {
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
}

async function openEditor(page: Page, save: (route: Route, attempted: Posting) => Promise<void>) {
  await page.route('**/api/**', async (route) => {
    const { pathname } = new URL(route.request().url())
    const method = route.request().method()
    if (method === 'GET' && pathname === '/api/auth/me') {
      return json(route, 200, { user: { id: 'e2e-user' }, provider: 'dev', expiresAt: '2027-12-26T00:00:00.000Z' })
    }
    if (method === 'GET' && pathname === '/api/postings') return json(route, 200, { postings: [posting] })
    if (method === 'GET' && pathname === '/api/auth/providers') return json(route, 200, { google: false, kakao: false, dev: true })
    if (method === 'PUT' && pathname === `/api/postings/${posting.id}`) {
      return save(route, { ...posting, ...route.request().postDataJSON() })
    }
    return json(route, 500, { message: `예상하지 못한 테스트 요청: ${method} ${pathname}` })
  })

  await page.goto(`/postings/${posting.id}/edit`)
  await expect(page.getByRole('heading', { name: '기본 정보 수정' })).toBeVisible()
}

async function submitRoleChange(page: Page) {
  await page.getByRole('textbox', { name: '직무' }).fill('수정한 직무')
  await page.getByRole('button', { name: '변경 내용 저장' }).click()
}

test('E06·INV-8: 저장 중 세션이 만료되면 로그인 안내를 보여 준다', async ({ page }) => {
  await openEditor(page, (route) =>
    json(route, 401, { code: 'unauthenticated', message: '로그인한 지 24시간이 지나 다시 로그인해야 합니다.' }),
  )

  await submitRoleChange(page)

  await expect(page.getByRole('heading', { name: '로그인' })).toBeVisible()
  await expect(page.getByText('다시 로그인해 주세요')).toBeVisible()
  await expect(page.getByText('수정한 직무')).toHaveCount(0)
})

test('E01: 저장 실패는 값을 되돌리고 다시 저장하면 변경을 복구한다', async ({ page }) => {
  let attempts = 0
  await openEditor(page, async (route, attempted) => {
    attempts += 1
    if (attempts === 1) return json(route, 503, { statusCode: 503, message: 'Service Unavailable' })
    return json(route, 200, { ...attempted, version: 2 })
  })

  await submitRoleChange(page)

  await expect(page.getByRole('button', { name: '다시 저장' })).toBeVisible()
  await expect(page.getByText('기존 직무')).toBeVisible()
  await expect(page.getByRole('alert')).toContainText('요청을 처리하지 못했습니다')

  await page.getByRole('button', { name: '다시 저장' }).click()

  await expect(page.getByText('수정한 직무')).toBeVisible()
  await expect(page.getByRole('button', { name: '다시 저장' })).toHaveCount(0)
  expect(attempts).toBe(2)
})

test('E01: 버전 충돌은 최신 서버 기록을 보여 주고 충돌을 안내한다', async ({ page }) => {
  await openEditor(page, (route) =>
    json(route, 409, {
      code: 'version_conflict',
      message: '다른 곳에서 먼저 저장한 내용이 있어 저장하지 않았습니다.',
      posting: { ...posting, role: '다른 기기에서 수정한 직무', version: 2 },
    }),
  )

  await submitRoleChange(page)

  await expect(page.getByText('다른 기기에서 수정한 직무')).toBeVisible()
  await expect(page.getByText('다른 탭이나 기기에서 먼저 저장한 내용이 있어')).toBeVisible()
  await expect(page.getByRole('button', { name: '다시 저장' })).toHaveCount(0)
})
