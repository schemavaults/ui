/// <reference types="bun-types" />
import { describe, expect, test } from "bun:test";

import { computeDiffStatBlocks } from "./compute-diff-stat-blocks";

function summary(add: number, del: number, n?: number): string {
  return computeDiffStatBlocks(add, del, n)
    .map((k) => (k === "addition" ? "+" : k === "deletion" ? "-" : "."))
    .join("");
}

describe("computeDiffStatBlocks", () => {
  test("no changes renders all neutral", () => {
    expect(summary(0, 0)).toBe(".....");
  });

  test("small changes light one block per line", () => {
    expect(summary(1, 0)).toBe("+....");
    expect(summary(1, 1)).toBe("+-...");
    expect(summary(2, 1)).toBe("++-..");
  });

  test("large changes fill every block proportionally", () => {
    expect(summary(100, 0)).toBe("+++++");
    expect(summary(0, 100)).toBe("-----");
    expect(summary(60, 40)).toBe("+++--");
    expect(summary(128, 42)).toBe("++++-");
  });

  test("a non-zero side always gets a block", () => {
    expect(summary(1000, 1)).toBe("++++-");
    expect(summary(1, 1000)).toBe("+----");
  });

  test("respects a custom block count", () => {
    expect(summary(50, 50, 10)).toBe("+++++-----");
    expect(summary(3, 0, 10)).toBe("+++.......");
    expect(computeDiffStatBlocks(5, 5, 0)).toEqual([]);
  });

  test("clamps bad input", () => {
    expect(summary(-4, Number.NaN)).toBe(".....");
    expect(summary(2.9, 0)).toBe("++...");
  });
});
