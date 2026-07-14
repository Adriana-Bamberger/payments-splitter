// R10b: all amounts are NZD.
const nzdFormatter = new Intl.NumberFormat('en-NZ', {
  style: 'currency',
  currency: 'NZD',
});

export function formatCents(amountCents: number): string {
  return nzdFormatter.format(amountCents / 100);
}

/** Parses a dollar-amount string (e.g. "19.99") into integer cents. Returns NaN for invalid input. */
export function dollarsToCents(input: string): number {
  const trimmed = input.trim();
  if (trimmed === '' || Number.isNaN(Number(trimmed))) return NaN;
  return Math.round(Number(trimmed) * 100);
}
