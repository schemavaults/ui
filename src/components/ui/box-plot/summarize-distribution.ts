/**
 * Framework-free five-number summary for `BoxPlot`.
 */

/** How far the whiskers reach. */
export type BoxPlotWhiskers = "tukey" | "min-max";

export interface DistributionSummary {
  /** How many finite values were summarized. */
  count: number;
  /** The smallest value. */
  min: number;
  /** First quartile (25th percentile). */
  q1: number;
  median: number;
  /** Third quartile (75th percentile). */
  q3: number;
  /** The largest value. */
  max: number;
  mean: number;
  /** Where the lower whisker ends: a real data value. */
  lowerWhisker: number;
  /** Where the upper whisker ends: a real data value. */
  upperWhisker: number;
  /** Values beyond the whiskers, ascending. Always empty for `"min-max"`. */
  outliers: number[];
}

export interface SummarizeDistributionOptions {
  /**
   * `"tukey"` (the default) ends each whisker at the most extreme value
   * within 1.5 × IQR of the box and lists the rest as outliers; `"min-max"`
   * runs the whiskers to the extremes.
   */
  whiskers?: BoxPlotWhiskers;
  /** The IQR multiplier for `"tukey"` whiskers. Defaults to `1.5`. */
  iqrMultiplier?: number;
}

/**
 * The `p`-quantile (0–1) of ascending `sorted`, by linear interpolation
 * between closest ranks (R type 7, Excel `PERCENTILE.INC`, NumPy's default).
 */
export function quantileSorted(sorted: readonly number[], p: number): number {
  const n: number = sorted.length;
  if (n === 0) return Number.NaN;
  if (n === 1) return sorted[0]!;
  const clamped: number = Math.min(1, Math.max(0, p));
  const position: number = (n - 1) * clamped;
  const lower: number = Math.floor(position);
  const upper: number = Math.min(n - 1, lower + 1);
  const fraction: number = position - lower;
  return sorted[lower]! + (sorted[upper]! - sorted[lower]!) * fraction;
}

/**
 * Summarizes raw values for a box plot: quartiles, median, mean, whisker
 * ends and outliers. Non-finite values (NaN, ±Infinity) are ignored; with
 * none left it returns `null`.
 */
export function summarizeDistribution(
  values: readonly number[],
  options: SummarizeDistributionOptions = {},
): DistributionSummary | null {
  const { whiskers = "tukey", iqrMultiplier = 1.5 } = options;
  const sorted: number[] = values
    .filter((value: number): boolean => Number.isFinite(value))
    .sort((a: number, b: number): number => a - b);
  const count: number = sorted.length;
  if (count === 0) return null;

  const min: number = sorted[0]!;
  const max: number = sorted[count - 1]!;
  const q1: number = quantileSorted(sorted, 0.25);
  const median: number = quantileSorted(sorted, 0.5);
  const q3: number = quantileSorted(sorted, 0.75);
  const mean: number =
    sorted.reduce((sum: number, value: number): number => sum + value, 0) / count;

  if (whiskers === "min-max") {
    return {
      count,
      min,
      q1,
      median,
      q3,
      max,
      mean,
      lowerWhisker: min,
      upperWhisker: max,
      outliers: [],
    };
  }

  const reach: number = (q3 - q1) * Math.max(0, iqrMultiplier);
  const lowFence: number = q1 - reach;
  const highFence: number = q3 + reach;
  // The whiskers end on real values inside the fences, never past the box.
  const inside: number[] = sorted.filter(
    (value: number): boolean => value >= lowFence && value <= highFence,
  );
  const lowerWhisker: number = Math.min(q1, inside[0] ?? q1);
  const upperWhisker: number = Math.max(q3, inside[inside.length - 1] ?? q3);
  const outliers: number[] = sorted.filter(
    (value: number): boolean => value < lowFence || value > highFence,
  );

  return {
    count,
    min,
    q1,
    median,
    q3,
    max,
    mean,
    lowerWhisker,
    upperWhisker,
    outliers,
  };
}
