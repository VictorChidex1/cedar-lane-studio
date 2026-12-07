import { expect, test } from '@playwright/test'
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  bookService,
  register,
  signIn,
} from './helpers'

test('82/83 — an administrator reviews, reassigns and cancels an appointment', async ({
  page,
}) => {
  await register(page)
  // Brow Shaping has two qualified team members, so reassignment is possible.
  await bookService(page, 'svc_brow_shaping_definition', true)

  // Sign out from a guarded page so the guard redirects to /login.
  await page.goto('/appointments')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/login/)

  await signIn(page, ADMIN_EMAIL, ADMIN_PASSWORD)

  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: /good to see you/i })).toBeVisible()

  await page.goto('/admin/notifications')
  await expect(page.getByRole('heading', { name: 'Notifications' })).toBeVisible()

  await page.goto('/admin/appointments')
  const row = page
    .locator('.admin-appointment-row', { hasText: 'Brow Shaping' })
    .first()
  await row.getByRole('link', { name: /open/i }).click()

  await expect(page.getByRole('heading', { name: /brow shaping/i })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Notification' })).toBeVisible()

  const staffValue = page
    .locator('.booking-confirmation__facts div', { hasText: 'Team member' })
    .locator('dd')
  const before = (await staffValue.innerText()).trim()

  const select = page.getByLabel('New team member')
  await select.selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Reassign' }).click()
  await expect(staffValue).not.toHaveText(before, { timeout: 30_000 })

  await page.getByRole('button', { name: 'Cancel appointment' }).click()
  await page.getByRole('button', { name: /yes, cancel it/i }).click()
  await expect(
    page.locator('.appointment-status', { hasText: /cancelled/i }).first(),
  ).toBeVisible({ timeout: 30_000 })
})
