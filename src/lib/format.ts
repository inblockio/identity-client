/** Truncate a hex tip hash for display: first 8 chars + ... + last 4 chars */
export function truncateTip(tip: string): string {
  if (tip.length <= 16) return tip
  return `${tip.slice(0, 8)}...${tip.slice(-4)}`
}
