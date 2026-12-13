export const normalizeTimeLimitSeconds = (value: unknown): number | null => {
  if (value === null || (typeof value === 'string' && value.trim() === '')) {
    return null;
  }

  const seconds = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > 24 * 60 * 60) {
    return null;
  }

  return seconds;
};
