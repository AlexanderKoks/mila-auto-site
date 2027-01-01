import { test, expect, type Page } from '@playwright/test'
import { login } from '../helpers/login'
import { seedTestUser, cleanupTestUser, testUser } from '../helpers/seedUser'

const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3000'
/** Pictures for the pull request: CI keeps this folder. */
const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/shots/${name}.png`, fullPage: true })

test('a customer sends a request from a part page', async ({ page }) => {
  await page.goto(BASE + '/parts')
  await page.locator('main a[href*="/parts/"]').first().click()
  await page.waitForURL(/\/parts\/.+/)
  await page.fill('.form [name=name]', 'E2E Customer')
  await page.fill('.form [name=phone]', '(214) 555-0199')
  // With the bot check on (CI uses Cloudflare's test keys) a person waits a moment for its tick
  const token = page.locator('.form [name="cf-turnstile-response"]')
  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) await expect(token).toHaveValue(/.+/, { timeout: 20_000 })
  await page.locator('.form button[type=submit]').click()
  await expect(page.locator('p.ok')).toBeVisible()
  await shot(page, 'part-request-sent')
})

test('privacy policy opens from the footer in every language', async ({ page }) => {
  for (const [path, title] of [['/', 'Privacy policy'], ['/es', 'Política de privacidad'], ['/ru', 'Политика конфиденциальности']]) {
    await page.goto(BASE + path)
    await page.locator('.footer .legal a').click()
    await expect(page.locator('h1')).toHaveText(title)
  }
  await shot(page, 'privacy-ru')
})

test('pages for the pull request', async ({ page }) => {
  for (const [path, name] of [['/', 'home'], ['/services', 'services'], ['/services/diagnostics', 'service'], ['/parts', 'parts']]) {
    await page.goto(BASE + path)
    await shot(page, name)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(BASE + '/')
  await shot(page, 'home-phone')
})

test.describe('admin', () => {
  test.beforeAll(seedTestUser)
  test.afterAll(cleanupTestUser)

  test('the owner terms are entered in Company settings', async ({ page }) => {
    await login({ page, user: testUser })
    await shot(page, 'admin-start')
    await page.goto(BASE + '/admin/globals/settings')
    await page.getByRole('button', { name: 'Terms & answers' }).click()
    const field = page.locator('#field-shippingText')
    await expect(field).toBeVisible()
    const before = await field.inputValue()
    await shot(page, 'admin-terms')
    await field.fill('Checked in the admin')
    await page.locator('#action-save').click()
    await expect(page.locator('.payload-toast-container')).toContainText(/success/i)
    await page.reload()
    await page.getByRole('button', { name: 'Terms & answers' }).click()
    await expect(field).toHaveValue('Checked in the admin')
    await field.fill(before)
    await page.locator('#action-save').click()
    await expect(page.locator('.payload-toast-container')).toContainText(/success/i)
  })

  test('"Forgot password" accepts a request', async ({ page }) => {
    await page.goto(BASE + '/admin/forgot')
    await page.fill('#field-email', testUser.email)
    await page.locator('button[type=submit]').click()
    await expect(page.locator('body')).toContainText(/email sent|check your email/i)
  })
})
