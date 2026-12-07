import { expect, test } from '@playwright/test'

test('74 — the catalogue lists services and opens a detail page', async ({ page }) => {
  await page.goto('/services')

  await expect(page.getByRole('heading', { name: 'Services' })).toBeVisible()

  const cards = page.locator('.service-card')
  await expect(cards).toHaveCount(12)

  const firstName = (await cards.first().locator('h3').innerText()).trim()
  await cards.first().getByRole('link', { name: /details/i }).click()

  await expect(page).toHaveURL(/\/services\/[a-z0-9-]+$/)
  await expect(page.getByRole('heading', { name: firstName })).toBeVisible()
  await expect(page.getByRole('link', { name: /book this service/i })).toBeVisible()
})

test('74 — category filtering narrows the catalogue', async ({ page }) => {
  await page.goto('/services')

  await page.getByRole('button', { name: 'Beauty' }).click()

  await expect(page.locator('.service-results-count')).toContainText('4')
  await expect(page.locator('.service-card')).toHaveCount(4)
})
