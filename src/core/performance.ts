export interface PerformanceMeasurement<Result> {
  result: Result;
  durationMs: number;
}

export function measurePerformance<Result>(operation: () => Result): PerformanceMeasurement<Result> {
  const startedAt = performance.now();
  const result = operation();
  return { result, durationMs: Math.max(0, performance.now() - startedAt) };
}

export function summarizeDurations(durations: readonly number[]) {
  if (durations.length === 0) return { minimum: 0, average: 0, maximum: 0, percentile95: 0 };
  const sorted = [...durations].sort((first, second) => first - second);
  const total = sorted.reduce((sum, duration) => sum + duration, 0);
  const percentileIndex = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
  return {
    minimum: sorted[0]!,
    average: total / sorted.length,
    maximum: sorted.at(-1)!,
    percentile95: sorted[percentileIndex]!,
  };
}
