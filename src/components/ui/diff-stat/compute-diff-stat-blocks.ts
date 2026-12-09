/**
 * The colour assigned to one block of a `DiffStat` bar.
 */
export type DiffStatBlockKind = "addition" | "deletion" | "neutral";

/**
 * Splits `blockCount` blocks between additions, deletions and neutral
 * (unchanged) filler, GitHub-style.
 *
 * - When fewer lines changed than there are blocks, one block is lit per
 *   changed line and the rest stay neutral, so a 2-line change doesn't look
 *   as big as a 2,000-line one.
 * - Otherwise every block is lit, split in proportion to the counts.
 * - A side with a non-zero count always gets at least one block when there
 *   are at least two lit blocks, so a lone deletion in a big change is
 *   still visible.
 *
 * Negative, fractional or non-finite inputs are clamped to whole numbers ≥ 0.
 */
export function computeDiffStatBlocks(
  additions: number,
  deletions: number,
  blockCount: number = 5,
): DiffStatBlockKind[] {
  const add = sanitize(additions);
  const del = sanitize(deletions);
  const total = Math.max(0, Math.floor(sanitize(blockCount)));
  const changed = add + del;

  const lit = Math.min(total, changed);
  let addBlocks = changed === 0 ? 0 : Math.round((add / changed) * lit);
  let delBlocks = lit - addBlocks;

  if (lit >= 2) {
    if (add > 0 && addBlocks === 0) {
      addBlocks = 1;
      delBlocks = lit - 1;
    } else if (del > 0 && delBlocks === 0) {
      delBlocks = 1;
      addBlocks = lit - 1;
    }
  }

  const blocks: DiffStatBlockKind[] = [];
  for (let i = 0; i < addBlocks; i++) blocks.push("addition");
  for (let i = 0; i < delBlocks; i++) blocks.push("deletion");
  while (blocks.length < total) blocks.push("neutral");
  return blocks;
}

function sanitize(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.floor(value);
}
