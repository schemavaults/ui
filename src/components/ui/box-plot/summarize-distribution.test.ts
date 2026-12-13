/// <reference types="bun-types" />
import { describe, expect, test } from "bun:test";

import { quantileSorted, summarizeDistribution } from "./summarize-distribution";

describe("quantileSorted", () => {
  test("interpolates between closest ranks (type 7)", () => {
    const sorted: number[] = [1, 2, 3, 4];
    expect(quantileSorted(sorted, 0)).toBe(1);
    expect(quantileSorted(sorted, 0.25)).toBe(1.75);
    expect(quantileSorted(sorted, 0.5)).toBe(2.5);
    expect(quantileSorted(sorted, 0.75)).toBe(3.25);
    expect(quantileSorted(sorted, 1)).toBe(4);
  });

  test("handles empty, single and out-of-range p", () => {
    expect(Number.isNaN(quantileSorted([], 0.5))).toBe(true);
    expect(quantileSorted([7], 0.9)).toBe(7);
    expect(quantileSorted([1, 2], -1)).toBe(1);
    expect(quantileSorted([1, 2], 2)).toBe(2);
  });
});

describe("summarizeDistribution", () => {
  test("returns null with no finite values", () => {
    expect(summarizeDistribution([])).toBeNull();
    expect(summarizeDistribution([Number.NaN, Infinity])).toBeNull();
  });

  test("five-number summary of 1..9", () => {
    const summary = summarizeDistribution([9, 1, 8, 2, 7, 3, 6, 4, 5])!;
    expect(summary.count).toBe(9);
    expect(summary.min).toBe(1);
    expect(summary.q1).toBe(3);
    expect(summary.median).toBe(5);
    expect(summary.q3).toBe(7);
    expect(summary.max).toBe(9);
    expect(summary.mean).toBe(5);
    expect(summary.lowerWhisker).toBe(1);
    expect(summary.upperWhisker).toBe(9);
    expect(summary.outliers).toEqual([]);
  });

  test("tukey whiskers stop at the last value inside 1.5 × IQR", () => {
    // q1 = 2.75, q3 = 8.25, IQR 5.5: fences at -5.5 and 16.5.
    const summary = summarizeDistribution([1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 40, -10])!;
    expect(summary.outliers).toEqual([-10, 40]);
    expect(summary.lowerWhisker).toBe(1);
    expect(summary.upperWhisker).toBe(12);
    expect(summary.min).toBe(-10);
    expect(summary.max).toBe(40);
  });

  test("min-max whiskers reach the extremes with no outliers", () => {
    const summary = summarizeDistribution([1, 2, 3, 4, 100], {
      whiskers: "min-max",
    })!;
    expect(summary.lowerWhisker).toBe(1);
    expect(summary.upperWhisker).toBe(100);
    expect(summary.outliers).toEqual([]);
  });

  test("a custom IQR multiplier widens or narrows the fences", () => {
    const values: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 20];
    expect(summarizeDistribution(values)!.outliers).toEqual([20]);
    expect(summarizeDistribution(values, { iqrMultiplier: 3 })!.outliers).toEqual([]);
  });

  test("a constant sample collapses to a line", () => {
    const summary = summarizeDistribution([4, 4, 4])!;
    expect(summary.q1).toBe(4);
    expect(summary.q3).toBe(4);
    expect(summary.lowerWhisker).toBe(4);
    expect(summary.upperWhisker).toBe(4);
    expect(summary.outliers).toEqual([]);
  });

  test("does not mutate its input", () => {
    const values: number[] = [3, 1, 2];
    summarizeDistribution(values);
    expect(values).toEqual([3, 1, 2]);
  });
});
