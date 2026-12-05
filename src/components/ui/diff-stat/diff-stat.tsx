"use client";

import { cva } from "class-variance-authority";
import type { ComponentProps, ReactElement, Ref } from "react";

import { cn } from "@/lib/utils";
import {
  computeDiffStatBlocks,
  type DiffStatBlockKind,
} from "./compute-diff-stat-blocks";

export const diffStatSizeIds = ["sm", "md", "lg"] as const satisfies readonly string[];
export type DiffStatSize = (typeof diffStatSizeIds)[number];

export const diffStatAppearanceIds = [
  "plain",
  "soft",
  "outline",
] as const satisfies readonly string[];
export type DiffStatAppearance = (typeof diffStatAppearanceIds)[number];

/**
 * `default` uses green / red (the convention most developers expect).
 * `colorblind` swaps to blue / orange, which stays distinguishable for
 * red–green colour vision deficiencies.
 */
export const diffStatColorSchemeIds = [
  "default",
  "colorblind",
] as const satisfies readonly string[];
export type DiffStatColorScheme = (typeof diffStatColorSchemeIds)[number];

export const diffStatNotationIds = [
  "standard",
  "compact",
] as const satisfies readonly string[];
export type DiffStatNotation = (typeof diffStatNotationIds)[number];

/**
 * Text and block colours per scheme. The default scheme matches `DiffViewer`'s
 * header stats (emerald + the theme's `destructive` token) so the two agree
 * when shown together.
 */
const diffStatColors: Record<
  DiffStatColorScheme,
  { addText: string; delText: string; blocks: Record<DiffStatBlockKind, string> }
> = {
  default: {
    addText: "text-emerald-700 dark:text-emerald-300",
    delText: "text-destructive dark:text-red-300",
    blocks: {
      addition: "bg-emerald-500 dark:bg-emerald-400",
      deletion: "bg-destructive dark:bg-red-400",
      neutral: "bg-muted-foreground/25",
    },
  },
  colorblind: {
    addText: "text-sky-700 dark:text-sky-300",
    delText: "text-orange-700 dark:text-orange-300",
    blocks: {
      addition: "bg-sky-500 dark:bg-sky-400",
      deletion: "bg-orange-500 dark:bg-orange-400",
      neutral: "bg-muted-foreground/25",
    },
  },
};

const diffStatVariants = cva(
  "inline-flex items-baseline font-mono font-semibold tabular-nums whitespace-nowrap align-middle select-none",
  {
    variants: {
      size: {
        sm: "gap-1.5 text-[11px] leading-none",
        md: "gap-2 text-xs leading-none",
        lg: "gap-2.5 text-sm leading-none",
      } satisfies Record<DiffStatSize, string>,
      appearance: {
        plain: "",
        soft: "rounded-md border border-transparent bg-muted",
        outline: "rounded-md border border-border bg-transparent",
      } satisfies Record<DiffStatAppearance, string>,
    },
    compoundVariants: [
      // Padding (not a fixed height) so the baseline-aligned contents stay
      // vertically centred inside the pill.
      { appearance: ["soft", "outline"], size: "sm", className: "px-1.5 py-1" },
      { appearance: ["soft", "outline"], size: "md", className: "px-2 py-1.5" },
      { appearance: ["soft", "outline"], size: "lg", className: "px-2.5 py-2" },
    ],
    defaultVariants: {
      size: "md",
      appearance: "plain",
    },
  },
);

const diffStatBlockVariants = cva("shrink-0 rounded-[2px]", {
  variants: {
    size: {
      sm: "size-1.5",
      md: "size-2",
      lg: "size-2.5",
    } satisfies Record<DiffStatSize, string>,
  },
  defaultVariants: { size: "md" },
});

export interface DiffStatProps
  extends Omit<ComponentProps<"span">, "children" | "role"> {
  /** Number of added lines. */
  additions: number;
  /** Number of deleted lines. */
  deletions: number;
  /**
   * How many blocks the proportion bar has. `0` hides the bar.
   * Defaults to 5 (the GitHub convention).
   */
  blocks?: number;
  /** Show the `+N` / `−N` counts. Defaults to true. */
  showCounts?: boolean;
  /** `compact` renders large counts as `1.2K`. Defaults to `standard`. */
  notation?: DiffStatNotation;
  /** Optional number of changed files, rendered before the counts. */
  files?: number;
  size?: DiffStatSize;
  appearance?: DiffStatAppearance;
  colorScheme?: DiffStatColorScheme;
  /** BCP 47 locale for number formatting. Defaults to the runtime locale. */
  locale?: string;
  ref?: Ref<HTMLSpanElement>;
}

function formatCount(
  value: number,
  notation: DiffStatNotation,
  locale: string | undefined,
): string {
  const safe = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  return new Intl.NumberFormat(locale, {
    notation,
    maximumFractionDigits: 1,
  }).format(safe);
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

/**
 * A compact "lines changed" summary — `+128 −42 ■■■■□` — for pull request
 * rows, commit lists, file trees and schema version history.
 */
function DiffStat({
  additions,
  deletions,
  blocks = 5,
  showCounts = true,
  notation = "standard",
  files,
  size = "md",
  appearance = "plain",
  colorScheme = "default",
  locale,
  className,
  ref,
  "aria-label": ariaLabelProp,
  ...props
}: DiffStatProps): ReactElement {
  const add = Number.isFinite(additions) && additions > 0 ? Math.floor(additions) : 0;
  const del = Number.isFinite(deletions) && deletions > 0 ? Math.floor(deletions) : 0;
  const colors = diffStatColors[colorScheme];
  const blockKinds = computeDiffStatBlocks(add, del, blocks);

  const fileLabel =
    files === undefined
      ? undefined
      : `${formatCount(files, "standard", locale)} ${plural(files, "file", "files")}`;
  const ariaLabel =
    ariaLabelProp ??
    [
      fileLabel !== undefined ? `${fileLabel} changed` : undefined,
      `${add.toLocaleString(locale)} ${plural(add, "addition", "additions")}`,
      `${del.toLocaleString(locale)} ${plural(del, "deletion", "deletions")}`,
    ]
      .filter(Boolean)
      .join(", ");

  return (
    <span
      ref={ref}
      role="img"
      aria-label={ariaLabel}
      data-slot="diff-stat"
      data-size={size}
      data-appearance={appearance}
      data-color-scheme={colorScheme}
      className={cn(diffStatVariants({ size, appearance }), className)}
      {...props}
    >
      {fileLabel !== undefined && (
        <span
          data-slot="diff-stat-files"
          aria-hidden="true"
          className="font-sans font-medium text-muted-foreground"
        >
          {fileLabel}
        </span>
      )}
      {showCounts && (
        <>
          <span data-slot="diff-stat-additions" aria-hidden="true" className={colors.addText}>
            +{formatCount(add, notation, locale)}
          </span>
          <span data-slot="diff-stat-deletions" aria-hidden="true" className={colors.delText}>
            {"−"}
            {formatCount(del, notation, locale)}
          </span>
        </>
      )}
      {blockKinds.length > 0 && (
        <span
          data-slot="diff-stat-blocks"
          aria-hidden="true"
          className="inline-flex items-center gap-px self-center"
        >
          {blockKinds.map((kind, index) => (
            <span
              key={index}
              data-slot="diff-stat-block"
              data-kind={kind}
              className={cn(diffStatBlockVariants({ size }), colors.blocks[kind])}
            />
          ))}
        </span>
      )}
    </span>
  );
}
DiffStat.displayName = "DiffStat";

export { DiffStat, diffStatVariants, diffStatBlockVariants, diffStatColors };
export default DiffStat;
