const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

export function formatPrice(priceUsd: number) {
  return usdFormatter.format(priceUsd)
}

export function formatDuration(durationMinutes: number) {
  return `${durationMinutes} min`
}
