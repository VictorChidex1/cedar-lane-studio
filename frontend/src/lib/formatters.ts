export function formatPrice(amount: number, currencyCode: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode,
  }).format(amount)
}

export function formatDuration(durationMinutes: number) {
  return `${durationMinutes} min`
}
