// Convert rupees into integer paise for reliable monetary calculations.
export function toPaise(amount: number): number {
  return Math.round(amount * 100)
}

// Accept only non-negative monetary values with supported precision.
export function isValidMoneyAmount(amount: number): boolean {
  if (!Number.isFinite(amount) || amount < 0) {
    return false
  }

  const paise = toPaise(amount)

  // Ensure the amount fits within safe integer limits and
  // does not silently lose precision during currency conversion.
  return (
    Number.isSafeInteger(paise) &&
    paise / 100 === amount
  )
}

// Convert integer paise back to rupees for API responses and storage.
export function fromPaise(paise: number): number {
  return paise / 100
}