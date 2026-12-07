import { expect, test } from '@playwright/test'
import { bookService, register } from './helpers'

test('81 — a customer cancels an eligible appointment', async ({ page }) => {
  await register(page)
  // The latest offered date is safely outside the 24-hour cancellation window.
  await bookService(page, 'svc_signature_haircut_styling', true)

  await page.goto('/appointments')
  const card = page
    .locator('.appointment-card', { hasText: 'Signature Haircut' })
    .first()
  await card.getByRole('link', { name: /view details/i }).click()

  await expect(page.getByRole('heading', { name: /signature haircut/i })).toBeVisible()

  await page.getByRole('button', { name: 'Cancel appointment' }).click()
  await page.getByRole('button', { name: /yes, cancel it/i }).click()

  await expect(page.locator('.appointment-status', { hasText: /cancelled/i })).toBeVisible({
    timeout: 20_000,
  })
})
