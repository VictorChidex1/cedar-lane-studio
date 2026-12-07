import { expect, test } from '@playwright/test'
import { CUSTOMER_PASSWORD, register, signIn } from './helpers'

test('73 — a customer can register, sign out and sign back in', async ({ page }) => {
  const email = await register(page)

  await expect(page.getByRole('heading', { name: 'My appointments' })).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/login/)

  await signIn(page, email, CUSTOMER_PASSWORD)
  await expect(page.getByRole('heading', { name: 'My appointments' })).toBeVisible()
})

test('73 — a wrong password is rejected', async ({ page }) => {
  const email = await register(page)
  await page.getByRole('button', { name: 'Sign out' }).click()

  await page.goto('/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('WrongPassword123!')
  await page.getByRole('button', { name: /^sign in/i }).click()

  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page).toHaveURL(/\/login/)
})
