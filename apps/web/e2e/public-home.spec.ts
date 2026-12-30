import { expect, test, type Route } from '@playwright/test'

function json(route: Route, status: number, body: unknown) {
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
}

test('비로그인 사용자는 공개 메인을 보고 시작하기에서 로그인으로 이동한다', async ({ page }) => {
  await page.route('**/api/auth/me', (route) => json(route, 401, { code: 'unauthenticated' }))
  await page.route('**/api/auth/providers', (route) =>
    json(route, 200, { google: false, kakao: false, dev: true }),
  )

  await page.goto('/')
  await expect(page.getByRole('heading', { name: /지원할 곳부터/ })).toBeVisible()
  await expect(page.getByText('기업별·직무별 인사이트를 준비하고 있습니다.')).toBeVisible()
  await page.getByRole('link', { name: '바통 시작하기' }).first().click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: '로그인' })).toBeVisible()
})

test('로그인 사용자는 공개 메인에서 자신의 작업 공간으로 이동한다', async ({ page }) => {
  await page.route('**/api/auth/me', (route) =>
    json(route, 200, { user: { id: 'e2e-user' }, provider: 'dev', expiresAt: '2027-12-31T00:00:00.000Z' }),
  )
  await page.route('**/api/postings', (route) => json(route, 200, { postings: [] }))

  await page.goto('/')
  await page.getByRole('link', { name: '내 작업 공간으로' }).first().click()
  await expect(page).toHaveURL(/\/workspace$/)
  await expect(page.getByRole('heading', { name: '지원 현황' })).toBeVisible()
})
