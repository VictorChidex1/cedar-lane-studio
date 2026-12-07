import { expect, test } from '@playwright/test'
import { bookService, register } from './helpers'

test('77 — a customer books a service and sees it in their history', async ({ page }) => {
  await register(page)
  await bookService(page, 'svc_relaxation_massage')

  await expect(page.getByText('Relaxation Massage').first()).toBeVisible()

  await page.goto('/appointments')
  await expect(page.getByRole('heading', { name: 'My appointments' })).toBeVisible()

  const card = page.locator('.appointment-card', { hasText: 'Relaxation Massage' }).first()
  await expect(card).toBeVisible()
  await expect(card.locator('.appointment-card__thumb')).toBeVisible()
  await expect(card.getByText('Confirmed')).toBeVisible()
})
