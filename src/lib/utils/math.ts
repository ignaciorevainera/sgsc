export function calculatePercentage(
  value: number,
  total: number,
  decimals = 0,
): number {
  if (!total || total <= 0 || !Number.isFinite(value) || !Number.isFinite(total)) {
    return 0;
  }
  const factor = Math.pow(10, decimals);
  return Math.round((value / total) * 100 * factor) / factor;
}
