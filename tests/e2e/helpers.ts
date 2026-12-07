import { expect, type Page } from '@playwright/test'

export const ADMIN_EMAIL = 'e2e-admin@example.com'
export const ADMIN_PASSWORD = 'E2eAdmin123!'
export const CUSTOMER_PASSWORD = 'Password123!'

export function uniqueEmail(prefix = 'e2e-customer') {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}@example.com`
}

export async function register(page: Page, email = uniqueEmail()) {
  await page.goto('/register')
  await page.getByLabel('Full name').fill('E2E Customer')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(CUSTOMER_PASSWORD)
  await page.getByLabel('Confirm password', { exact: true }).fill(CUSTOMER_PASSWORD)
  await page.getByRole('button', { name: /create account/i }).click()

  await expect(page).toHaveURL(/\/appointments/, { timeout: 30_000 })
  return email
}

export async function signIn(
  page: Page,
  email: string,
  password = CUSTOMER_PASSWORD,
) {
  await page.goto('/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: /^sign in/i }).click()
  await expect(page).toHaveURL(/\/appointments/, { timeout: 30_000 })
}

export async function chooseService(page: Page, serviceId: string) {
  await page.goto(`/booking?serviceId=${serviceId}`)
  await page.getByRole('link', { name: /^Choose [A-Z]/ }).first().click()
}

export async function pickDateAndTime(page: Page, preferLatestDate = false) {
  const dates = page.locator('.booking-date:not([data-disabled="true"])')
  await expect(dates.first()).toBeVisible({ timeout: 30_000 })

  if (preferLatestDate) {
    await dates.last().click()
  } else {
    await dates.first().click()
  }

  const slot = page.locator('.booking-slot').first()
  await expect(slot).toBeVisible({ timeout: 20_000 })
  await slot.click()
}

export async function confirmBooking(page: Page) {
  await page.getByRole('button', { name: /confirm booking/i }).click()
  await expect(page).toHaveURL(/\/booking\/confirmation\//, { timeout: 30_000 })
  await expect(page.getByRole('heading', { name: /booked in/i })).toBeVisible()
}

export async function bookService(
  page: Page,
  serviceId: string,
  preferLatestDate = false,
) {
  await chooseService(page, serviceId)
  await pickDateAndTime(page, preferLatestDate)
  await confirmBooking(page)
}
